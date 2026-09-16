import { readCollection, writeCollection } from "@/lib/store";
import type { Showcase } from "@/lib/showcase-types";

export type { Showcase };

export async function listShowcases() {
  const items = await readCollection<Showcase>("showcases");
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getShowcase(id: string) {
  return (await readCollection<Showcase>("showcases")).find((s) => s.id === id) ?? null;
}

export async function createShowcase(input: Omit<Showcase, "id" | "likes" | "views" | "createdAt">) {
  const items = await readCollection<Showcase>("showcases");
  const showcase: Showcase = {
    ...input,
    id: crypto.randomUUID(),
    likes: 0,
    views: 0,
    createdAt: new Date().toISOString(),
  };
  await writeCollection("showcases", [...items, showcase]);
  return showcase;
}

export async function deleteShowcase(id: string, ownerEmail: string) {
  const items = await readCollection<Showcase>("showcases");
  const next = items.filter((s) => !(s.id === id && s.ownerEmail.toLowerCase() === ownerEmail.toLowerCase()));
  if (next.length === items.length) return false;
  await writeCollection("showcases", next);
  return true;
}

export async function recordView(id: string) {
  const items = await readCollection<Showcase>("showcases");
  const item = items.find((s) => s.id === id);
  if (!item) return;
  item.views += 1;
  await writeCollection("showcases", items).catch(() => undefined);
}
