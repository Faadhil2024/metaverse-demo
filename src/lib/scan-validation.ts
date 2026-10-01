import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { decode } from "@msgpack/msgpack";
import sharp from "sharp";
import { PlaygroundError, objectValue } from "@/lib/playground-validation";
import { MAX_SCAN_ITEM_BYTES, MAX_SCAN_TARGET_RAW_BYTES, SCAN_METADATA_RESERVE_BYTES } from "@/lib/scan-types";
import type { CompiledScanTarget, ScanProduct } from "@/lib/scan-types";

type ScanImage = ScanProduct["image"];

export class ScanError extends PlaygroundError {
  constructor(message: string, status = 400) {
    super(message, status);
    this.name = "ScanError";
  }
}

export function scanErrorResponse(error: unknown): Response {
  if (error instanceof PlaygroundError) {
    return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
  }
  console.error("Scan request failed", error);
  return Response.json({ error: "Unable to access scan storage. Please try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
}

export function scanImageHash(dataUrl: string): string {
  return createHash("sha256").update(dataUrl, "utf8").digest("hex");
}

function positiveDimension(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 16384;
}

function validatePoints(points: unknown[], matching: boolean): void {
  for (const value of points) {
    const point = objectValue(value);
    if (typeof point.x !== "number" || !Number.isFinite(point.x) || typeof point.y !== "number" || !Number.isFinite(point.y)) {
      throw new ScanError("Invalid MindAR feature point.");
    }
    if (matching && (typeof point.scale !== "number" || !Number.isFinite(point.scale) || point.scale <= 0 ||
      typeof point.angle !== "number" || !Number.isFinite(point.angle) || !Array.isArray(point.descriptors) || !point.descriptors.length ||
      point.descriptors.some((value) => !Number.isInteger(value) || value < 0 || value > 0xffffffff))) {
      throw new ScanError("Invalid MindAR feature descriptor.");
    }
  }
}

function validateCluster(value: unknown, pointCount: number): void {
  const cluster = objectValue(value);
  const nodes: unknown[] = [cluster.rootNode];
  const validIndex = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < pointCount;
  while (nodes.length) {
    const node = objectValue(nodes.pop());
    if (node.centerPointIndex !== null && !validIndex(typeof node.centerPointIndex === "string" && /^\d+$/.test(node.centerPointIndex) ? Number(node.centerPointIndex) : node.centerPointIndex)) {
      throw new ScanError("Invalid MindAR cluster index.");
    }
    if (node.leaf === true) {
      if (!Array.isArray(node.pointIndexes) || !node.pointIndexes.every(validIndex)) throw new ScanError("Invalid MindAR cluster points.");
    } else if (node.leaf === false && Array.isArray(node.children) && node.children.length) {
      for (const child of node.children) nodes.push(child);
    } else {
      throw new ScanError("Invalid MindAR cluster.");
    }
  }
}

function validateMindFile(bytes: Uint8Array): void {
  let decoded: unknown;
  try {
    decoded = decode(bytes, {
      maxStrLength: MAX_SCAN_TARGET_RAW_BYTES,
      maxBinLength: MAX_SCAN_TARGET_RAW_BYTES,
      maxArrayLength: MAX_SCAN_TARGET_RAW_BYTES,
      maxMapLength: 10000,
      maxExtLength: MAX_SCAN_TARGET_RAW_BYTES,
    });
  } catch {
    throw new ScanError("Invalid MindAR MessagePack target.");
  }
  const root = objectValue(decoded);
  if (root.v !== 2 || !Array.isArray(root.dataList) || root.dataList.length !== 1) {
    throw new ScanError("Provide a real single-target MindAR v2 file.");
  }
  const data = objectValue(root.dataList[0]);
  const image = objectValue(data.targetImage);
  if (!positiveDimension(image.width) || !positiveDimension(image.height)) throw new ScanError("Invalid MindAR target dimensions.");
  if (!Array.isArray(data.matchingData) || !data.matchingData.length || !Array.isArray(data.trackingData) || !data.trackingData.length) {
    throw new ScanError("MindAR matching and tracking data are required.");
  }
  let matchingFeatures = 0;
  let trackingFeatures = 0;
  for (const value of data.matchingData) {
    const frame = objectValue(value);
    if (!positiveDimension(frame.width) || !positiveDimension(frame.height) || typeof frame.scale !== "number" || !Number.isFinite(frame.scale) || frame.scale <= 0 ||
      !Array.isArray(frame.maximaPoints) || !Array.isArray(frame.minimaPoints) || !frame.maximaPointsCluster || !frame.minimaPointsCluster) {
      throw new ScanError("Invalid MindAR matching data.");
    }
    matchingFeatures += frame.maximaPoints.length + frame.minimaPoints.length;
    validatePoints(frame.maximaPoints, true);
    validatePoints(frame.minimaPoints, true);
    validateCluster(frame.maximaPointsCluster, frame.maximaPoints.length);
    validateCluster(frame.minimaPointsCluster, frame.minimaPoints.length);
  }
  for (const value of data.trackingData) {
    const frame = objectValue(value);
    if (!positiveDimension(frame.width) || !positiveDimension(frame.height) || typeof frame.scale !== "number" || !Number.isFinite(frame.scale) || frame.scale <= 0 ||
      !Array.isArray(frame.points) || !(frame.data instanceof Uint8Array || Array.isArray(frame.data)) || frame.data.length !== frame.width * frame.height) {
      throw new ScanError("Invalid MindAR tracking data.");
    }
    trackingFeatures += frame.points.length;
    validatePoints(frame.points, false);
    if (Array.isArray(frame.data) && frame.data.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) {
      throw new ScanError("Invalid MindAR tracking pixels.");
    }
  }
  if (matchingFeatures < 10 || trackingFeatures < 4) {
    throw new ScanError("The scan target needs at least 10 matching features and 4 tracking features. Try a more detailed photo.");
  }
}

export function decodeScanTarget(target: CompiledScanTarget): Uint8Array {
  if (typeof target.gzipBase64 !== "string") throw new ScanError("A gzip-compressed scan target is required.");
  if (Buffer.byteLength(target.gzipBase64, "utf8") > MAX_SCAN_ITEM_BYTES) throw new ScanError("Scan target is too large.", 413);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(target.gzipBase64)) throw new ScanError("Invalid scan target base64 encoding.");
  const compressed = Buffer.from(target.gzipBase64, "base64");
  if (compressed.toString("base64") !== target.gzipBase64) throw new ScanError("Invalid scan target base64 encoding.");
  let bytes: Buffer;
  try {
    bytes = gunzipSync(compressed, { maxOutputLength: MAX_SCAN_TARGET_RAW_BYTES });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ERR_BUFFER_TOO_LARGE") throw new ScanError("Decompressed scan target exceeds 4 MiB.", 413);
    throw new ScanError("Invalid gzip scan target.");
  }
  validateMindFile(bytes);
  return new Uint8Array(bytes);
}

export function prepareScanTarget(value: unknown, image: ScanImage, metadata: unknown = {}): CompiledScanTarget {
  const input = objectValue(value);
  if (Object.keys(input).some((key) => !["gzipBase64", "imageHash", "width", "height"].includes(key))) throw new ScanError("Unknown scan target field.");
  if (typeof input.gzipBase64 !== "string") throw new ScanError("A compiled scan target is required before publishing.");
  if (Buffer.byteLength(image.dataUrl, "utf8") + Buffer.byteLength(input.gzipBase64, "utf8") +
    Buffer.byteLength(JSON.stringify(metadata), "utf8") + SCAN_METADATA_RESERVE_BYTES > MAX_SCAN_ITEM_BYTES) {
    throw new ScanError("The product image, scan target and metadata must fit within 300 KiB. Try a smaller photo.", 413);
  }
  if (typeof input.imageHash !== "string" || !/^[a-f0-9]{64}$/.test(input.imageHash) || input.imageHash !== scanImageHash(image.dataUrl)) {
    throw new ScanError("The scan target does not match the current product photo.");
  }
  if (!positiveDimension(input.width) || !positiveDimension(input.height) || input.width !== image.width || input.height !== image.height) {
    throw new ScanError("Scan target dimensions must match the stored product photo.");
  }
  const target: CompiledScanTarget = { gzipBase64: input.gzipBase64, imageHash: input.imageHash, width: input.width, height: input.height };
  decodeScanTarget(target);
  return target;
}

export async function scanImageFromDataUrl(dataUrl: string): Promise<ScanImage> {
  const match = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new ScanError("Upload a valid JPEG, WebP or PNG product photo.");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.toString("base64") !== match[2]) throw new ScanError("Invalid product photo encoding.");
  try {
    const decoder = sharp(bytes, { failOn: "warning", limitInputPixels: 40_000_000 });
    const metadata = await decoder.metadata();
    if (metadata.format !== match[1] || !positiveDimension(metadata.width) || !positiveDimension(metadata.height) || (metadata.pages ?? 1) !== 1) {
      throw new ScanError("Invalid product photo dimensions or format.");
    }
    await decoder.raw().toBuffer();
    return { dataUrl, width: metadata.width, height: metadata.height };
  } catch (error) {
    if (error instanceof ScanError) throw error;
    throw new ScanError("Invalid product photo.");
  }
}

export async function readScanBody(request: Request, maximum = MAX_SCAN_ITEM_BYTES + 32 * 1024): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length")) > maximum) throw new ScanError("Request is too large.", 413);
  if (!request.body) throw new ScanError("A JSON body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel();
        throw new ScanError("Request is too large.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return objectValue(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch (error) {
    if (error instanceof PlaygroundError) throw error;
    throw new ScanError("Invalid JSON body.");
  }
}
