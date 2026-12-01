import { describe, it, expect } from 'vitest';
import { parseLevel, parseLevelJson, LevelParseError } from './loader';
import { builtInJsonLevels, allBuiltInLevels } from './levels';

describe('parseLevel', () => {
  it('parses a valid level', () => {
    const lvl = parseLevel({
      id: 't', name: 'T', seed: 1, width: 100, height: 100,
      sources: [{ id: 's', x: 0, y: 0, angle: 0, color: '#fff' }],
      targets: [{ id: 't1', x: 50, y: 50, radius: 10 }],
      prisms: [{ id: 'p', x: 10, y: 10, rotation: 0, shape: 'triangle', width: 20, height: 20, fill: 0.5 }],
      obstacles: [],
    });
    expect(lvl.id).toBe('t');
    expect(lvl.prisms[0].fill).toBe(0.5);
    expect(lvl.targets[0].hit).toBe(false);
  });
  it('rejects missing sources', () => {
    expect(() => parseLevel({ id: 't', width: 10, height: 10, sources: [], targets: [{ id: 't', x: 0, y: 0, radius: 5 }], prisms: [] })).toThrow(LevelParseError);
  });
  it('rejects bad fill', () => {
    expect(() => parseLevel({ id: 't', width: 10, height: 10, sources: [{ id: 's', x: 0, y: 0 }], targets: [{ id: 't', x: 0, y: 0, radius: 5 }], prisms: [{ id: 'p', x: 0, y: 0, shape: 'triangle', width: 5, height: 5, fill: 2 }] })).toThrow(LevelParseError);
  });
  it('rejects duplicate ids', () => {
    expect(() => parseLevel({ id: 't', width: 10, height: 10, sources: [{ id: 'x', x: 0, y: 0 }], targets: [{ id: 'x', x: 0, y: 0, radius: 5 }], prisms: [] })).toThrow(LevelParseError);
  });
  it('parses JSON string', () => {
    const lvl = parseLevelJson('{"id":"x","width":10,"height":10,"sources":[{"id":"s","x":0,"y":0}],"targets":[{"id":"t","x":1,"y":1,"radius":5}],"prisms":[]}');
    expect(lvl.id).toBe('x');
  });
  it('rejects invalid JSON', () => {
    expect(() => parseLevelJson('not json')).toThrow(LevelParseError);
  });
});

describe('built-in JSON levels', () => {
  it('loads and validates', () => {
    const levels = builtInJsonLevels();
    expect(levels.length).toBeGreaterThanOrEqual(3);
    for (const l of levels) {
      expect(l.sources.length).toBeGreaterThan(0);
      expect(l.targets.length).toBeGreaterThan(0);
      expect(l.prisms.length).toBeGreaterThan(0);
    }
  });
  it('all built-in levels are unique', () => {
    const ids = allBuiltInLevels().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('optional fields', () => {
  it('allows missing prisms, id, name, seed', () => {
    const lvl = parseLevel({
      width: 10, height: 10,
      sources: [{ id: 's', x: 0, y: 0 }],
      targets: [{ id: 't', x: 1, y: 1, radius: 5 }],
    });
    expect(lvl.prisms).toEqual([]);
    expect(lvl.id).toBe('level');
    expect(lvl.name).toBe('level');
    expect(lvl.seed).toBe(0);
  });
  it('auto-generates prism ids when missing', () => {
    const lvl = parseLevel({
      width: 10, height: 10,
      sources: [{ id: 's', x: 0, y: 0 }],
      targets: [{ id: 't', x: 1, y: 1, radius: 5 }],
      prisms: [{ x: 1, y: 1, shape: 'rectangle', width: 5, height: 5 }],
    });
    expect(lvl.prisms[0].id).toBe('prism-0');
  });
});
