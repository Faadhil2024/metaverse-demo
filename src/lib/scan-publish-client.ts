import { isFilledSlot, type Playground, type PlaygroundImage } from "@/lib/playground-types";
import { MAX_SCAN_IMAGE_BYTES, playgroundScanId, type CompiledScanTarget, type ScanProduct } from "@/lib/scan-types";
import { preparePlaygroundImage } from "@/lib/playground-image";
import { compileScanTarget } from "@/lib/scan-compiler-client";

export async function prepareScanImage(dataUrl: string): Promise<PlaygroundImage> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  if (dataUrl.length <= MAX_SCAN_IMAGE_BYTES && Math.max(image.naturalWidth, image.naturalHeight) <= 1600) {
    return { dataUrl, width: image.naturalWidth, height: image.naturalHeight };
  }
  const blob = await (await fetch(dataUrl)).blob();
  return preparePlaygroundImage(new File([blob], "product-photo", { type: blob.type }));
}

export async function preparePlaygroundScanPublication(playground: Playground, onProgress: (message: string) => void, signal?: AbortSignal) {
  const slots: Playground["slots"] = [...playground.slots];
  const scanTargets: Partial<Record<number, CompiledScanTarget>> = {};
  for (const slot of slots) {
    if (!isFilledSlot(slot)) continue;
    signal?.throwIfAborted();
    const image = await prepareScanImage(slot.image.dataUrl);
    slots[slot.index] = { ...slot, image };
    if (playground.published) {
      const response = await fetch(`/api/scan/${playgroundScanId(playground.id, slot.index)}`, { cache: "no-store", signal });
      if (response.ok) {
        const { product } = await response.json() as { product: ScanProduct };
        if (product.targetUrl && product.image.dataUrl === image.dataUrl) continue;
      } else if (response.status !== 404) throw new Error("Couldn't check the current AR target. Please try publishing again.");
    }
    onProgress(`Preparing AR canvas ${slot.index + 1} of ${slots.length}...`);
    scanTargets[slot.index] = await compileScanTarget(image, (progress) => onProgress(`Preparing AR canvas ${slot.index + 1} of ${slots.length} · ${Math.round(progress)}%`), signal);
  }
  signal?.throwIfAborted();
  return { slots, scanTargets };
}
