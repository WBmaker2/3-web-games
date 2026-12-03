export function distance(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function isDocked(debris: { x: number; y: number; z: number }, station: { x: number; y: number; z: number }, radius = 4): boolean {
  return distance(debris, station) <= radius;
}

export function canGrab(ship: { x: number; y: number; z: number }, debris: { x: number; y: number; z: number }, range = 3): boolean {
  return distance(ship, debris) <= range;
}