import { randomUUID } from "node:crypto";
import { findAccount } from "@/lib/accounts";
import { readRecord, writeRecord, deleteRecord } from "@/lib/store";
import { createSeedPlayground } from "@/lib/playground-seed";
import { isFilledSlot } from "@/lib/playground-types";
import type { Playground, PlaygroundImage, PlaygroundSlot } from "@/lib/playground-types";
import { PlaygroundError, objectValue, textValue, validateSlots } from "@/lib/playground-validation";
import { playgroundScanId } from "@/lib/scan-types";
import type { CompiledScanTarget } from "@/lib/scan-types";
import { prepareScanTarget, ScanError } from "@/lib/scan-validation";
import { deleteScanTarget, getStoredScanTarget, storeScanTarget } from "@/lib/scan-target-store";

export type { Playground, PlaygroundSlot } from "@/lib/playground-types";

type StoredSlot = Omit<PlaygroundSlot, "image"> & { hasImage?: boolean };
type StoredPlayground = Omit<Playground, "slots"> & { slots: StoredSlot[] };

let queue: Promise<unknown> = Promise.resolve();

function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation, operation);
  queue = result.catch(() => undefined);
  return result;
}

function imageKey(id: string, index: number): string {
  return `playground:${id}:slot:${index}`;
}

function metadata(playground: Playground): StoredPlayground {
  return {
    ...playground,
    slots: playground.slots.map(({ image, ...slot }) => ({ ...slot, ...(image ? { hasImage: true } : {}) })) as StoredPlayground["slots"],
  };
}

async function hydrate(stored: StoredPlayground): Promise<Playground> {
  const slots = await Promise.all(stored.slots.map(async ({ hasImage, ...slot }) => {
    if (!hasImage) return slot;
    const image = await readRecord<PlaygroundImage>(imageKey(stored.id, slot.index));
    if (!image) throw new Error(`Missing playground image: ${stored.id}/${slot.index}`);
    return { ...slot, image };
  }));
  return { ...stored, slots: slots as Playground["slots"] };
}

async function readMetadata(): Promise<StoredPlayground[]> {
  const stored = await readRecord<StoredPlayground[]>("playgrounds");
  if (stored !== null) {
    if (!Array.isArray(stored)) throw new Error("Invalid playground metadata collection.");
    return stored;
  }
  const seed = await createSeedPlayground();
  for (const slot of seed.slots) await writeRecord(imageKey(seed.id, slot.index), slot.image);
  const initial = [metadata(seed)];
  await writeRecord("playgrounds", initial);
  return initial;
}

export async function requirePlaygroundOwner(ownerEmail: unknown, readOnly = false) {
  const email = textValue(ownerEmail, "Owner email", 254);
  const account = await findAccount(email);
  if (!account || account.role !== "seller") throw new PlaygroundError("An entrepreneur account is required.", 403);
  if (!readOnly && account.status === "canceled") throw new PlaygroundError("Your account is read-only. Reactivate to edit playgrounds.", 403);
  return account;
}

export async function listPlaygrounds(options: { ownerEmail?: string; limit?: number } = {}): Promise<Playground[]> {
  const owner = options.ownerEmail !== undefined ? await requirePlaygroundOwner(options.ownerEmail, true) : null;
  if (options.limit !== undefined && (!Number.isSafeInteger(options.limit) || options.limit < 1)) {
    throw new PlaygroundError("Limit must be a positive integer.");
  }
  return exclusive(async () => {
    const rows = (await readMetadata())
      .filter((item) => owner ? item.ownerEmail.toLowerCase() === owner.email.toLowerCase() : item.published)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
    return Promise.all(rows.slice(0, options.limit).map(hydrate));
  });
}

export async function getPlayground(id: string, ownerEmail?: string): Promise<Playground> {
  return exclusive(async () => {
    const stored = (await readMetadata()).find((item) => item.id === id);
    if (!stored) throw new PlaygroundError("Playground not found.", 404);
    if (!stored.published) {
      if (ownerEmail === undefined) throw new PlaygroundError("Playground not found.", 404);
      const owner = await requirePlaygroundOwner(ownerEmail, true);
      if (owner.email.toLowerCase() !== stored.ownerEmail.toLowerCase()) throw new PlaygroundError("Playground not found.", 404);
    }
    return hydrate(stored);
  });
}

