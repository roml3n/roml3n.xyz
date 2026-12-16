import type { SpherePoint } from "./sphereLayout";
import type { GlobeRotation } from "./useGlobeRotation";

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

/** Number of discrete shadow steps across the full front-to-back depth range. */
const SHADOW_STEPS = 12;

export interface CardPose {
  x: number;
  y: number;
  z: number;
  /** 0 = furthest back, 1 = nearest the camera. */
  depth: number;
  latitude: number;
  longitude: number;
}

export interface RotationBasis {
  yawCos: number;
  yawSin: number;
  pitchCos: number;
  pitchSin: number;
}

export function rotationBasis(rotation: GlobeRotation): RotationBasis {
  const yaw = rotation.y * DEG_TO_RAD;
  const pitch = rotation.x * DEG_TO_RAD;

  return {
    yawCos: Math.cos(yaw),
    yawSin: Math.sin(yaw),
    pitchCos: Math.cos(pitch),
    pitchSin: Math.sin(pitch),
  };
}

export function cardPose(
  point: SpherePoint,
  basis: RotationBasis,
  radius: number,
): CardPose {
  const x1 = point.x * basis.yawCos - point.z * basis.yawSin;
  const z1 = point.x * basis.yawSin + point.z * basis.yawCos;

  const y2 = point.y * basis.pitchCos - z1 * basis.pitchSin;
  const z2 = point.y * basis.pitchSin + z1 * basis.pitchCos;

  return {
    x: x1,
    y: y2,
    z: z2,
    depth: (z2 + radius) / (radius * 2),
    latitude: Math.asin(Math.max(-1, Math.min(1, y2 / radius))) * RAD_TO_DEG,
    longitude: Math.atan2(x1, z2) * RAD_TO_DEG,
  };
}

/** Cards behind this depth are not clickable or focusable. */
export const CLICKABLE_DEPTH = 0.45;

/**
 * Cards in the keyboard tab order. Stricter than CLICKABLE_DEPTH: toward the
 * rim cards foreshorten to a few pixels and overlap their neighbours, which
 * makes them poor focus targets (and fails WCAG 2.5.8 target size). The
 * mouse can still click them; Tab only visits the cards facing the camera.
 */
export const TABBABLE_DEPTH = 0.9;

/**
 * The card's whole 3D pose as a single transform. Equivalent to the old
 * nested translate → rotateY → rotateX wrappers, but on one element so the
 * browser composites one layer per card instead of three.
 */
export function cardTransform(pose: CardPose, poleScale: number): string {
  const scale = Math.min(0.94, poleScale * (0.82 + pose.depth * 0.12));

  return (
    `translate(-50%, -50%) translate3d(${pose.x}px, ${pose.y}px, ${pose.z}px) ` +
    `scale(${scale}) rotateY(${pose.longitude}deg) rotateX(${-pose.latitude}deg)`
  );
}

/**
 * Depth-based drop shadow, quantized into a few steps. A box-shadow that
 * changes forces the card to repaint, so changing it every frame on every
 * card was a large part of the globe's per-frame cost. Stepping it means a
 * card repaints only when it crosses a step (roughly once every couple of
 * seconds) and the difference between steps is below what the eye can see.
 */
export function shadowStep(depth: number): number {
  return Math.round(Math.max(0, Math.min(1, depth)) * SHADOW_STEPS);
}

export function cardShadow(step: number): string {
  const depth = step / SHADOW_STEPS;
  const opacity = 0.06 + depth * 0.08;
  const blur = 16 + depth * 14;
  const offsetY = 8 + depth * 8;

  return `0 ${offsetY}px ${blur}px rgba(0,0,0,${opacity})`;
}
