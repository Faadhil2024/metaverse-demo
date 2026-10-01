export const MAX_SCAN_ITEM_BYTES = 300 * 1024;
export const MAX_SCAN_IMAGE_BYTES = 180 * 1024;
export const MAX_SCAN_TARGET_RAW_BYTES = 4 * 1024 * 1024;
export const SCAN_METADATA_RESERVE_BYTES = 4 * 1024;

export type CompiledScanTarget = {
  gzipBase64: string;
  imageHash: string;
  width: number;
  height: number;
};

export type ScanProduct = {
  id: string;
  title: string;
  price: string;
  story: string;
  image: { dataUrl: string; width: number; height: number };
  seller: { name: string; joinedAt?: string };
  normalHref: string;
  targetUrl: string | null;
};

export type ParsedScanId =
  | { kind: "playground"; id: string; index: 0 | 1 | 2 }
  | { kind: "showcase"; id: string };

const UUID_PATTERN = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const playgroundPattern = new RegExp(`^p-(${UUID_PATTERN})-([012])$`);
const showcasePattern = new RegExp(`^s-(${UUID_PATTERN})$`);

export function parseScanId(value: string): ParsedScanId | null {
  const playground = playgroundPattern.exec(value);
  if (playground && playground[0] === value) return { kind: "playground", id: playground[1], index: Number(playground[2]) as 0 | 1 | 2 };
  const showcase = showcasePattern.exec(value);
  return showcase && showcase[0] === value ? { kind: "showcase", id: showcase[1] } : null;
}

export function playgroundScanId(id: string, index: number): string {
  const value = `p-${id}-${index}`;
  if (!parseScanId(value)) throw new Error("Invalid playground scan ID.");
  return value;
}

export function showcaseScanId(id: string): string {
  const value = `s-${id}`;
  if (!parseScanId(value)) throw new Error("Invalid showcase scan ID.");
  return value;
}
