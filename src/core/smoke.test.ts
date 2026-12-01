/**
 * Core smoke test: exercises the public plugin API end-to-end on a built-in level.
 */
import { describe, it, expect } from 'vitest';
import {
  allBuiltInLevels,
  createGame,
  rotatePrism,
  setFill,
  resetGame,
  traceBeam,
  buildDebugInfo,
  parseLevelJson,
  generateLevel,
} from './index';

describe('core smoke', () => {
  it('loads built-in levels and starts in playing status', () => {
    const levels = allBuiltInLevels();
    expect(levels.length).toBeGreaterThan(0);
    for (const level of levels) {
      const state = createGame(level);
      expect(state.status).toBe('playing');
      expect(state.beam.segments.length).toBeGreaterThan(0);
    }
  });

  it('rotate/fill/reset round-trip through the plugin API', () => {
    const level = allBuiltInLevels()[0];
    let state = createGame(level);
    let cur = level;
    const prism = cur.prisms[0];
    expect(prism).toBeDefined();

    const rot = rotatePrism(state, cur, prism.id, 0.1);
    state = rot.state; cur = rot.level;
    expect(state.moves).toBe(1);

    const fill = setFill(state, cur, prism.id, 0.5);
    state = fill.state; cur = fill.level;
    expect(state.moves).toBe(2);
    expect(cur.prisms[0].fill).toBe(0.5);

    const reset = resetGame(state, cur);
    expect(reset.moves).toBe(0);
    expect(['won', 'lost', 'playing']).toContain(reset.status);
  });

  it('traceBeam and buildDebugInfo agree with game state', () => {
    const level = allBuiltInLevels()[0];
    const state = createGame(level);
    const beam = traceBeam(level);
    expect(beam.segments.length).toBe(state.beam.segments.length);
    const info = buildDebugInfo(level, state);
    expect(info.segmentCount).toBe(state.beam.segments.length);
    expect(info.prisms.length).toBe(level.prisms.length);
    expect(info.targets.length).toBe(level.targets.length);
  });

  it('parseLevelJson and generateLevel are deterministic', () => {
    const level = allBuiltInLevels()[0];
    const parsed = parseLevelJson(JSON.stringify(level));
    expect(parsed.id).toBe(level.id);
    expect(parsed.prisms.length).toBe(level.prisms.length);
    const a = generateLevel(42);
    const b = generateLevel(42);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
