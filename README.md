# PrismForge

A browser optics forge: a beam of light refracts through water-filled prisms, and you bend, fill, and rotate the optics to land the beam on targets.

## Quick start

```bash
npm install
npm run dev      # dev server (Vite)
npm test         # Vitest unit tests
npm run build    # type-check + production build
npm run preview  # preview the production build
```

Open the printed local URL in a browser.

## How to play

- **Click** a prism to select it.
- **Drag** a selected prism to rotate it.
- **Wheel** (or ↑/↓) to adjust the selected prism's water fill level.
- **←/→** rotate the selected prism.
- **R** reset the level · **D** toggle debug overlay · **N** / **P** next / previous level · **1–5** select a prism · **Tab** cycle prisms.

Fill level changes the optical path and color of the beam; rotate prisms to bend light onto every target. Score, streak and move counters track your run; a win/lose overlay appears when the beam is resolved.

## Architecture

```
src/core/    Pure TypeScript optics engine — zero DOM imports
  types.ts     Level, prism, source, target, obstacle, beam, game types
  levels.ts    Deterministic seeded level generator + built-in levels
  loader.ts    JSON level editor loader (parseLevel / parseLevelJson / loadLevelFromUrl)
  optics.ts    Ray stepping, refraction at air/water boundaries, reflection, absorption
  water.ts     Fill-level model: optical path, absorption, Fresnel tint, water color
  game.ts      Game state: score, streak, moves, win/lose, rotate/fill/reset actions
  debug.ts     Pure debug info builder (beam path, fill, target status)
  index.ts     Public API barrel
src/ui/      Canvas renderer + keyboard/pointer controls (DOM-dependent)
src/levels/  Editor-authored JSON levels
```

## Plugin wrapping

The core is framework-free and DOM-free. Import it from any shell:

```ts
import {
  allBuiltInLevels, createGame, refreshGame, rotatePrism, setFill,
  resetGame, traceBeam, buildDebugInfo, parseLevelJson,
} from './src/core'; // or your packaged entry

const level = allBuiltInLevels()[0];
let state = createGame(level);

// rotate / fill / reset
({ state, level } = rotatePrism(state, level, 'prism-1', Math.PI / 12));
({ state, level } = setFill(state, level, 'prism-1', 0.75));
state = resetGame(state, level);

// inspect
const beam = traceBeam(level);
const debug = buildDebugInfo(level, state);
```

A browser extension, game shell, or npm package can drive the engine with its own UI: render `state.beam` segments and prism fills itself, call `rotatePrism`/`setFill` on user input, and read `state.status` (`'playing' | 'won' | 'lost'`) for win/lose.

### Level editor format

Levels are plain JSON (see `src/levels/*.json`). Validate with `parseLevel` / `parseLevelJson`; load remotely with `loadLevelFromUrl`. Required: `sources` and `targets`; prisms, obstacles, and metadata are optional.

## Determinism

Seeded levels are generated with a deterministic RNG (`createRng`), so a given seed always produces the same level — runs are replayable.

## Tests

`npm test` runs the Vitest suite covering refraction, fill-level behavior, target detection, level generation, the JSON loader, and debug info.
