import { describe, it, expect } from 'vitest';
import { traceBeam, prismPolygon, waterRegion, waterSurface } from './optics';
import type { Level, Prism } from './types';

function baseLevel(overrides: Partial<Level> = {}): Level {
  return {
    id: 'test',
    name: 'Test',
    seed: 1,
    width: 800,
    height: 600,
    sources: [{ id: 'src', x: 20, y: 300, angle: 0, color: '#ffffff' }],
    targets: [],
    prisms: [],
    obstacles: [],
    ...overrides,
  };
}

function rectPrism(overrides: Partial<Prism> = {}): Prism {
  return {
    id: 'p1',
    x: 400,
    y: 300,
    rotation: 0,
    shape: 'rectangle',
    width: 100,
    height: 100,
    fill: 1,
    ...overrides,
  };
}

describe('optics', () => {
  it('traces a straight beam through empty space to the edge', () => {
    const level = baseLevel();
    const beam = traceBeam(level);
    expect(beam.stoppedReason).toBe('edge');
    expect(beam.segments.length).toBe(1);
    expect(beam.segments[0].medium).toBe('air');
    expect(beam.segments[0].to.x).toBeCloseTo(800, 1);
  });

  it('refracts when entering a water-filled prism', () => {
    const level = baseLevel({ prisms: [rectPrism()] });
    const beam = traceBeam(level);
    // beam enters prism, refracts, exits, continues
    expect(beam.segments.length).toBeGreaterThanOrEqual(3);
    const waterSeg = beam.segments.find((s) => s.medium === 'water');
    expect(waterSeg).toBeDefined();
    // inside water the beam is bent toward the normal (horizontal beam, vertical edge)
    expect(waterSeg!.to.y).toBeCloseTo(waterSeg!.from.y, 1);
  });

  it('hits a target and stops', () => {
    const level = baseLevel({
      targets: [{ id: 't1', x: 500, y: 300, radius: 20, hit: false }],
    });
    const beam = traceBeam(level);
    expect(beam.stoppedReason).toBe('target');
    expect(beam.hitTargetIds).toContain('t1');
  });

  it('stops at an obstacle', () => {
    const level = baseLevel({
      obstacles: [{ id: 'o1', x: 400, y: 300, width: 20, height: 200, rotation: 0 }],
    });
    const beam = traceBeam(level);
    expect(beam.stoppedReason).toBe('obstacle');
  });

  it('water region shrinks with fill level', () => {
    const full = waterRegion(rectPrism({ fill: 1 }));
    const half = waterRegion(rectPrism({ fill: 0.5 }));
    const none = waterRegion(rectPrism({ fill: 0 }));
    expect(full.length).toBe(4);
    expect(half.length).toBe(4);
    expect(none.length).toBe(0);
    // half-filled: all water points are in lower half (local y >= 0)
    for (const v of half) {
      expect(v.y).toBeGreaterThanOrEqual(300 - 1e-6);
    }
  });

  it('water surface exists only for partial fill', () => {
    expect(waterSurface(rectPrism({ fill: 0.5 }))).not.toBeNull();
    expect(waterSurface(rectPrism({ fill: 0 }))).toBeNull();
    expect(waterSurface(rectPrism({ fill: 1 }))).toBeNull();
  });

  it('prism polygon has correct vertex count per shape', () => {
    expect(prismPolygon(rectPrism({ shape: 'rectangle' })).length).toBe(4);
    expect(prismPolygon(rectPrism({ shape: 'triangle' })).length).toBe(3);
    expect(prismPolygon(rectPrism({ shape: 'trapezoid', topWidth: 40 })).length).toBe(4);
  });

  it('beam through partially filled prism stays in air above water', () => {
    const level = baseLevel({
      prisms: [rectPrism({ fill: 0.3 })],
      sources: [{ id: 'src', x: 20, y: 250, angle: 0, color: '#ffffff' }],
    });
    const beam = traceBeam(level);
    // beam at y=250 is above water surface (y=300+50-0.3*100=335), so no water segment
    expect(beam.segments.every((s) => s.medium === 'air')).toBe(true);
  });
});

describe('water-wired optics', () => {
  it('tints water segments via fresnelTint and loses energy via absorption', () => {
    const level = baseLevel({ prisms: [rectPrism({ fill: 1 })] });
    const beam = traceBeam(level);
    const waterSeg = beam.segments.find((s) => s.medium === 'water');
    expect(waterSeg).toBeDefined();
    expect(waterSeg!.color).not.toBe('#ffffff');
    expect(waterSeg!.color).toMatch(/^#[0-9a-f]{6}$/);
    expect(beam.energy).toBeLessThan(1);
  });
});
