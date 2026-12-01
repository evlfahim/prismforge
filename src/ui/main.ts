/**
 * PrismForge UI entry: wires keyboard/pointer controls to the pure core.
 */
import {
  createGame, rotatePrism, setFill, resetGame, allBuiltInLevels,
  prismPolygon, buildDebugInfo,
} from '../core';
import type { Level, GameState, Prism, Vec2 } from '../core';
import { renderToCanvas } from './renderer';

const canvas = document.querySelector<HTMLCanvasElement>('#canvas')!;
const hudLevel = document.querySelector<HTMLElement>('#hud-level')!;
const hudScore = document.querySelector<HTMLElement>('#hud-score')!;
const hudStreak = document.querySelector<HTMLElement>('#hud-streak')!;
const hudMoves = document.querySelector<HTMLElement>('#hud-moves')!;
const hudFill = document.querySelector<HTMLElement>('#hud-fill')!;
const hudStatus = document.querySelector<HTMLElement>('#hud-status')!;
const debugPanel = document.querySelector<HTMLElement>('#debug-panel')!;
const overlay = document.querySelector<HTMLElement>('#overlay')!;
const overlayTitle = document.querySelector<HTMLElement>('#overlay-title')!;
const overlayScore = document.querySelector<HTMLElement>('#overlay-score')!;
const overlayStreak = document.querySelector<HTMLElement>('#overlay-streak')!;
const overlayMoves = document.querySelector<HTMLElement>('#overlay-moves')!;
const overlayReset = document.querySelector<HTMLButtonElement>('#overlay-reset')!;
const overlayNext = document.querySelector<HTMLButtonElement>('#overlay-next')!;

const levels = allBuiltInLevels();
let levelIndex = 0;
let level: Level = levels[levelIndex];
let state: GameState = createGame(level);
let selectedId: string | null = level.prisms[0]?.id ?? null;
let debug = false;

function selectedPrism(): Prism | null {
  return level.prisms.find((p) => p.id === selectedId) ?? null;
}

function updateHud(): void {
  hudLevel.textContent = `${levelIndex + 1}/${levels.length}`;
  hudScore.textContent = String(state.score);
  hudStreak.textContent = String(state.streak);
  hudMoves.textContent = String(state.moves);
  const sp = selectedPrism();
  hudFill.textContent = sp ? `${Math.round(sp.fill * 100)}%` : '-';
  hudStatus.textContent = state.status;
  hudStatus.className = `status ${state.status}`;
}

function updateOverlay(): void {
  if (state.status === 'playing') { overlay.classList.add('hidden'); return; }
  overlay.classList.remove('hidden');
  overlay.classList.toggle('won', state.status === 'won');
  overlay.classList.toggle('lost', state.status === 'lost');
  overlayTitle.textContent = state.status === 'won' ? 'LEVEL CLEAR' : 'BEAM LOST';
  overlayScore.textContent = String(state.score);
  overlayStreak.textContent = String(state.streak);
  overlayMoves.textContent = String(state.moves);
}

function updateDebugPanel(): void {
  if (!debug) { debugPanel.classList.add('hidden'); debugPanel.innerHTML = ''; return; }
  debugPanel.classList.remove('hidden');
  const info = buildDebugInfo(level, state);
  const segs = info.segments.slice(0, 12).map((s) =>
    `<div class="seg ${s.medium}">#${s.index} ${s.medium} len ${s.length.toFixed(1)}</div>`
  ).join('');
  const more = info.segments.length > 12 ? `<div class="seg">… +${info.segments.length - 12} more</div>` : '';
  const prisms = info.prisms.map((p) =>
    `<div class="row"><span>${p.id} (${p.shape})</span><b>${Math.round(p.fill * 100)}% · ${p.rotationDeg.toFixed(1)}°</b></div>`
  ).join('');
  const targets = info.targets.map((t) =>
    `<div class="tgt ${t.hit ? 'hit' : 'miss'}">${t.hit ? '✓' : '✗'} ${t.id}</div>`
  ).join('');
  debugPanel.innerHTML = `
    <h3>Debug</h3>
    <div class="row"><span>beam length</span><b>${info.beamLength.toFixed(1)}</b></div>
    <div class="row"><span>energy</span><b>${info.energy.toFixed(3)}</b></div>
    <div class="row"><span>stopped</span><b>${info.stoppedReason}</b></div>
    <div class="row"><span>segments</span><b>${info.segmentCount}</b></div>
    <h3>Beam path</h3>${segs}${more}
    <h3>Prisms</h3>${prisms}
    <h3>Targets (${info.targets.filter(t=>t.hit).length}/${info.targets.length})</h3>${targets}
  `;
}

