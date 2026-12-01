# PrismForge

A browser optics forge: a beam of light refracts through water-filled prisms — bend, fill, and rotate the optics to land the beam on every target.

## Screenshots

_No screenshots yet — see `docs/screenshots/`._

## Why PrismForge

| Alternative | What it lacks | PrismForge |
| --- | --- | --- |
| Generic maze/puzzle games | Light and water are not the mechanic | Refraction, Fresnel-ish tint, and fill level are the core verbs |
| Static ray-tracing demos | No playable loop | Goals, scoring, streaks, replayable seeded levels |
| Single-canvas toys | Everything tangled in one file | Pure, DOM-free `src/core` engine + thin canvas UI |
| Puzzle apps with hidden state | Beam path and fill level are invisible | Beam path, fill level, and target status are inspectable data |

## Features

- Pure TypeScript optics engine: ray stepping, refraction at air/water boundaries, reflection, absorption, target hit detection
- Water-filled prisms with adjustable fill level that changes optical path and color
- Deterministic seeded level generator + built-in levels
- Canvas renderer: beam trail, prism fill, target glow, debug overlay
- Score, streak, move counter, win/lose overlay
- JSON level editor format (`parseLevel` / `parseLevelJson` / `loadLevelFromUrl`)
- Plugin-ready core with zero DOM imports

## Install and run

```bash
npm install
npm run dev      # dev server (Vite)
npm run build    # type-check + production build
npm run preview  # preview the production build
```

Open the printed local URL in a browser.

## How to play

- **Click** a prism to select it.
- **Drag** a selected prism to rotate it.
- **Wheel** (or ↑/↓) to adjust the selected prism's water fill level.
- **←/→** rotate the selected prism.
- **R** reset · **D** debug overlay · **N**/**P** next/previous level · **1–5** select prism · **Tab** cycle prisms.

Fill level changes the optical path and color of the beam; rotate prisms to bend light onto every target.

## Tests

```bash
npm test
```

Vitest suite covering refraction, fill-level behavior, target detection, level generation, the JSON loader, debug info, and DOM/canvas UI smoke tests.

## Plugin wrapping

The core is framework-free and DOM-free. Import it from any shell:

```ts
import {
  allBuiltInLevels, createGame, rotatePrism, setFill, resetGame,
  traceBeam, buildDebugInfo, parseLevelJson,
} from './src/core';

const level = allBuiltInLevels()[0];
let state = createGame(level);
({ state, level } = rotatePrism(state, level, 'prism-1', Math.PI / 12));
({ state, level } = setFill(state, level, 'prism-1', 0.75));
const debug = buildDebugInfo(level, state);
```

A browser extension, game shell, or npm package can drive the engine with its own UI: render `state.beam` segments and prism fills itself, call `rotatePrism`/`setFill` on user input, and read `state.status` (`'playing' | 'won' | 'lost'`) for win/lose.

### Level editor format

Levels are plain JSON (see `src/levels/*.json`). Required: `sources` and `targets`; prisms, obstacles, and metadata are optional. Validate with `parseLevel` / `parseLevelJson`; load remotely with `loadLevelFromUrl`.

## Determinism

Seeded levels are generated with a deterministic RNG (`createRng`), so a given seed always produces the same level — runs are replayable.
