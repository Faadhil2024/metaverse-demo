import sharp from "sharp";
import { MAX_DISPLAYS, MAX_IMAGE_BYTES, MAX_IMAGE_EDGE } from "@/lib/playground-types";
import type { Playground, PlaygroundImage, PlaygroundSlot } from "@/lib/playground-types";

export class PlaygroundError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "PlaygroundError";
    this.status = status;
  }
}

export function playgroundErrorResponse(error: unknown): Response {
  if (error instanceof PlaygroundError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("Playground request failed", error);
  return Response.json({ error: "Unable to access playground storage. Please try again." }, { status: 500 });
}

export function objectValue(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new PlaygroundError("Expected a JSON object.");
  }
  return value as Record<string, unknown>;
}

export function textValue(value: unknown, label: string, maximum: number, required = true): string {
  if (typeof value !== "string") throw new PlaygroundError(`${label} must be text.`);
  const text = value.trim();
  if (text.length > maximum || (required && !text)) {
    throw new PlaygroundError(`${label} ${required ? "is required and " : ""}must be at most ${maximum} characters.`);
  }
  return text;
}

export async function readPlaygroundBody(request: Request): Promise<Record<string, unknown>> {
  const maximum = MAX_DISPLAYS * MAX_IMAGE_BYTES + 32 * 1024;
  if (Number(request.headers.get("content-length")) > maximum) {
    throw new PlaygroundError("Request is too large.", 413);
  }
  if (!request.body) throw new PlaygroundError("A JSON body is required.");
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
        throw new PlaygroundError("Request is too large.", 413);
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
    throw new PlaygroundError("Invalid JSON body.");
  }
}

async function validateImage(value: unknown): Promise<PlaygroundImage> {
  const image = objectValue(value);
  if (typeof image.dataUrl !== "string") throw new PlaygroundError("Upload a JPEG or WebP image.");
  if (Buffer.byteLength(image.dataUrl, "utf8") > MAX_IMAGE_BYTES) {
    throw new PlaygroundError("Each stored image data URL must be at most 300 KB.", 413);
  }
  const match = /^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.dataUrl);
  if (!match) throw new PlaygroundError("Only JPEG and WebP data URLs are supported.");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.toString("base64") !== match[2]) throw new PlaygroundError("Invalid image encoding.");
  if (
    typeof image.width !== "number" || typeof image.height !== "number" ||
    !Number.isInteger(image.width) || !Number.isInteger(image.height) ||
    image.width < 1 || image.height < 1 || image.width > MAX_IMAGE_EDGE || image.height > MAX_IMAGE_EDGE
  ) throw new PlaygroundError("Image dimensions must be between 1 and 1600 pixels.");
  try {
    const decoder = sharp(bytes, { failOn: "warning", limitInputPixels: MAX_IMAGE_EDGE * MAX_IMAGE_EDGE });
    const metadata = await decoder.metadata();
    if (
      metadata.format !== match[1] || metadata.width !== image.width || metadata.height !== image.height ||
      (metadata.pages ?? 1) !== 1
    ) throw new PlaygroundError("Image format or dimensions do not match the supplied image.");
    await decoder.raw().toBuffer();
  } catch (error) {
    if (error instanceof PlaygroundError) throw error;
    throw new PlaygroundError("That image is invalid or exceeds 1600 pixels. Upload a JPEG or WebP image.");
  }
  return { dataUrl: image.dataUrl, width: image.width, height: image.height };
}

export async function validateSlots(value: unknown): Promise<Playground["slots"]> {
  if (!Array.isArray(value) || (value.length !== 3 && value.length !== MAX_DISPLAYS)) throw new PlaygroundError("Provide exactly three or six slots.");
  const slots: PlaygroundSlot[] = [];
  for (let index = 0; index < value.length; index++) {
    const slot = objectValue(value[index]);
    if (slot.index !== index) throw new PlaygroundError("Slots must have consecutive indices starting at zero.");
    if (Object.keys(slot).some((key) => !["index", "image", "title", "price", "story"].includes(key))) {
      throw new PlaygroundError("Unknown slot field.");
    }
    if (Object.keys(slot).length === 1) {
      slots.push({ index });
      continue;
    }
    const title = textValue(slot.title, "Product title", 60);
    const story = textValue(slot.story, "Product story", 500);
    if (
      typeof slot.price !== "string" || !/^\d+(?:\.\d+)?$/.test(slot.price) ||
      !Number.isFinite(Number(slot.price))
    ) throw new PlaygroundError("Price must be a nonnegative decimal string, such as 0 or 24.99.");
    slots.push({ index, title, story, price: slot.price, image: await validateImage(slot.image) });
  }
  return slots as Playground["slots"];
}
