export const MAX_W = 2.4;
export const MAX_H = 1.6;
export const PX_PER_UNIT = 400;
export const NEAR = 3;
export const FAR = 3.6;
export const FRAME_X = [-4, 0, 4] as const;
export const FRAME_Y = 2.15;
export const FRAME_Z = -4.34;
export const ROOM_BOUNDS = { minX: -5.7, maxX: 5.7, minZ: -2, maxZ: 5.25 };

export function fitImage(width: number, height: number) {
  const dispW = width / PX_PER_UNIT;
  const dispH = height / PX_PER_UNIT;
  const scale = Math.min(1, MAX_W / dispW, MAX_H / dispH);
  return { width: dispW * scale, height: dispH * scale };
}

export function withinInspectionRange(distance: number, alreadyOpen: boolean) {
  return distance <= (alreadyOpen ? FAR : NEAR);
}

export function clampPosition(x: number, z: number) {
  return {
    x: Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, x)),
    z: Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, z)),
  };
}
