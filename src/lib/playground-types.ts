export const MAX_IMAGE_BYTES = 300 * 1024;
export const MAX_IMAGE_EDGE = 1600;

export type PlaygroundImage = {
  dataUrl: string;
  width: number;
  height: number;
};

export type PlaygroundSlot = {
  index: 0 | 1 | 2;
  image?: PlaygroundImage;
  title?: string;
  price?: string;
  story?: string;
};

export type FilledPlaygroundSlot = PlaygroundSlot & {
  image: PlaygroundImage;
  title: string;
  price: string;
  story: string;
};

export type Playground = {
  id: string;
  ownerEmail: string;
  ownerName: string;
  name: string;
  tagline: string;
  published: boolean;
  createdAt: string;
  slots: [PlaygroundSlot, PlaygroundSlot, PlaygroundSlot];
};

export function isFilledSlot(slot: PlaygroundSlot): slot is FilledPlaygroundSlot {
  return Boolean(
    slot.image?.dataUrl && slot.title?.trim() && slot.story?.trim() &&
    typeof slot.price === "string" && /^\d+(?:\.\d+)?$/.test(slot.price) &&
    Number.isFinite(Number(slot.price)),
  );
}
