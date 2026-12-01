/**
 * Pure optics engine: ray stepping, refraction, absorption, target detection.
 * No DOM — safe to import anywhere.
 */
import type { Level, Prism, Source, Target, Vec2, BeamState, BeamSegment } from './types';

export const N_AIR = 1.0;
export const N_WATER = 1.33;
const MAX_STEPS = 64;
const EPS = 1e-6;
const ENERGY_PER_SEGMENT = 0.02;
const MIN_ENERGY = 0.05;

/* ---------- geometry helpers ---------- */

function localVertices(p: Prism): Vec2[] {
  const hw = p.width / 2;
  const hh = p.height / 2;
  switch (p.shape) {
    case 'rectangle':
      return [
        { x: -hw, y: -hh },
        { x: hw, y: -hh },
        { x: hw, y: hh },
        { x: -hw, y: hh },
      ];
    case 'triangle':
      return [
        { x: -hw, y: hh },
        { x: hw, y: hh },
        { x: 0, y: -hh },
      ];
    case 'trapezoid': {
      const tw = (p.topWidth ?? p.width * 0.5) / 2;
      return [
        { x: -hw, y: hh },
        { x: hw, y: hh },
        { x: tw, y: -hh },
        { x: -tw, y: -hh },
      ];
    }
  }
}

function toWorld(p: Prism, local: Vec2): Vec2 {
  const c = Math.cos(p.rotation);
  const s = Math.sin(p.rotation);
  return { x: p.x + local.x * c - local.y * s, y: p.y + local.x * s + local.y * c };
}

function toLocal(p: Prism, world: Vec2): Vec2 {
  const dx = world.x - p.x;
  const dy = world.y - p.y;
  const c = Math.cos(-p.rotation);
  const s = Math.sin(-p.rotation);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

/** World-space polygon vertices of a prism. */
export function prismPolygon(p: Prism): Vec2[] {
  return localVertices(p).map((v) => toWorld(p, v));
}

/** Local-space water region (polygon clipped by fill line). */
function waterRegionLocal(p: Prism): Vec2[] {
  if (p.fill <= 0) return [];
  const hh = p.height / 2;
  const c = hh - p.fill * p.height; // local y of water surface (down is +y)
  const poly = localVertices(p);
  if (p.fill >= 1) return poly;
  // Sutherland–Hodgman clip against y >= c
  const out: Vec2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const aIn = a.y >= c - EPS;
    const bIn = b.y >= c - EPS;
    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const t = (c - a.y) / (b.y - a.y);
      out.push({ x: a.x + (b.x - a.x) * t, y: c });
    }
  }
  return out;
}

/** World-space water region polygon (empty if fill <= 0). */
export function waterRegion(p: Prism): Vec2[] {
  return waterRegionLocal(p).map((v) => toWorld(p, v));
}

/** World-space water surface segment (empty if fill <= 0 or >= 1). */
export function waterSurface(p: Prism): { a: Vec2; b: Vec2 } | null {
  if (p.fill <= 0 || p.fill >= 1) return null;
  const hh = p.height / 2;
  const c = hh - p.fill * p.height;
  const poly = localVertices(p);
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((a.y - c) * (b.y - c) < 0) {
      const t = (c - a.y) / (b.y - a.y);
      xs.push(a.x + (b.x - a.x) * t);
    }
  }
  if (xs.length < 2) return null;
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  return { a: toWorld(p, { x: minX, y: c }), b: toWorld(p, { x: maxX, y: c }) };
}

