export interface Rect { x: number; y: number; w: number; h: number; }

export function overlaps(a: Rect, b: Rect): boolean {
  return Math.abs(a.x - b.x) * 2 < (a.w + b.w) &&
         Math.abs(a.y - b.y) * 2 < (a.h + b.h);
}

export function shouldOpenDoor(switchActive: boolean): boolean {
  return switchActive;
}

export function computeGhostFrame(record: { x: number; y: number }[], index: number, delay: number): { x: number; y: number } | null {
  const srcIndex = index - delay;
  if (srcIndex < 0 || srcIndex >= record.length) return null;
  return record[srcIndex];
}