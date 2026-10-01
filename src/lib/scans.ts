import { findAccount } from "@/lib/accounts";
import { getPlayground, repairPlaygroundScanTarget } from "@/lib/playgrounds";
import { getShowcase, repairShowcaseScanTarget } from "@/lib/showcases";
import { isFilledSlot } from "@/lib/playground-types";
import { parseScanId } from "@/lib/scan-types";
import type { ScanProduct } from "@/lib/scan-types";
import { getStoredScanTarget } from "@/lib/scan-target-store";
import { decodeScanTarget, scanImageFromDataUrl, ScanError } from "@/lib/scan-validation";

export { playgroundScanId, showcaseScanId, parseScanId } from "@/lib/scan-types";
export type { CompiledScanTarget, ScanProduct } from "@/lib/scan-types";

async function publicSeller(ownerEmail: string, ownerName: string): Promise<ScanProduct["seller"]> {
  const account = await findAccount(ownerEmail);
  return { name: ownerName, ...(account?.createdAt ? { joinedAt: account.createdAt } : {}) };
}

async function resolveScanProduct(scanId: string): Promise<Omit<ScanProduct, "targetUrl">> {
  const parsed = parseScanId(scanId);
  if (!parsed) throw new ScanError("Scan product not found.", 404);
  if (parsed.kind === "playground") {
    const playground = await getPlayground(parsed.id);
    const slot = playground.slots[parsed.index];
    if (!playground.published || !isFilledSlot(slot)) throw new ScanError("Scan product not found.", 404);
    return {
      id: scanId,
      title: slot.title,
      price: slot.price,
      story: slot.story,
      image: { dataUrl: slot.image.dataUrl, width: slot.image.width, height: slot.image.height },
      seller: await publicSeller(playground.ownerEmail, playground.ownerName),
      normalHref: `/playground/${playground.id}/product/${parsed.index}`,
    };
  }
  const showcase = await getShowcase(parsed.id);
  if (!showcase) throw new ScanError("Scan product not found.", 404);
  return {
    id: scanId,
    title: showcase.title,
    price: String(showcase.price),
    story: showcase.story,
    image: await scanImageFromDataUrl(showcase.image),
    seller: await publicSeller(showcase.ownerEmail, showcase.ownerName),
    normalHref: `/showcase/${showcase.id}`,
  };
}

export async function getScanProduct(scanId: string): Promise<ScanProduct> {
  const product = await resolveScanProduct(scanId);
  const target = await getStoredScanTarget(scanId, product.image, { title: product.title, price: product.price, story: product.story });
  return { ...product, targetUrl: target ? `/api/scan/${scanId}/target` : null };
}

export async function getScanTarget(scanId: string): Promise<Uint8Array> {
  const product = await resolveScanProduct(scanId);
  const target = await getStoredScanTarget(scanId, product.image, { title: product.title, price: product.price, story: product.story });
  if (!target) throw new ScanError("Scan target not found. Compile the current product photo first.", 404);
  return decodeScanTarget(target);
}

export async function repairScanTarget(scanId: string, ownerEmail: unknown, value: unknown): Promise<void> {
  const parsed = parseScanId(scanId);
  if (!parsed) throw new ScanError("Scan product not found.", 404);
  if (parsed.kind === "playground") {
    await repairPlaygroundScanTarget(parsed.id, parsed.index, ownerEmail, value);
  } else {
    await repairShowcaseScanTarget(parsed.id, ownerEmail, value);
  }
}
