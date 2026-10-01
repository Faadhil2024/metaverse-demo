import { readRecord, writeRecord, deleteRecord } from "@/lib/store";
import { parseScanId } from "@/lib/scan-types";
import type { CompiledScanTarget, ScanProduct } from "@/lib/scan-types";
import { prepareScanTarget, scanImageHash, ScanError } from "@/lib/scan-validation";
import { PlaygroundError } from "@/lib/playground-validation";
import seedTargets from "../../data/scan-demo-targets.json";

const demoScanIds = new Set([0, 1, 2].map((index) => `p-a6f24743-80aa-4bdb-94df-53b9d9f572b7-${index}`));

function targetKey(scanId: string): string {
  if (!parseScanId(scanId)) throw new ScanError("Scan product not found.", 404);
  return `scan:${scanId}:target`;
}

export async function getStoredScanTarget(scanId: string, image: ScanProduct["image"], metadata: unknown = {}): Promise<CompiledScanTarget | null> {
  const key = targetKey(scanId);
  const stored = await readRecord<CompiledScanTarget>(key);
  let candidate = stored;
  if (stored === null && demoScanIds.has(scanId)) {
    candidate = (seedTargets as Record<string, CompiledScanTarget>)[scanImageHash(image.dataUrl)] ?? null;
  }
  if (candidate === null) return null;
  try {
    const target = prepareScanTarget(candidate, image, metadata);
    if (stored === null) await writeRecord(key, target);
    return target;
  } catch (error) {
    if (error instanceof PlaygroundError) return null;
    throw error;
  }
}

export async function storeScanTarget(scanId: string, target: CompiledScanTarget): Promise<void> {
  await writeRecord(targetKey(scanId), target);
}

export async function deleteScanTarget(scanId: string): Promise<void> {
  await deleteRecord(targetKey(scanId));
}
