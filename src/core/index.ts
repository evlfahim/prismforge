export * from './types';
export * from './levels';
export { parseLevel, parseLevelJson, loadLevelFromUrl, LevelParseError } from './loader';
export * from './optics';
export {
  clampFill,
  surfaceLocalY,
  waterRegionLocal,
  fillFraction,
  opticalPathLength,
  absorptionCoefficient,
  fresnelTint,
  waterColor,
} from './water';
export {
  createGame,
  refreshGame,
  rotatePrism,
  setFill,
  resetGame,
  allTargetsHit,
  SCORE_PER_TARGET,
  STREAK_BONUS,
} from './game';
export { buildDebugInfo } from './debug';
export type { DebugInfo, SegmentDebug, PrismDebug, TargetDebug } from './debug';
