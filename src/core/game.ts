/**
 * Game state: target hit detection, win/lose, score/streak/moves.
 * Pure — no DOM.
 */
import type { GameState, Level, Prism, BeamState } from './types';
import { traceBeam } from './optics';

export const SCORE_PER_TARGET = 100;
export const STREAK_BONUS = 25;

function statusFor(level: Level, beam: BeamState): GameState['status'] {
  const allHit = level.targets.length > 0 && level.targets.every((t) => beam.hitTargetIds.includes(t.id));
  if (allHit) return 'won';
  if (beam.stoppedReason === 'target' || beam.stoppedReason === 'obstacle' || beam.stoppedReason === 'edge' || beam.stoppedReason === 'absorbed' || beam.stoppedReason === 'maxSteps') {
    return 'lost';
  }
  return 'playing';
}

function computeScore(level: Level, beam: BeamState, streak: number): number {
  const hits = beam.hitTargetIds.length;
  const base = hits * SCORE_PER_TARGET;
  const bonus = statusFor(level, beam) === 'won' ? streak * STREAK_BONUS : 0;
  return base + bonus;
}

/** Create a fresh game state for a level. Beam is traced immediately but the
 * level starts in 'playing' status until the player takes an action. */
export function createGame(level: Level): GameState {
  const beam = traceBeam(level);
  return {
    levelId: level.id,
    beam,
    moves: 0,
    streak: 0,
    score: computeScore(level, beam, 0),
    status: 'playing',
  };
}

/** Re-trace the beam and update status/score, preserving moves/streak. */
export function refreshGame(state: GameState, level: Level): GameState {
  const beam = traceBeam(level);
  const prevStatus = state.status;
  const status = statusFor(level, beam);
  let streak = state.streak;
  if (status === 'won' && prevStatus !== 'won') streak += 1;
  if (status === 'lost' && prevStatus === 'won') streak = 0;
  const score = computeScore(level, beam, streak);
  return { ...state, beam, status, streak, score };
}

function updatePrism(level: Level, prismId: string, fn: (p: Prism) => Prism): Level {
  return {
    ...level,
    prisms: level.prisms.map((p) => (p.id === prismId ? fn(p) : p)),
  };
}

/** Rotate a prism by delta radians and refresh. Returns new state + new level. */
export function rotatePrism(state: GameState, level: Level, prismId: string, delta: number): { state: GameState; level: Level } {
  const prism = level.prisms.find((p) => p.id === prismId);
  if (!prism) return { state, level };
  const newLevel = updatePrism(level, prismId, (p) => ({ ...p, rotation: p.rotation + delta }));
  const next = refreshGame({ ...state, moves: state.moves + 1 }, newLevel);
  return { state: next, level: newLevel };
}

/** Set a prism's fill level (clamped 0..1) and refresh. */
export function setFill(state: GameState, level: Level, prismId: string, fill: number): { state: GameState; level: Level } {
  const prism = level.prisms.find((p) => p.id === prismId);
  if (!prism) return { state, level };
  const clamped = Math.max(0, Math.min(1, fill));
  const newLevel = updatePrism(level, prismId, (p) => ({ ...p, fill: clamped }));
  const next = refreshGame({ ...state, moves: state.moves + 1 }, newLevel);
  return { state: next, level: newLevel };
}

/** Reset to a fresh game for the level (keeps streak). Reset is a player
 * action, so the beam is resolved immediately. */
export function resetGame(state: GameState, level: Level): GameState {
  const fresh = createGame(level);
  return { ...fresh, streak: state.streak, status: statusFor(level, fresh.beam) };
}

/** Check whether every target is hit. */
export function allTargetsHit(level: Level, beam: BeamState): boolean {
  return level.targets.length > 0 && level.targets.every((t) => beam.hitTargetIds.includes(t.id));
}