export async function createPlayground(input: Record<string, unknown>): Promise<Playground> {
  const owner = await requirePlaygroundOwner(input.ownerEmail);
  const name = textValue(input.name, "Playground name", 80);
  const tagline = input.tagline === undefined ? "" : textValue(input.tagline, "Tagline", 160, false);
  return exclusive(async () => {
    const rows = await readMetadata();
    const playground: Playground = {
      id: randomUUID(),
      ownerEmail: owner.email,
      ownerName: owner.name,
      name,
      tagline,
      published: false,
      createdAt: new Date().toISOString(),
      slots: [{ index: 0 }, { index: 1 }, { index: 2 }],
    };
    await writeRecord("playgrounds", [...rows, metadata(playground)]);
    return playground;
  });
}

export async function updatePlayground(id: string, input: Record<string, unknown>): Promise<Playground> {
  const owner = await requirePlaygroundOwner(input.ownerEmail);
  const name = input.name === undefined ? undefined : textValue(input.name, "Playground name", 80);
  const tagline = input.tagline === undefined ? undefined : textValue(input.tagline, "Tagline", 160, false);
  if (input.published !== undefined && typeof input.published !== "boolean") throw new PlaygroundError("Published must be a boolean.");
  const slots = input.slots === undefined ? undefined : await validateSlots(input.slots);
  const suppliedTargets = input.scanTargets === undefined ? {} : objectValue(input.scanTargets);
  return exclusive(async () => {
    const rows = await readMetadata();
    const index = rows.findIndex((item) => item.id === id);
    if (index === -1) throw new PlaygroundError("Playground not found.", 404);
    if (rows[index].ownerEmail.toLowerCase() !== owner.email.toLowerCase()) {
      throw new PlaygroundError("Only the playground owner can make changes.", 403);
    }
    const previous = await hydrate(rows[index]);
    if (slots && slots.length < previous.slots.length) {
      throw new PlaygroundError("Displays changed. Reload the exhibition before saving.", 409);
    }
    const updated: Playground = {
      ...previous,
      ...(name !== undefined ? { name } : {}),
      ...(tagline !== undefined ? { tagline } : {}),
      ...(slots !== undefined ? { slots } : {}),
      ...(typeof input.published === "boolean" ? { published: input.published } : {}),
    };
    if (Object.keys(suppliedTargets).some((key) => !updated.slots.some((slot) => String(slot.index) === key))) {
      throw new ScanError("Scan targets must use existing slot keys.");
    }
    if (!updated.slots.some(isFilledSlot)) {
      if (input.published === true) throw new PlaygroundError("Add at least one complete product before publishing.");
      updated.published = false;
    }
    const preparedTargets: Array<{ scanId: string; target: CompiledScanTarget }> = [];
    for (const slot of updated.slots) {
      const supplied = Object.hasOwn(suppliedTargets, String(slot.index));
      if (!isFilledSlot(slot)) {
        if (supplied) throw new ScanError("Only complete product slots can have scan targets.");
        continue;
      }
      const scanId = playgroundScanId(id, slot.index);
      const details = { title: slot.title, price: slot.price, story: slot.story };
      if (supplied) {
        preparedTargets.push({ scanId, target: prepareScanTarget(suppliedTargets[String(slot.index)], slot.image, details) });
      } else if (updated.published && !await getStoredScanTarget(scanId, slot.image, details)) {
        throw new ScanError(`Compile a scan target for product ${slot.index + 1} before publishing.`);
      }
    }
    for (const { scanId, target } of preparedTargets) await storeScanTarget(scanId, target);
    if (slots) {
      for (const slot of slots) {
        if (slot.image) await writeRecord(imageKey(id, slot.index), slot.image);
      }
    }
    rows[index] = metadata(updated);
    await writeRecord("playgrounds", rows);
    if (slots) {
      for (const slot of slots) {
        if (!slot.image && previous.slots[slot.index]?.image) {
          await deleteRecord(imageKey(id, slot.index));
          await deleteScanTarget(playgroundScanId(id, slot.index));
        }
      }
    }
    return updated;
  });
}

export async function repairPlaygroundScanTarget(id: string, slotIndex: number, ownerEmail: unknown, value: unknown): Promise<void> {
  const owner = await requirePlaygroundOwner(ownerEmail);
  await exclusive(async () => {
    const stored = (await readMetadata()).find((item) => item.id === id);
    if (!stored) throw new ScanError("Scan product not found.", 404);
    if (stored.ownerEmail.toLowerCase() !== owner.email.toLowerCase()) throw new ScanError("Only the product owner can update its scan target.", 403);
    const slot = (await hydrate(stored)).slots[slotIndex];
    if (!isFilledSlot(slot)) throw new ScanError("Scan product not found.", 404);
    const target = prepareScanTarget(value, slot.image, { title: slot.title, price: slot.price, story: slot.story });
    await storeScanTarget(playgroundScanId(id, slotIndex), target);
  });
}
