import { describe, it, expect } from 'vitest';
import {
  clampFill,
  surfaceLocalY,
  waterRegion,
  waterSurface,
  fillFraction,
  opticalPathLength,
  absorptionCoefficient,
  fresnelTint,
  waterColor,
} from './water';
import type { Prism } from './types';

function rectPrism(overrides: Partial<Prism> = {}): Prism {
  return {
    id: 'p1',
    x: 100,
    y: 100,
    rotation: 0,
    shape: 'rectangle',
    width: 100,
    height: 100,
    fill: 0.5,
    ...overrides,
  };
}

describe('water model', () => {
  it('clamps fill to 0..1', () => {
    expect(clampFill(-0.5)).toBe(0);
    expect(clampFill(1.5)).toBe(1);
    expect(clampFill(0.4)).toBeCloseTo(0.4);
    expect(clampFill(NaN)).toBe(0);
  });

  it('computes surface local y from fill', () => {
    expect(surfaceLocalY(rectPrism({ fill: 0 }))).toBeCloseTo(50);
    expect(surfaceLocalY(rectPrism({ fill: 1 }))).toBeCloseTo(-50);
    expect(surfaceLocalY(rectPrism({ fill: 0.5 }))).toBeCloseTo(0);
  });

  it('returns empty region for zero fill and full polygon for full fill', () => {
    expect(waterRegion(rectPrism({ fill: 0 }))).toHaveLength(0);
    expect(waterRegion(rectPrism({ fill: 1 }))).toHaveLength(4);
  });

  it('clips region to water half for partial fill', () => {
    const region = waterRegion(rectPrism({ fill: 0.5 }));
    expect(region.length).toBeGreaterThanOrEqual(2);
    for (const v of region) {
      expect(v.y).toBeGreaterThanOrEqual(100 - 1e-6); // world y >= center
    }
  });

  it('returns a surface segment for partial fill only', () => {
    expect(waterSurface(rectPrism({ fill: 0 }))).toBeNull();
    expect(waterSurface(rectPrism({ fill: 1 }))).toBeNull();
    const ws = waterSurface(rectPrism({ fill: 0.5 }));
    expect(ws).not.toBeNull();
    expect(ws!.a.y).toBeCloseTo(100, 1);
    expect(ws!.b.y).toBeCloseTo(100, 1);
  });

  it('reports fill fraction and optical path length', () => {
    expect(fillFraction(rectPrism({ fill: 0.7 }))).toBeCloseTo(0.7);
    expect(opticalPathLength(rectPrism({ fill: 0.7 }))).toBeCloseTo(70);
  });

  it('increases absorption with fill', () => {
    expect(absorptionCoefficient(rectPrism({ fill: 0 }))).toBe(0);
    expect(absorptionCoefficient(rectPrism({ fill: 0.5 }))).toBeGreaterThan(absorptionCoefficient(rectPrism({ fill: 0.2 })));
  });

  it('tints beam color toward water blue with fill', () => {
    const base = fresnelTint(rectPrism({ fill: 0 }), '#ffffff');
    const filled = fresnelTint(rectPrism({ fill: 1 }), '#ffffff');
    expect(base).toBe('#ffffff');
    expect(filled).not.toBe('#ffffff');
    expect(filled).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('returns transparent water color at zero fill', () => {
    expect(waterColor(rectPrism({ fill: 0 }))).toBe('rgba(0,0,0,0)');
    expect(waterColor(rectPrism({ fill: 0.5 }))).toContain('rgba(');
  });
});
