import { describe, it, expect } from 'vitest';
import { createRng, generateLevel, builtInLevels } from './levels';

describe('createRng', () => {
  it('is deterministic', () => {
    const a = createRng(7);
    const b = createRng(7);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });
  it('produces values in [0,1)', () => {
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('generateLevel', () => {
  it('is deterministic for the same seed', () => {
    expect(generateLevel(42)).toEqual(generateLevel(42));
  });
  it('differs across seeds', () => {
    expect(generateLevel(1)).not.toEqual(generateLevel(2));
  });
  it('produces a valid level with entities inside bounds', () => {
    const lvl = generateLevel(99);
    expect(lvl.sources).toHaveLength(1);
    expect(lvl.targets.length).toBeGreaterThan(0);
    expect(lvl.prisms.length).toBeGreaterThan(0);
    for (const p of lvl.prisms) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(lvl.width);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(lvl.height);
      expect(p.fill).toBeGreaterThan(0);
      expect(p.fill).toBeLessThanOrEqual(1);
    }
  });
  it('built-in levels are unique', () => {
    const ids = builtInLevels().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
