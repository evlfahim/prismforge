/**
 * Water fill-level model and optical effects.
 * Pure — no DOM, no runtime dependencies.
 */
import type { Prism, Vec2 } from './types';

export const N_WATER = 1.33;
export const N_AIR = 1.0;

/** Clamp a fill level to the valid 0..1 range. */
export function clampFill(fill: number): number {
  if (Number.isNaN(fill)) return 0;
  return Math.min(1, Math.max(0, fill));
}

/** Local-space y of the water surface (down is +y). */
export function surfaceLocalY(p: Prism): number {
  const hh = p.height / 2;
  return hh - clampFill(p.fill) * p.height;
}

/** Local-space water region polygon (empty if fill <= 0). */
export function waterRegionLocal(p: Prism): Vec2[] {
  const fill = clampFill(p.fill);
  if (fill <= 0) return [];
  const hh = p.height / 2;
  const c = hh - fill * p.height;
  const poly = prismLocalVertices(p);
  if (fill >= 1) return poly;
  const EPS = 1e-6;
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

function prismLocalVertices(p: Prism): Vec2[] {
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

/** World-space water region polygon (empty if fill <= 0). */
export function waterRegion(p: Prism): Vec2[] {
  return waterRegionLocal(p).map((v) => toWorld(p, v));
}

/** World-space water surface segment (null if fill <= 0 or >= 1). */
export function waterSurface(p: Prism): { a: Vec2; b: Vec2 } | null {
  const fill = clampFill(p.fill);
  if (fill <= 0 || fill >= 1) return null;
  const c = surfaceLocalY(p);
  const poly = prismLocalVertices(p);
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

/** Fraction of the prism's height that is water (0..1). */
export function fillFraction(p: Prism): number {
  return clampFill(p.fill);
}

/** Effective optical path length through the water region (local units). */
export function opticalPathLength(p: Prism): number {
  return clampFill(p.fill) * p.height;
}

/** Absorption coefficient (per unit length) for water at a given fill. */
export function absorptionCoefficient(p: Prism): number {
  const fill = clampFill(p.fill);
  if (fill <= 0) return 0;
  // More water => more absorption; capped to keep beams visible.
  // Coefficient is per world unit (world units ~100px).
  return 0.0002 + 0.0005 * fill;
}

/** Fresnel-ish tint: lerp beam color toward water blue as fill rises. */
export function fresnelTint(p: Prism, baseColor = '#ffffff'): string {
  const fill = clampFill(p.fill);
  if (fill <= 0) return baseColor;
  const base = hexToRgb(baseColor);
  const water = { r: 70, g: 160, b: 230 };
  const t = 0.15 + 0.55 * fill;
  const r = Math.round(base.r + (water.r - base.r) * t);
  const g = Math.round(base.g + (water.g - base.g) * t);
  const b = Math.round(base.b + (water.b - base.b) * t);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Tint for the water region itself (deeper blue with more fill). */
export function waterColor(p: Prism): string {
  const fill = clampFill(p.fill);
  if (fill <= 0) return 'rgba(0,0,0,0)';
  const alpha = 0.25 + 0.45 * fill;
  return `rgba(40, 130, 220, ${alpha.toFixed(3)})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return { r: 255, g: 255, b: 255 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
