import { describe, it, expect } from 'vitest';
import { overlaps, computeGhostFrame } from '../src/games/echo/EchoDriftRules';
import { isTargetCombo, growPlant } from '../src/games/signal/SignalGardenPuzzle';
import { isDocked, canGrab } from '../src/games/orbit/OrbitSalvagePhysics';

describe('Echo Drift rules', () => {
  it('overlap detects collision', () => {
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 0, w: 10, h: 10 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 100, y: 0, w: 10, h: 10 })).toBe(false);
  });
  it('ghost frame delayed', () => {
    const rec = [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
    expect(computeGhostFrame(rec, 2, 1)).toEqual({ x: 2, y: 2 });
    expect(computeGhostFrame(rec, 0, 1)).toBeNull();
  });
});

describe('Signal Garden rules', () => {
  it('target combo', () => {
    expect(isTargetCombo([440, 550, 660], [440, 550, 660])).toBe(true);
    expect(isTargetCombo([440, 550], [440, 550, 660])).toBe(false);
  });
  it('plant growth', () => {
    expect(growPlant(0, true)).toBe(0.5);
    expect(growPlant(100, true)).toBe(100);
    expect(growPlant(5, false)).toBe(4.8);
  });
});

describe('Orbit Salvage rules', () => {
  it('docking', () => {
    expect(isDocked({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 4)).toBe(true);
    expect(isDocked({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 4)).toBe(false);
  });
  it('grab range', () => {
    expect(canGrab({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 3)).toBe(true);
    expect(canGrab({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }, 3)).toBe(false);
  });
});