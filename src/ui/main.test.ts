// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';

const BODY = `
  <div id="hud">
    <span id="hud-level"></span><span id="hud-score"></span><span id="hud-streak"></span>
    <span id="hud-moves"></span><span id="hud-fill"></span><span id="hud-status"></span>
  </div>
  <div id="stage">
    <canvas id="canvas" width="960" height="600"></canvas>
    <div id="debug-panel" class="hidden"></div>
    <div id="overlay" class="hidden">
      <h2 id="overlay-title"></h2>
      <span id="overlay-score"></span><span id="overlay-streak"></span><span id="overlay-moves"></span>
      <button id="overlay-reset"></button><button id="overlay-next"></button>
    </div>
  </div>
`;

describe('main.ts wiring', () => {
  beforeEach(() => {
    document.body.innerHTML = BODY;
  });

  it('boots, renders HUD, and responds to keyboard input', async () => {
    await import('./main');
    const hudLevel = document.querySelector<HTMLElement>('#hud-level')!;
    const hudMoves = document.querySelector<HTMLElement>('#hud-moves')!;
    const hudStatus = document.querySelector<HTMLElement>('#hud-status')!;
    const overlay = document.querySelector<HTMLElement>('#overlay')!;
    expect(hudLevel.textContent).toMatch(/^1\//);
    expect(hudStatus.textContent).toBe('playing');
    expect(overlay.classList.contains('hidden')).toBe(true);

    const before = Number(hudMoves.textContent);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(Number(hudMoves.textContent)).toBe(before + 1);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
    const debugPanel = document.querySelector<HTMLElement>('#debug-panel')!;
    expect(debugPanel.classList.contains('hidden')).toBe(false);
    expect(debugPanel.innerHTML).toContain('beam length');
  });
});