function draw(): void {
  renderToCanvas(canvas, level, state, { debug });
  updateHud();
  updateOverlay();
  updateDebugPanel();
}

function apply(result: { state: GameState; level: Level }): void {
  state = result.state;
  level = result.level;
  draw();
}

function rotateSelected(delta: number): void {
  if (!selectedId) return;
  apply(rotatePrism(state, level, selectedId, delta));
}

function fillSelected(delta: number): void {
  const sp = selectedPrism();
  if (!sp) return;
  apply(setFill(state, level, sp.id, sp.fill + delta));
}

function reset(): void {
  state = resetGame(state, level);
  draw();
}

function nextLevel(): void {
  levelIndex = (levelIndex + 1) % levels.length;
  level = levels[levelIndex];
  state = createGame(level);
  selectedId = level.prisms[0]?.id ?? null;
  draw();
}

function prevLevel(): void {
  levelIndex = (levelIndex - 1 + levels.length) % levels.length;
  level = levels[levelIndex];
  state = createGame(level);
  selectedId = level.prisms[0]?.id ?? null;
  draw();
}

overlayReset.addEventListener('click', () => reset());
overlayNext.addEventListener('click', () => nextLevel());

/* ---------- pointer ---------- */

function canvasPoint(e: PointerEvent | WheelEvent): Vec2 {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * level.width,
    y: ((e.clientY - rect.top) / rect.height) * level.height,
  };
}

function pointInPolygon(pt: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function prismAt(pt: Vec2): Prism | null {
  for (const p of level.prisms) {
    if (pointInPolygon(pt, prismPolygon(p))) return p;
  }
  return null;
}

let dragging = false;
let dragStartAngle = 0;
let dragStartRotation = 0;

canvas.addEventListener('pointerdown', (e) => {
  const pt = canvasPoint(e);
  const hit = prismAt(pt);
  if (hit) {
    selectedId = hit.id;
    dragging = true;
    dragStartAngle = Math.atan2(pt.y - hit.y, pt.x - hit.x);
    dragStartRotation = hit.rotation;
    canvas.setPointerCapture(e.pointerId);
    draw();
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const sp = selectedPrism();
  if (!sp) return;
  const pt = canvasPoint(e);
  const ang = Math.atan2(pt.y - sp.y, pt.x - sp.x);
  const delta = ang - dragStartAngle;
  // apply incremental rotation from drag start
  const target = dragStartRotation + delta;
  const diff = target - sp.rotation;
  if (Math.abs(diff) > 0.001) {
    apply(rotatePrism(state, level, sp.id, diff));
    dragStartRotation = sp.rotation + diff; // keep drag anchor consistent
    dragStartAngle = ang;
  }
});

canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const sp = selectedPrism();
  if (!sp) return;
  const delta = e.deltaY < 0 ? 0.05 : -0.05;
  apply(setFill(state, level, sp.id, sp.fill + delta));
}, { passive: false });

/* ---------- keyboard ---------- */

window.addEventListener('keydown', (e) => {
  const sp = selectedPrism();
  switch (e.key) {
    case 'ArrowLeft': rotateSelected(-Math.PI / 36); e.preventDefault(); break;
    case 'ArrowRight': rotateSelected(Math.PI / 36); e.preventDefault(); break;
    case 'ArrowUp': fillSelected(0.05); e.preventDefault(); break;
    case 'ArrowDown': fillSelected(-0.05); e.preventDefault(); break;
    case 'r': case 'R': reset(); break;
    case 'd': case 'D': debug = !debug; draw(); break;
    case 'n': case 'N': nextLevel(); break;
    case 'p': case 'P': prevLevel(); break;
    case '1': case '2': case '3': case '4': case '5': {
      const idx = Number(e.key) - 1;
      if (level.prisms[idx]) { selectedId = level.prisms[idx].id; draw(); }
      break;
    }
    case 'Tab': {
      if (level.prisms.length) {
        const idx = level.prisms.findIndex((p) => p.id === selectedId);
        selectedId = level.prisms[(idx + 1) % level.prisms.length].id;
        e.preventDefault();
        draw();
      }
      break;
    }
    default: break;
  }
  void sp;
});

/* ---------- resize ---------- */

function fitCanvas(): void {
  const stage = document.querySelector<HTMLElement>('#stage')!;
  const maxW = stage.clientWidth - 24;
  const maxH = stage.clientHeight - 24;
  const scale = Math.min(maxW / level.width, maxH / level.height, 1.5);
  canvas.style.width = `${Math.floor(level.width * scale)}px`;
  canvas.style.height = `${Math.floor(level.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);

fitCanvas();
draw();
