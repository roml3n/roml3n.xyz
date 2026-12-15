/**
 * Antenna signal model. Each rod has an angle (radians from vertical,
 * negative = left) and a length. Every page visit rolls a random sweet spot
 * per rod; the signal is how close both rods are to theirs.
 */

export interface RodState {
  angle: number;
  length: number;
}

export type RodSide = "left" | "right";

export const ROD_LIMITS = {
  left: { minAngle: -1.45, maxAngle: 0.12 },
  right: { minAngle: -0.12, maxAngle: 1.45 },
  minLength: 0.32,
  maxLength: 1.35,
} as const;

/** How forgiving the sweet spot is (Gaussian widths). */
const ANGLE_WIDTH = 0.6;
const LENGTH_WIDTH = 0.55;

/** Inside this closeness a released rod glides onto its sweet spot. */
const SNAP_CLOSENESS = 0.38;

/**
 * Fingers are clumsier than a mouse and the rods are tiny on a phone, so
 * touch gets a wider sweet spot and a snap that grabs from further away.
 */
let touchEase = false;

export function setTouchEase(on: boolean) {
  touchEase = on;
}

export function snapCloseness() {
  return touchEase ? 0.24 : SNAP_CLOSENESS;
}

/** Signal at or above this counts as all five dots. */
export const FULL_SIGNAL = 0.95;

export const INITIAL_RODS: Record<RodSide, RodState> = {
  left: { angle: -0.42, length: 0.62 },
  right: { angle: 0.42, length: 0.62 },
};

export function clampRod(side: RodSide, rod: RodState): RodState {
  const limits = ROD_LIMITS[side];

  return {
    angle: Math.min(limits.maxAngle, Math.max(limits.minAngle, rod.angle)),
    length: Math.min(
      ROD_LIMITS.maxLength,
      Math.max(ROD_LIMITS.minLength, rod.length),
    ),
  };
}

export function rodCloseness(rod: RodState, target: RodState): number {
  const widen = touchEase ? 1.1 : 1;
  const da = (rod.angle - target.angle) / (ANGLE_WIDTH * widen);
  const dl = (rod.length - target.length) / (LENGTH_WIDTH * widen);

  return Math.exp(-(da * da + dl * dl));
}

export function signalOf(
  rods: Record<RodSide, RodState>,
  targets: Record<RodSide, RodState>,
): number {
  return (
    0.5 * rodCloseness(rods.left, targets.left) +
    0.5 * rodCloseness(rods.right, targets.right)
  );
}

/** Lit dots (0–5) for a signal value. */
export function dotsFor(signal: number): number {
  if (signal >= FULL_SIGNAL) {
    return 5;
  }

  return Math.min(4, Math.floor((signal / FULL_SIGNAL) * 5));
}

function randomIn(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/** A fresh sweet spot that the starting pose is nowhere near. */
export function rollTargets(): Record<RodSide, RodState> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    // On touch the sweet spot stays where the tighter phone framing can
    // see the tips.
    // Never tucked into the far extremes, so a few sweeps always find it.
    const reach = touchEase ? 1.1 : 1.15;
    const longest = touchEase ? 1.05 : 1.12;
    const targets = {
      left: { angle: randomIn(-reach, -0.2), length: randomIn(0.5, longest) },
      right: { angle: randomIn(0.2, reach), length: randomIn(0.5, longest) },
    };

    // Weak at the start (a dot at most), so there's something to tune.
    if (signalOf(INITIAL_RODS, targets) < 0.35) {
      return targets;
    }
  }

  return {
    left: { angle: -1.05, length: 1.05 },
    right: { angle: 1.0, length: 1.05 },
  };
}
