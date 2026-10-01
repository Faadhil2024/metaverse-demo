import { readCollection, writeCollection } from "@/lib/store";
import type { Showcase } from "@/lib/showcase-types";
import { showcaseScanId } from "@/lib/scan-types";
import { deleteScanTarget, storeScanTarget } from "@/lib/scan-target-store";
import { prepareScanTarget, scanImageFromDataUrl, ScanError } from "@/lib/scan-validation";
import { requirePlaygroundOwner } from "@/lib/playgrounds";
import { textValue } from "@/lib/playground-validation";

export type { Showcase };

export async function listShowcases() {
  const items = await readCollection<Showcase>("showcases");
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getShowcase(id: string) {
  return (await readCollection<Showcase>("showcases")).find((s) => s.id === id) ?? null;
}

export async function createShowcase(input: Omit<Showcase, "id" | "likes" | "views" | "createdAt">, scanTarget: unknown) {
  textValue(input.title, "Product title", 60);
  textValue(input.story, "Product story", 500);
  const image = await scanImageFromDataUrl(input.image);
  const target = prepareScanTarget(scanTarget, image, { title: input.title, price: String(input.price), story: input.story });
  const items = await readCollection<Showcase>("showcases");
  const showcase: Showcase = {
    ...input,
    id: crypto.randomUUID(),
    likes: 0,
    views: 0,
    createdAt: new Date().toISOString(),
  };
  await storeScanTarget(showcaseScanId(showcase.id), target);
  await writeCollection("showcases", [...items, showcase]);
  return showcase;
}

export async function deleteShowcase(id: string, ownerEmail: string) {
  const items = await readCollection<Showcase>("showcases");
  const next = items.filter((s) => !(s.id === id && s.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()));
  if (next.length === items.length) return false;
  await writeCollection("showcases", next);
  await deleteScanTarget(showcaseScanId(id));
  return true;
}

export async function repairShowcaseScanTarget(id: string, ownerEmail: unknown, value: unknown): Promise<void> {
  const owner = await requirePlaygroundOwner(ownerEmail);
  const showcase = await getShowcase(id);
  if (!showcase) throw new ScanError("Scan product not found.", 404);
  if (showcase.ownerEmail.toLowerCase() !== owner.email.toLowerCase()) throw new ScanError("Only the product owner can update its scan target.", 403);
  const image = await scanImageFromDataUrl(showcase.image);
  const target = prepareScanTarget(value, image, { title: showcase.title, price: String(showcase.price), story: showcase.story });
  await storeScanTarget(showcaseScanId(id), target);
}

export async function recordView(id: string) {
  const items = await readCollection<Showcase>("showcases");
  const item = items.find((s) => s.id === id);
  if (!item) return;
  item.views += 1;
  await writeCollection("showcases", items).catch(() => undefined);
}
