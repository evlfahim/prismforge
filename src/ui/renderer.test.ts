// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { render, renderToCanvas } from './renderer';
import { allBuiltInLevels, createGame } from '../core';

function mockCtx(canvas: HTMLCanvasElement) {
  const calls: string[] = [];
  const grad = { addColorStop: vi.fn() };
  return {
    canvas,
    calls,
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', globalAlpha: 1, font: '',
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(),
    beginPath: vi.fn(), closePath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(),
    arc: vi.fn(), rect: vi.fn(), fill: vi.fn(), stroke: vi.fn(),
    fillRect: vi.fn(), strokeRect: vi.fn(), clearRect: vi.fn(), fillText: vi.fn(),
    createRadialGradient: vi.fn(() => grad),
  } as unknown as CanvasRenderingContext2D & { calls: string[] };
}

describe('renderer', () => {
  it('renders a built-in level without throwing and draws beam segments', () => {
    const level = allBuiltInLevels()[0];
    const state = createGame(level);
    const canvas = document.createElement('canvas');
    canvas.width = level.width; canvas.height = level.height;
    const ctx = mockCtx(canvas);
    expect(() => render(ctx, level, state, { debug: true })).not.toThrow();
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('renderToCanvas tolerates a missing 2d context', () => {
    const level = allBuiltInLevels()[0];
    const state = createGame(level);
    const canvas = document.createElement('canvas');
    // happy-dom has no canvas backend; getContext may return null
    expect(() => renderToCanvas(canvas, level, state)).not.toThrow();
  });

  it('renders with null state (no beam)', () => {
    const level = allBuiltInLevels()[0];
    const canvas = document.createElement('canvas');
    const ctx = mockCtx(canvas);
    expect(() => render(ctx, level, null)).not.toThrow();
  });
});
