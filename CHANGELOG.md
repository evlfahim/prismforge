# Changelog

## 0.1.0

Initial release.

- Pure TypeScript optics engine (`src/core`): ray stepping, refraction at air/water boundaries, reflection, absorption, target hit detection
- Water-filled prisms with adjustable fill level affecting optical path and beam color (Fresnel tint, absorption, optical path length)
- Deterministic seeded level generator and built-in levels (`double-prism`, `prism-trio`, `water-gate`)
- JSON level editor format with `parseLevel` / `parseLevelJson` / `loadLevelFromUrl`
- Canvas renderer: beam trail, prism fill, target glow, debug overlay
- Score, streak, move counter, win/lose overlay
- Keyboard/pointer controls (rotate, fill, reset, level navigation)
- Plugin-ready core API (`createGame`, `rotatePrism`, `setFill`, `resetGame`, `traceBeam`, `buildDebugInfo`)
- Vitest suite: core optics/water/game/levels/loader/debug plus DOM/canvas UI smoke tests
