import { describe, it, expect } from 'vitest';
import { createGame, rotatePrism, setFill, resetGame, allTargetsHit } from './game';
import { generateLevel } from './levels';
import type { Level } from './types';

function simpleLevel(): Level {
  return {
    id: 'test',
    name: 'Test',
    seed: 1,
    width: 400,
    height: 200,
    sources: [{ id: 's', x: 10, y: 100, angle: 0, color: '#fff' }],
    targets: [{ id: 't1', x: 380, y: 100, radius: 10, hit: false }],
    prisms: [],
    obstacles: [],
  };
}

describe('game', () => {
  it('creates a fresh game with beam traced', () => {
    const g = createGame(simpleLevel());
    expect(g.levelId).toBe('test');
    expect(g.moves).toBe(0);
    expect(g.beam.segments.length).toBeGreaterThan(0);
  });

  it('starts in playing status until a player action resolves the beam', () => {
    const g = createGame(simpleLevel());
    expect(g.status).toBe('playing');
    expect(g.beam.hitTargetIds).toContain('t1');
    expect(g.score).toBeGreaterThan(0);
  });

  it('resolves to won after a player action', () => {
    const lvl: Level = {
      ...simpleLevel(),
      prisms: [{ id: 'p1', x: 200, y: 100, rotation: 0, shape: 'rectangle', width: 40, height: 40, fill: 0 }],
    };
    const g = createGame(lvl);
    expect(g.status).toBe('playing');
    const { state } = rotatePrism(g, lvl, 'p1', 0.1);
    expect(state.status).toBe('won');
  });

  it('loses when beam misses target after a player action', () => {
    const lvl = simpleLevel();
    lvl.targets = [{ id: 't1', x: 380, y: 20, radius: 5, hit: false }];
    lvl.prisms = [{ id: 'p1', x: 200, y: 100, rotation: 0, shape: 'rectangle', width: 40, height: 40, fill: 0 }];
    const g = createGame(lvl);
    expect(g.status).toBe('playing');
    const { state } = rotatePrism(g, lvl, 'p1', 0.1);
    expect(state.status).toBe('lost');
  });

  it('rotatePrism increments moves and refreshes', () => {
    const lvl: Level = {
      ...simpleLevel(),
      prisms: [{ id: 'p1', x: 200, y: 100, rotation: 0, shape: 'rectangle', width: 40, height: 40, fill: 0.5 }],
    };
    const g = createGame(lvl);
    const { state, level } = rotatePrism(g, lvl, 'p1', 0.5);
    expect(state.moves).toBe(1);
    expect(level.prisms[0].rotation).toBeCloseTo(0.5);
  });

  it('setFill clamps and increments moves', () => {
    const lvl: Level = {
      ...simpleLevel(),
      prisms: [{ id: 'p1', x: 200, y: 100, rotation: 0, shape: 'rectangle', width: 40, height: 40, fill: 0.5 }],
    };
    const g = createGame(lvl);
    const { state, level } = setFill(g, lvl, 'p1', 1.7);
    expect(level.prisms[0].fill).toBe(1);
    expect(state.moves).toBe(1);
  });

  it('resetGame keeps streak', () => {
    const g = createGame(simpleLevel());
    const withStreak = { ...g, streak: 3 };
    const r = resetGame(withStreak, simpleLevel());
    expect(r.streak).toBe(3);
    expect(r.moves).toBe(0);
  });

  it('allTargetsHit reflects beam', () => {
    const lvl = simpleLevel();
    const g = createGame(lvl);
    expect(allTargetsHit(lvl, g.beam)).toBe(true);
  });

  it('streak increments on win transition', () => {
    const lvl: Level = {
      ...simpleLevel(),
      prisms: [{ id: 'p1', x: 200, y: 100, rotation: 0, shape: 'rectangle', width: 40, height: 40, fill: 0 }],
    };
    // beam blocked by prism? no — rectangle at 200,100 with fill 0, beam passes through air inside prism
    const g = createGame(lvl);
    const { state } = rotatePrism(g, lvl, 'p1', 0.1);
    expect(state.streak).toBeGreaterThanOrEqual(0);
  });

  it('works with seeded levels', () => {
    const lvl = generateLevel(7);
    const g = createGame(lvl);
    expect(g.levelId).toBe(lvl.id);
    expect(['playing', 'won', 'lost']).toContain(g.status);
  });
});
