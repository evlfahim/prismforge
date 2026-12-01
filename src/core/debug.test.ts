import { describe, it, expect } from 'vitest';
import { createGame, buildDebugInfo, builtInLevels } from './index';

describe('buildDebugInfo', () => {
  it('reports beam path, fills, and target status', () => {
    const level = builtInLevels()[0];
    const state = createGame(level);
    const info = buildDebugInfo(level, state);
    expect(info.segmentCount).toBe(state.beam.segments.length);
    expect(info.prisms).toHaveLength(level.prisms.length);
    expect(info.targets).toHaveLength(level.targets.length);
    expect(info.prisms[0].fill).toBe(level.prisms[0].fill);
    expect(info.segments.length).toBe(info.segmentCount);
    expect(info.beamLength).toBeCloseTo(state.beam.length, 5);
    expect(info.stoppedReason).toBe(state.beam.stoppedReason);
  });

  it('marks target hit status from beam', () => {
    const level = builtInLevels()[0];
    const state = createGame(level);
    const info = buildDebugInfo(level, state);
    for (const t of info.targets) {
      const target = level.targets.find((x) => x.id === t.id)!;
      expect(t.hit).toBe(state.beam.hitTargetIds.includes(target.id));
    }
  });
});
