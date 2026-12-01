# PrismForge

> A browser optics forge where a beam of light refracts through water-filled prisms, and the player bends, fills, and rotates the optics to land the beam on targets.

Task: PrismForge: browser optics forge where light bends through water-filled prisms to reach targets; better than generic puzzles by making light and water the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic maze/puzzle games by making refraction, Fresnel-ish tint, and water fill level the core verbs
- Static ray-tracing demos by adding a playable forge loop with goals, scoring, and replayable levels
- Single-canvas toys by separating a pure optics engine from the UI so it can be reused as a plugin
- Puzzle apps with hidden state by exposing beam path, fill level, and target status as inspectable data

## Features
- Pure TypeScript optics engine: ray steps, refraction at air/water boundaries, reflection, absorption, and target hit detection
- Water-filled prisms with adjustable fill level that changes optical path and color
- Level editor data format for prisms, sources, targets, and obstacles
- Canvas renderer with beam trail, prism fill, target glow, and debug overlay
- Score, streak, and move counter with win/lose states
- Deterministic seeded levels and replayable runs
- Unit tests for refraction, fill-level behavior, and target detection
- Plugin-ready core with no DOM dependency

## Stack
Plain web app: TypeScript + Vite + Canvas 2D, Vitest for tests, no paid services; core logic in src/core with zero DOM imports

## Becoming a plugin
Keep src/core pure and framework-free; expose a PrismForgeEngine API (loadLevel, setFill, rotatePrism, step, renderState) that a browser extension, game shell, or npm package can import and drive with its own UI

## Steps
- [x] 1. Scaffold Vite+TypeScript app and add Vitest; run npm test
- [x] 2. Add src/core/types.ts for levels, prisms, sources, targets, and beam state
- [x] 3. Implement deterministic seeded level generator in src/core/levels.ts; run npm test
- [x] 4. Implement ray stepping and refraction in src/core/optics.ts; run npm test
- [x] 5. Add water fill-level model and optical effect in src/core/water.ts; run npm test
- [x] 6. Implement target hit detection and win/lose state in src/core/game.ts; run npm test
- [x] 7. Add canvas renderer in src/ui/renderer.ts for beam, prisms, fill, and targets
- [x] 8. Wire keyboard/pointer controls in src/ui/main.ts for rotate, fill, and reset
- [x] 9. Add debug overlay showing beam path, fill level, and target status
- [x] 10. Add score/streak/move counter and win/lose overlay
- [x] 11. Add level editor JSON loader and a few built-in levels
- [x] 12. Write README with run instructions and plugin wrapping notes
- [ ] 13. Wire water.ts into optics.ts/renderer.ts (use absorptionCoefficient, fresnelTint, opticalPathLength for beam color/path) and remove the unused re-export
- [ ] 14. Make prisms/id/name/seed optional in parseLevel to match the README, or fix the README to match the loader
- [ ] 15. Start levels in 'playing' status until the beam is resolved (or only show win/lose after a player action)
- [ ] 16. Replace smoke.test.ts with a real core smoke test and add at least one DOM/canvas UI test
