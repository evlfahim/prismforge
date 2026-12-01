/**
 * Canvas 2D renderer for PrismForge.
 * Draws sources, obstacles, prisms (with water fill), targets, and the beam.
 * Pure drawing — no game logic.
 */
import type { Level, GameState, Prism, Vec2 } from '../core/types';
import { prismPolygon, waterRegion, waterSurface } from '../core/optics';
import { waterColor, opticalPathLength } from '../core/water';

export interface RenderOptions {
  /** Scale factor from world units to canvas pixels. Default 1. */
  scale?: number;
  /** Offset in canvas pixels. Default 0,0. */
  offsetX?: number;
  offsetY?: number;
  /** Draw debug markers (beam vertices, water surface line). */
  debug?: boolean;
}

function pathPolygon(ctx: CanvasRenderingContext2D, poly: Vec2[]): void {
  ctx.beginPath();
  poly.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
  ctx.closePath();
}

function drawPrism(ctx: CanvasRenderingContext2D, p: Prism): void {
  const poly = prismPolygon(p);
  // glass body
  pathPolygon(ctx, poly);
  ctx.fillStyle = 'rgba(200, 220, 255, 0.12)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(220, 235, 255, 0.85)';
  ctx.stroke();

  // water fill (alpha scaled by optical path length)
  const water = waterRegion(p);
  if (water.length >= 3) {
    pathPolygon(ctx, water);
    ctx.fillStyle = waterColor(p);
    ctx.fill();
    const pathLen = opticalPathLength(p);
    if (pathLen > 0) {
      ctx.fillStyle = `rgba(120, 200, 255, ${(0.12 * Math.min(1, pathLen / p.height)).toFixed(3)})`;
      ctx.fill();
    }
  }

  // water surface line
  const ws = waterSurface(p);
  if (ws) {
    ctx.beginPath();
    ctx.moveTo(ws.a.x, ws.a.y);
    ctx.lineTo(ws.b.x, ws.b.y);
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Level['obstacles'][number]): void {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.rotation);
  ctx.fillStyle = 'rgba(90, 70, 60, 0.9)';
  ctx.strokeStyle = 'rgba(160, 130, 110, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(-o.width / 2, -o.height / 2, o.width, o.height);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTarget(ctx: CanvasRenderingContext2D, t: Level['targets'][number], hit: boolean): void {
  const pulse = hit ? 1 : 0;
  ctx.save();
  ctx.translate(t.x, t.y);
  // glow
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, t.radius * (hit ? 2.4 : 1.8));
  grad.addColorStop(0, hit ? 'rgba(120, 255, 170, 0.55)' : 'rgba(255, 220, 120, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, t.radius * (hit ? 2.4 : 1.8), 0, Math.PI * 2);
  ctx.fill();
  // ring
  ctx.beginPath();
  ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
  ctx.fillStyle = hit ? 'rgba(60, 200, 120, 0.9)' : 'rgba(255, 200, 90, 0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = hit ? '#baffd6' : '#ffe9b0';
  ctx.stroke();
  if (pulse) {
    ctx.beginPath();
    ctx.arc(0, 0, t.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#eafff0';
    ctx.fill();
  }
  ctx.restore();
}

function drawSource(ctx: CanvasRenderingContext2D, s: Level['sources'][number]): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = s.color;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBeam(ctx: CanvasRenderingContext2D, level: Level, state: GameState | null): void {
  const beam = state?.beam ?? null;
  if (!beam) return;
  const hitSet = new Set(beam.hitTargetIds);
  for (const seg of beam.segments) {
    const tint = seg.color;
    // outer glow
    ctx.beginPath();
    ctx.moveTo(seg.from.x, seg.from.y);
    ctx.lineTo(seg.to.x, seg.to.y);
    ctx.strokeStyle = tint;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    // core
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // hit markers on targets
  for (const t of level.targets) {
    if (hitSet.has(t.id)) {
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120, 255, 170, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/** Render the full scene. */
export function render(
  ctx: CanvasRenderingContext2D,
  level: Level,
  state: GameState | null,
  options: RenderOptions = {},
): void {
  const scale = options.scale ?? 1;
  const ox = options.offsetX ?? 0;
  const oy = options.offsetY ?? 0;

  ctx.save();
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // background
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, level.width, level.height);

  // grid (subtle)
  ctx.strokeStyle = 'rgba(120, 150, 220, 0.08)';
  ctx.lineWidth = 1;
  const grid = 40;
  for (let x = grid; x < level.width; x += grid) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, level.height); ctx.stroke();
  }
  for (let y = grid; y < level.height; y += grid) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(level.width, y); ctx.stroke();
  }

  // frame
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, level.width, level.height);

  for (const o of level.obstacles) drawObstacle(ctx, o);
  for (const p of level.prisms) drawPrism(ctx, p);
  for (const t of level.targets) drawTarget(ctx, t, state ? state.beam.hitTargetIds.includes(t.id) : t.hit);
  for (const s of level.sources) drawSource(ctx, s);
  drawBeam(ctx, level, state);

  if (options.debug && state) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px monospace';
    ctx.fillText(`energy ${state.beam.energy.toFixed(2)}  len ${state.beam.length.toFixed(1)}  reason ${state.beam.stoppedReason}`, 8, level.height - 8);
    for (const seg of state.beam.segments) {
      ctx.beginPath();
      ctx.arc(seg.to.x, seg.to.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe27a';
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Convenience: render into a canvas element. */
export function renderToCanvas(
  canvas: HTMLCanvasElement,
  level: Level,
  state: GameState | null,
  options: RenderOptions = {},
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  render(ctx, level, state, options);
}

