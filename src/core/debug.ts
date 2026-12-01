/**
 * Debug info builder: pure structured view of beam path, fill levels,
 * and target status for the debug overlay. No DOM.
 */
import type { Level, GameState } from './types';

export interface SegmentDebug {
  index: number;
  medium: 'air' | 'water';
  length: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export interface PrismDebug {
  id: string;
  shape: string;
  rotationDeg: number;
  fill: number;
}

export interface TargetDebug {
  id: string;
  hit: boolean;
}

export interface DebugInfo {
  beamLength: number;
  energy: number;
  stoppedReason: string;
  segmentCount: number;
  segments: SegmentDebug[];
  prisms: PrismDebug[];
  targets: TargetDebug[];
  allHit: boolean;
}

export function buildDebugInfo(level: Level, state: GameState): DebugInfo {
  const beam = state.beam;
  const segments: SegmentDebug[] = beam.segments.map((s, i) => ({
    index: i,
    medium: s.medium,
    length: Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y),
    from: { x: s.from.x, y: s.from.y },
    to: { x: s.to.x, y: s.to.y },
  }));
  const prisms: PrismDebug[] = level.prisms.map((p) => ({
    id: p.id,
    shape: p.shape,
    rotationDeg: (p.rotation * 180) / Math.PI,
    fill: p.fill,
  }));
  const targets: TargetDebug[] = level.targets.map((t) => ({
    id: t.id,
    hit: beam.hitTargetIds.includes(t.id),
  }));
  return {
    beamLength: beam.length,
    energy: beam.energy,
    stoppedReason: beam.stoppedReason,
    segmentCount: beam.segments.length,
    segments,
    prisms,
    targets,
    allHit: targets.length > 0 && targets.every((t) => t.hit),
  };
}
