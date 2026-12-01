/**
 * Level editor JSON loader.
 * Pure — no DOM. Validates and normalizes a Level from unknown JSON.
 */
import type { Level, Prism, Source, Target, Obstacle, PrismShape } from './types';

export class LevelParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LevelParseError';
  }
}

const SHAPES: readonly PrismShape[] = ['triangle', 'rectangle', 'trapezoid'];

function fail(msg: string): never {
  throw new LevelParseError(msg);
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function num(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) fail(`${path} must be a finite number`);
  return v;
}

function str(v: unknown, path: string): string {
  if (typeof v !== 'string' || v.length === 0) fail(`${path} must be a non-empty string`);
  return v;
}

function arr(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) fail(`${path} must be an array`);
  return v;
}

function parsePrism(v: unknown, i: number): Prism {
  const path = `prisms[${i}]`;
  if (!isObj(v)) fail(`${path} must be an object`);
  const shape = str(v.shape, `${path}.shape`) as PrismShape;
  if (!SHAPES.includes(shape)) fail(`${path}.shape must be one of ${SHAPES.join(', ')}`);
  const fill = num(v.fill ?? 0.5, `${path}.fill`);
  if (fill < 0 || fill > 1) fail(`${path}.fill must be in [0,1]`);
  const prism: Prism = {
    id: typeof v.id === 'string' && v.id ? v.id : `prism-${i}`,
    x: num(v.x, `${path}.x`),
    y: num(v.y, `${path}.y`),
    rotation: typeof v.rotation === 'number' && Number.isFinite(v.rotation) ? v.rotation : 0,
    shape,
    width: num(v.width, `${path}.width`),
    height: num(v.height, `${path}.height`),
    fill,
  };
  if (prism.width <= 0 || prism.height <= 0) fail(`${path}.width/height must be > 0`);
  if (shape === 'trapezoid') {
    if (v.topWidth !== undefined) {
      prism.topWidth = num(v.topWidth, `${path}.topWidth`);
      if (prism.topWidth <= 0) fail(`${path}.topWidth must be > 0`);
    }
  }
  return prism;
}

function parseSource(v: unknown, i: number): Source {
  const path = `sources[${i}]`;
  if (!isObj(v)) fail(`${path} must be an object`);
  return {
    id: str(v.id, `${path}.id`),
    x: num(v.x, `${path}.x`),
    y: num(v.y, `${path}.y`),
    angle: typeof v.angle === 'number' && Number.isFinite(v.angle) ? v.angle : 0,
    color: typeof v.color === 'string' && v.color ? v.color : '#ffffff',
  };
}

function parseTarget(v: unknown, i: number): Target {
  const path = `targets[${i}]`;
  if (!isObj(v)) fail(`${path} must be an object`);
  const radius = num(v.radius ?? 16, `${path}.radius`);
  if (radius <= 0) fail(`${path}.radius must be > 0`);
  return {
    id: str(v.id, `${path}.id`),
    x: num(v.x, `${path}.x`),
    y: num(v.y, `${path}.y`),
    radius,
    hit: false,
  };
}

function parseObstacle(v: unknown, i: number): Obstacle {
  const path = `obstacles[${i}]`;
  if (!isObj(v)) fail(`${path} must be an object`);
  return {
    id: str(v.id, `${path}.id`),
    x: num(v.x, `${path}.x`),
    y: num(v.y, `${path}.y`),
    width: num(v.width, `${path}.width`),
    height: num(v.height, `${path}.height`),
    rotation: typeof v.rotation === 'number' && Number.isFinite(v.rotation) ? v.rotation : 0,
  };
}

/** Parse and validate a Level from unknown JSON. Throws LevelParseError on invalid input. */
export function parseLevel(raw: unknown): Level {
  if (!isObj(raw)) fail('level must be an object');
  const width = num(raw.width, 'width');
  const height = num(raw.height, 'height');
  if (width <= 0 || height <= 0) fail('width/height must be > 0');
  const sources = arr(raw.sources, 'sources').map(parseSource);
  const targets = arr(raw.targets, 'targets').map(parseTarget);
  const prisms = Array.isArray(raw.prisms) ? raw.prisms.map(parsePrism) : [];
  const obstacles = Array.isArray(raw.obstacles) ? raw.obstacles.map(parseObstacle) : [];
  if (sources.length === 0) fail('level must have at least one source');
  if (targets.length === 0) fail('level must have at least one target');
  const ids = new Set<string>();
  for (const e of [...sources, ...targets, ...prisms, ...obstacles]) {
    if (ids.has(e.id)) fail(`duplicate id "${e.id}"`);
    ids.add(e.id);
  }
  const id = typeof raw.id === 'string' && raw.id ? raw.id : 'level';
  return {
    id,
    name: typeof raw.name === 'string' && raw.name ? raw.name : id,
    seed: typeof raw.seed === 'number' && Number.isFinite(raw.seed) ? raw.seed : 0,
    width,
    height,
    sources,
    targets,
    prisms,
    obstacles,
  };
}

/** Parse a Level from a JSON string. Throws LevelParseError on invalid input. */
export function parseLevelJson(json: string): Level {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    fail(`invalid JSON: ${(e as Error).message}`);
  }
  return parseLevel(raw);
}

/** Parse a Level from a fetched Response/Request-like (browser) or a string. */
export async function loadLevelFromUrl(url: string): Promise<Level> {
  const res = await fetch(url);
  if (!res.ok) fail(`failed to load ${url}: HTTP ${res.status}`);
  return parseLevelJson(await res.text());
}
