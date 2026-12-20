import {
  INITIAL_RODS,
  rollTargets,
  type RodSide,
  type RodState,
} from "./signal";

/**
 * Mutable state shared by the 3D scene and the page's HTML controls. Read and
 * written every frame, so it lives outside React state; React only hears about
 * the moments that change the UI (dot count, lock).
 */
export interface TvStore {
  rods: Record<RodSide, RodState>;
  targets: Record<RodSide, RodState>;
  /** Signal as the screen shows it, eased toward the true value. */
  signal: number;
  dots: number;
  locked: boolean;
  dragging: RodSide | null;
  focusedRod: RodSide | null;
  /** Rods gliding onto their sweet spot after a near-miss release. */
  snapping: Partial<Record<RodSide, RodState>>;
  startedAt: number;
  reducedMotion: boolean;
  /** An aerial has been touched (hides the on-screen instructions). */
  touched: boolean;
  /** Scene clock time when the CRT starts powering on, once visible. */
  powerOnAt: number | null;
  /** A passing UFO scrambling the reception, 0–1. */
  interference: number;
  /**
   * Where the caption and button end, in CSS px from the top of the scene.
   * On portrait screens the camera keeps every antenna tip below it.
   */
  clearTop: number;
}

export function createTvStore(reducedMotion: boolean): TvStore {
  return {
    rods: {
      left: { ...INITIAL_RODS.left },
      right: { ...INITIAL_RODS.right },
    },
    targets: rollTargets(),
    signal: 0,
    dots: 0,
    locked: false,
    dragging: null,
    focusedRod: null,
    snapping: {},
    startedAt: performance.now(),
    reducedMotion,
    touched: false,
    powerOnAt: null,
    interference: 0,
    clearTop: 0,
  };
}
