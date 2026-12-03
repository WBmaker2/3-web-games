export function isTargetCombo(active: number[], target: number[]): boolean {
  return target.every((t) => active.includes(t));
}

export function growPlant(current: number, hasCombo: boolean, rate = 0.5, decay = 0.2): number {
  if (hasCombo) return Math.min(100, current + rate);
  return Math.max(0, current - decay);
}

export function energyCost(nodeCount: number, maxNodes: number): number {
  return nodeCount <= maxNodes ? 0 : (nodeCount - maxNodes) * 10;
}