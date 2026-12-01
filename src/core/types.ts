/**
 * PrismForge core types.
 * Pure data definitions — no DOM, no runtime dependencies.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export type PrismShape = 'triangle' | 'rectangle' | 'trapezoid';

export interface Prism {
  id: string;
  /** Center position in world coordinates. */
  x: number;
  y: number;
  /** Rotation in radians. */
  rotation: number;
  shape: PrismShape;
  /** Width (triangle: base width; rectangle: width; trapezoid: bottom width). */
  width: number;
  /** Height (triangle: height; rectangle: height; trapezoid: height). */
  height: number;
  /** Fill level 0..1 (fraction of prism filled with water). */
  fill: number;
  /** Optional top width for trapezoid shape. */
  topWidth?: number;
}

export interface Source {
  id: string;
  x: number;
  y: number;
  /** Direction in radians. */
  angle: number;
  /** Beam color as hex string, e.g. '#ffffff'. */
  color: string;
}

export interface Target {
  id: string;
  x: number;
  y: number;
  radius: number;
  /** Whether the target has been hit by the beam. */
  hit: boolean;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface Level {
  id: string;
  name: string;
  seed: number;
  width: number;
  height: number;
  sources: Source[];
  targets: Target[];
  prisms: Prism[];
  obstacles: Obstacle[];
}

export interface BeamSegment {
  from: Vec2;
  to: Vec2;
  /** Medium the beam travels through: 'air' or 'water'. */
  medium: 'air' | 'water';
  /** Color of the beam in this segment. */
  color: string;
}

export interface BeamState {
  /** Ordered list of segments from source to end of travel. */
  segments: BeamSegment[];
  /** Total path length. */
  length: number;
  /** Remaining energy (0..1) after absorption. */
  energy: number;
  /** IDs of targets hit by the beam. */
  hitTargetIds: string[];
  /** Reason the beam stopped. */
  stoppedReason: 'target' | 'obstacle' | 'edge' | 'maxSteps' | 'absorbed';
}

export interface GameState {
  levelId: string;
  beam: BeamState;
  moves: number;
  streak: number;
  score: number;
  status: 'playing' | 'won' | 'lost';
}
