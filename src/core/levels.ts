/**
 * Deterministic seeded level generator.
 * Pure — no DOM, no globals. Same seed => same level.
 */
import type { Level, Prism, Source, Target, Obstacle, PrismShape } from './types';

/** mulberry32 — tiny deterministic PRNG. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GenerateOptions {
  width?: number;
  height?: number;
  prismCount?: number;
  targetCount?: number;
  obstacleCount?: number;
}

const SHAPES: PrismShape[] = ['triangle', 'rectangle', 'trapezoid'];

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Generate a deterministic level from a seed. */
export function generateLevel(seed: number, opts: GenerateOptions = {}): Level {
  const width = opts.width ?? 960;
  const height = opts.height ?? 600;
  const prismCount = opts.prismCount ?? 3;
  const targetCount = opts.targetCount ?? 1;
  const obstacleCount = opts.obstacleCount ?? 1;
  const rng = createRng(seed);

  const margin = 60;

  const source: Source = {
    id: 'src-0',
    x: margin,
    y: margin + rng() * (height - 2 * margin),
    angle: (rng() - 0.5) * 0.6, // slight downward/upward tilt
    color: '#ffffff',
  };

  const targets: Target[] = [];
  for (let i = 0; i < targetCount; i++) {
    targets.push({
      id: `tgt-${i}`,
      x: width - margin - rng() * 80,
      y: margin + (targetCount === 1 ? rng() * (height - 2 * margin) : ((i + 0.5) / targetCount) * (height - 2 * margin) + margin),
      radius: 16 + rng() * 8,
      hit: false,
    });
  }

  const prisms: Prism[] = [];
  for (let i = 0; i < prismCount; i++) {
    const shape = pick(rng, SHAPES);
    const pw = 60 + rng() * 70;
    const ph = 60 + rng() * 70;
    prisms.push({
      id: `prism-${i}`,
      x: margin + 120 + rng() * (width - 2 * margin - 240),
      y: margin + rng() * (height - 2 * margin),
      rotation: (rng() - 0.5) * Math.PI,
      shape,
      width: pw,
      height: ph,
      fill: 0.3 + rng() * 0.6,
      topWidth: shape === 'trapezoid' ? pw * (0.3 + rng() * 0.4) : undefined,
    });
  }

  const obstacles: Obstacle[] = [];
  for (let i = 0; i < obstacleCount; i++) {
    obstacles.push({
      id: `obs-${i}`,
      x: margin + 100 + rng() * (width - 2 * margin - 100),
      y: margin + rng() * (height - 2 * margin),
      width: 20 + rng() * 30,
      height: 40 + rng() * 80,
      rotation: (rng() - 0.5) * 0.8,
    });
  }

  return {
    id: `level-${seed}`,
    name: `Seeded Level ${seed}`,
    seed,
    width,
    height,
    sources: [source],
    targets,
    prisms,
    obstacles,
  };
}

/** A small set of deterministic built-in levels. */
export function builtInLevels(): Level[] {
  return [1, 2, 3, 42, 1337].map((s) => generateLevel(s));
}

/** Built-in JSON levels (editor-authored). */
import prismTrio from '../levels/prism-trio.json';
import waterGate from '../levels/water-gate.json';
import doublePrism from '../levels/double-prism.json';
import { parseLevel } from './loader';

export function builtInJsonLevels(): Level[] {
  return [prismTrio, waterGate, doublePrism].map((raw) => parseLevel(raw));
}

/** All built-in levels: JSON editor levels first, then seeded. */
export function allBuiltInLevels(): Level[] {
  return [...builtInJsonLevels(), ...builtInLevels()];
}