function pointInPolygon(pt: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function mediumAt(level: Level, pt: Vec2): 'air' | 'water' {
  for (const p of level.prisms) {
    if (pointInPolygon(pt, prismPolygon(p))) {
      const local = toLocal(p, pt);
      const hh = p.height / 2;
      const c = hh - p.fill * p.height;
      if (p.fill > 0 && local.y >= c - EPS) return 'water';
      return 'air';
    }
  }
  return 'air';
}

/* ---------- intersections ---------- */

function raySegment(p: Vec2, d: Vec2, a: Vec2, b: Vec2): number | null {
  const ex = b.x - a.x;
  const ey = b.y - a.y;
  const denom = d.x * ey - d.y * ex;
  if (Math.abs(denom) < 1e-12) return null;
  const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / denom;
  const u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / denom;
  if (t > EPS && u >= -1e-6 && u <= 1 + 1e-6) return t;
  return null;
}

function rayPolygon(p: Vec2, d: Vec2, poly: Vec2[]): number | null {
  let best: number | null = null;
  for (let i = 0; i < poly.length; i++) {
    const t = raySegment(p, d, poly[i], poly[(i + 1) % poly.length]);
    if (t !== null && (best === null || t < best)) best = t;
  }
  return best;
}

function rayRect(p: Vec2, d: Vec2, cx: number, cy: number, w: number, h: number, rot: number): number | null {
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  const lp = { x: (p.x - cx) * c - (p.y - cy) * s, y: (p.x - cx) * s + (p.y - cy) * c };
  const ld = { x: d.x * c - d.y * s, y: d.x * s + d.y * c };
  const hw = w / 2;
  const hh = h / 2;
  let tMin = -Infinity;
  let tMax = Infinity;
  for (const [axis, half] of [['x', hw], ['y', hh]] as const) {
    const o = axis === 'x' ? lp.x : lp.y;
    const dd = axis === 'x' ? ld.x : ld.y;
    if (Math.abs(dd) < 1e-12) {
      if (Math.abs(o) > half) return null;
    } else {
      let t1 = (-half - o) / dd;
      let t2 = (half - o) / dd;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  if (tMax < EPS) return null;
  return tMin > EPS ? tMin : tMax;
}

function rayCircle(p: Vec2, d: Vec2, c: Vec2, r: number): number | null {
  const ox = p.x - c.x;
  const oy = p.y - c.y;
  const b = 2 * (ox * d.x + oy * d.y);
  const cc = ox * ox + oy * oy - r * r;
  const disc = b * b - 4 * cc;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / 2;
  const t2 = (-b + sq) / 2;
  if (t1 > EPS) return t1;
  if (t2 > EPS) return t2;
  return null;
}

/* ---------- refraction ---------- */

function refract(dir: Vec2, normal: Vec2, n1: number, n2: number): Vec2 {
  const cosI = -(dir.x * normal.x + dir.y * normal.y);
  const sinT1 = Math.sqrt(Math.max(0, 1 - cosI * cosI));
  const sinT2 = (n1 / n2) * sinT1;
  if (sinT2 > 1) {
    // total internal reflection
    const d = dir.x * normal.x + dir.y * normal.y;
    return { x: dir.x - 2 * d * normal.x, y: dir.y - 2 * d * normal.y };
  }
  const cosT = Math.sqrt(Math.max(0, 1 - sinT2 * sinT2));
  const k = n1 / n2;
  return {
    x: k * dir.x + (k * cosI - cosT) * normal.x,
    y: k * dir.y + (k * cosI - cosT) * normal.y,
  };
}

function edgeNormal(a: Vec2, b: Vec2, dir: Vec2): Vec2 {
  const ex = b.x - a.x;
  const ey = b.y - a.y;
  const len = Math.hypot(ex, ey) || 1;
  let nx = -ey / len;
  let ny = ex / len;
  if (nx * dir.x + ny * dir.y > 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: nx, y: ny };
}

/* ---------- main trace ---------- */

export function traceBeam(level: Level, source?: Source): BeamState {
  const src = source ?? level.sources[0];
  if (!src) {
    return { segments: [], length: 0, energy: 0, hitTargetIds: [], stoppedReason: 'edge' };
  }
  let pos = { x: src.x, y: src.y };
  let dir = { x: Math.cos(src.angle), y: Math.sin(src.angle) };
  let medium = mediumAt(level, pos);
  const segments: BeamSegment[] = [];
  const hitTargetIds: string[] = [];
  let energy = 1;
  let stoppedReason: BeamState['stoppedReason'] = 'maxSteps';

  for (let step = 0; step < MAX_STEPS; step++) {
    // gather candidates
    let bestT = Infinity;
    let bestKind: 'prism' | 'water' | 'obstacle' | 'target' | 'edge' | null = null;
    let bestPrism: Prism | null = null;
    let bestTarget: Target | null = null;

    for (const p of level.prisms) {
      const poly = prismPolygon(p);
      const t = rayPolygon(pos, dir, poly);
      if (t !== null && t < bestT) {
        bestT = t;
        bestKind = 'prism';
        bestPrism = p;
      }
      const ws = waterSurface(p);
      if (ws) {
        const t = raySegment(pos, dir, ws.a, ws.b);
        if (t !== null && t < bestT) {
          bestT = t;
          bestKind = 'water';
          bestPrism = p;
          }
      }
    }
    for (const o of level.obstacles) {
      const t = rayRect(pos, dir, o.x, o.y, o.width, o.height, o.rotation);
      if (t !== null && t < bestT) {
        bestT = t;
        bestKind = 'obstacle';
        bestPrism = null;
        bestTarget = null;
      }
    }
    for (const t of level.targets) {
      const tt = rayCircle(pos, dir, { x: t.x, y: t.y }, t.radius);
      if (tt !== null && tt < bestT) {
        bestT = tt;
        bestKind = 'target';
        bestTarget = t;
        bestPrism = null;
      }
    }
    const edgeT = rayRect(pos, dir, level.width / 2, level.height / 2, level.width, level.height, 0);
    if (edgeT !== null && edgeT < bestT) {
      bestT = edgeT;
      bestKind = 'edge';
      bestPrism = null;
      bestTarget = null;
    }

    if (bestKind === null || !isFinite(bestT)) {
      stoppedReason = 'edge';
      break;
    }

    const end = { x: pos.x + dir.x * bestT, y: pos.y + dir.y * bestT };
    segments.push({ from: { ...pos }, to: { ...end }, medium, color: src.color });
    energy -= ENERGY_PER_SEGMENT;

    if (bestKind === 'target' && bestTarget) {
      hitTargetIds.push(bestTarget.id);
      stoppedReason = 'target';
      break;
    }
    if (bestKind === 'obstacle') {
      stoppedReason = 'obstacle';
      break;
    }
    if (bestKind === 'edge') {
      stoppedReason = 'edge';
      break;
    }

    // prism or water crossing — compute normal and refract if medium changes
    let normal: Vec2 | null = null;
    if (bestKind === 'water' && bestPrism) {
      const ws = waterSurface(bestPrism)!;
      normal = edgeNormal(ws.a, ws.b, dir);
    } else if (bestKind === 'prism' && bestPrism) {
      const poly = prismPolygon(bestPrism);
      // find the edge hit
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const t = raySegment(pos, dir, a, b);
        if (t !== null && Math.abs(t - bestT) < 1e-4) {
          normal = edgeNormal(a, b, dir);
          break;
        }
      }
    }

    const newMedium = mediumAt(level, { x: end.x + dir.x * 1e-3, y: end.y + dir.y * 1e-3 });
    if (newMedium !== medium && normal) {
      const n1 = medium === 'water' ? N_WATER : N_AIR;
      const n2 = newMedium === 'water' ? N_WATER : N_AIR;
      dir = refract(dir, normal, n1, n2);
      const len = Math.hypot(dir.x, dir.y) || 1;
      dir = { x: dir.x / len, y: dir.y / len };
      medium = newMedium;
    } else {
      medium = newMedium;
    }

    pos = { x: end.x + dir.x * EPS, y: end.y + dir.y * EPS };

    if (energy < MIN_ENERGY) {
      stoppedReason = 'absorbed';
      break;
    }
  }

  const length = segments.reduce((acc, s) => acc + Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y), 0);
  return { segments, length, energy: Math.max(0, energy), hitTargetIds, stoppedReason };
}
