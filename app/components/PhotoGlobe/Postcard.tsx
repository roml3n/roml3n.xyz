"use client";

import Image from "next/image";
import { Nothing_You_Could_Do } from "next/font/google";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { PhotoMeta, PhotoOrientation } from "@/app/data/photos";
import {
  CARD_IMAGE_PAD,
  CARD_W,
  baseCardHeight,
  photoWindowHeight,
  windowAspect,
} from "./photoGeometry";

import { usePhotoGlobeMotion } from "./PhotoGlobeMotionProvider";

// Only the lightbox uses it, so don't preload it on every /photos visit: the
// card back lays out as soon as a photo opens, which starts the fetch well
// before anyone flips it.
const handwriting = Nothing_You_Could_Do({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

// The note is on the back, so the browser wouldn't fetch the handwriting
// until a card is flipped, and the first flip would show the fallback.
// This module is fetched ahead of time (on hover or idle, see PhotoGlobe),
// so start the font download then. Deferred a tick so the font's CSS from
// the same chunk is in place.
if (typeof document !== "undefined" && document.fonts) {
  setTimeout(() => {
    document.fonts
      .load(`25px ${handwriting.style.fontFamily}`, "Rr")
      .catch(() => undefined);
  }, 0);
}

/**
 * Ink skips: a noise mask that lets small flecks of paper show through the
 * ink, like a ballpoint over fibrous stock.
 */
const INK_SKIP_MASK = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.15' numOctaves='2' seed='11'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.8 2.45'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;
/** Ballpoint blue, slightly uneven where the pen pressed harder. */
const INK_GRADIENT =
  "linear-gradient(100deg, #1c3a9e 0%, #23439f 30%, #1a3088 55%, #2b4cb4 80%, #1f3a98 100%)";

/**
 * Paper fibre. The glossy front gets a fine, faint grain under its coating;
 * the matte back gets coarser, more visible fibre.
 */
function PaperGrain({
  opacity = 0.14,
  frequency = 0.85,
}: {
  opacity?: number;
  frequency?: number;
}) {
  const filterId = `paper-grain-${useId().replace(/:/g, "")}`;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[3] h-full w-full mix-blend-multiply"
      style={{ opacity }}
    >
      <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency={frequency}
          numOctaves="4"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${filterId})`} />
    </svg>
  );
}

export { CARD_IMAGE_PAD, CARD_W };
/** Desktop lightbox shows the card a touch larger than its design size. */
export const DESKTOP_CARD_SCALE = 1.2;
const CARD_IMAGE_PAD_MIN = 1;
const CARD_IMAGE_GAP = 16;
/** Caption block at scale 1: three 18px rows with two 8px gaps. */
const CAPTION_ROWS_H = 3 * 18;
/** Corner radius of the print and of the photo window, in card units. */
const CARD_RADIUS = 8;
const PHOTO_RADIUS = 2;
/** Thickness of the print, in card units (instant-film stock is chunky). */
const CARD_THICKNESS = 3;

export type PostcardChromeIntro = "off" | "active" | "done";

export interface RectSnapshot {
  height: number;
  left: number;
  top: number;
  width: number;
}

/**
 * Card content is authored at a fixed design size (CARD_W) and uniformly
 * scaled to fit the viewport, so small screens shrink text right along with
 * everything else. A sqrt falloff gives the caption (and the frame) a partial
 * boost — legible on small screens, unchanged at scale 1.
 */
export function metaFontScaleFor(scale: number) {
  return Math.min(1.5, 1 / Math.sqrt(Math.min(1, Math.max(scale, 0.01))));
}

/** The white frame gets the same boost so the print still reads as a polaroid when small. */
export function framePadBoostFor(scale: number) {
  return metaFontScaleFor(scale);
}

/**
 * Card height in card units: tall for a portrait photo, short for a
 * landscape one. The bigger caption and frame on small screens need room,
 * so the card grows instead of the caption spilling past the bottom edge.
 */
export function cardHeightFor(
  scale: number,
  padMax = CARD_IMAGE_PAD,
  orientation: PhotoOrientation = "portrait",
) {
  const font = metaFontScaleFor(scale);
  const pad = framePadBoostFor(scale);

  // The thicker frame narrows the window, and the window's height follows.
  const windowShrink =
    photoWindowHeight(orientation) - photoWindowHeight(orientation, padMax * pad);

  return (
    baseCardHeight(orientation) +
    CAPTION_ROWS_H * (font - 1) +
    2 * padMax * (pad - 1) -
    windowShrink
  );
}

const CONFIG = {
  // A swipe counts as "change photo" once it's clearly horizontal and past
  // one of these; shorter drags only tilt the card, and a tap flips it.
  navHorizontalRatio: 1.4,
  navDistance: 90,
  navVelocity: 0.5,
  /** How much of a drag the card follows (it springs back on release). */
  dragFollow: 0.35,
  /** Drag distance (stage px) that maps to full tilt on touch. */
  dragTiltDistance: 160,
} as const;

const CARD_SHADOW = "4px 12px 32px rgba(0,0,0,0.1)";

// ── Light ────────────────────────────────────────────────────────────────
// One key light, up and to the left of the viewer. Screen space: x right,
// y down, z toward the viewer.
function normalize([x, y, z]: [number, number, number]): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

const LIGHT = normalize([-0.38, -0.52, 0.76]);
/** Half-vector between the light and the viewer, for the specular hotspot. */
const HALF = normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

/**
 * Diagonal multi-band spectrum, like a holographic foil print. Transparent
 * ends so only a band crosses the card; background-position moves it.
 */
const HOLO_FOIL =
  "linear-gradient(115deg, rgba(255,255,255,0) 34%, #ff8ad8 40%, #ffd56b 44%, #7dffd8 48%, #7aa2ff 52%, #d08bff 56%, #ff8ad8 60%, rgba(255,255,255,0) 66%)";
/** Wider, softer spectrum for the small stamp so it's always colourful. */
const STAMP_FOIL =
  "linear-gradient(115deg, #ff8ad8 0%, #ffd56b 20%, #7dffd8 40%, #7aa2ff 60%, #d08bff 80%, #ff8ad8 100%)";
/** Fine diagonal striations that give the foil its "printed" grain. */
const HOLO_LINES =
  "repeating-linear-gradient(115deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 5px, rgba(255,255,255,0.2) 6px, rgba(255,255,255,0) 7px)";
/** A soft window-like reflection band sweeping over the gloss. */
const ENV_SWEEP =
  "linear-gradient(105deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.22) 44%, rgba(255,255,255,0.06) 52%, rgba(255,255,255,0) 64%)";

// Stand-ins for anything a photo doesn't carry (no EXIF, no location set).
const DEFAULT_META: Required<PhotoMeta> = {
  camera: "Sony A7 (IV)",
  focalLength: "24mm",
  location: "Nairobi, Kenya",
  aperture: "f/1.2",
  date: "Dec 12, 2025",
  shutter: "1/2500",
  note: "Chasing waves and losing to every single one of them.",
  signature: "R.",
};

const SLIDE_MAX_BLUR = 14;
// Blur px per px/ms of track speed — measured from actual per-frame travel.
const SLIDE_BLUR_PER_SPEED = 3;
// Extra distance past the viewport edge so cards start/end fully offscreen.
const SLIDE_OVERSHOOT = 48;

function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4);
}

export { easeOutQuart };

export function getImageRectFromCardRect(
  card: RectSnapshot,
  padProgress = 1,
  padMin = CARD_IMAGE_PAD_MIN,
  padMax = CARD_IMAGE_PAD,
  orientation: PhotoOrientation = "portrait",
) {
  const scale = card.width / CARD_W;
  const boostedMax = padMax * framePadBoostFor(scale);
  const pad =
    (padMin + (boostedMax - padMin) * easeOutQuart(padProgress)) * scale;

  return {
    height: (card.width - pad * 2) * windowAspect(orientation),
    left: card.left + pad,
    top: card.top + pad,
    width: card.width - pad * 2,
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/** True when an accumulated flip angle shows the back (odd half-turns). */
function isBackShowing(angle: number) {
  const halfTurns = Math.round(angle / 180);
  return ((halfTurns % 2) + 2) % 2 === 1;
}

// ── Wear: chipped edges, soft corners, creases ───────────────────────────
// Seeded from the photo id, so each print always ages the same way.

function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }

  let a = h >>> 0;

  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Crease {
  /** SVG path in card units. */
  d: string;
}

interface Wear {
  /** clip-path for the front face. */
  front: string;
  /** clip-path for the back face (mirrored, since the back is turned over). */
  back: string;
  creases: Crease[];
  creasesMirrored: Crease[];
  /** The worn outline as straight runs, front-face coords, clockwise. */
  rim: RimSegment[];
}

export interface RimSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Outward normal in the card plane (front-face coords, y down). */
  nx: number;
  ny: number;
  /** Part of a chip: torn paper core rather than a clean cut. */
  chip: boolean;
}

function makeWear(id: string, w: number, h: number): Wear {
  const rand = seededRandom(id);
  const r = (min: number, max: number) => min + rand() * (max - min);

  type Pt = [number, number];
  const pts: Pt[] = [];

  // Walk the outline clockwise. Corners get a little rounding from
  // handling; each edge may get a chip or two.
  const chipStarts = new Set<number>();
  const chips = (from: Pt, to: Pt, inward: Pt) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = rand() < 0.15 ? 0 : rand() < 0.55 ? 1 : 2;
    const ts = Array.from({ length: count }, () => r(0.1, 0.9)).sort(
      (x, y) => x - y,
    );
    const ux = (to[0] - from[0]) / len;
    const uy = (to[1] - from[1]) / len;

    for (const t of ts) {
      const width = r(7, 20);
      const depth = r(2.4, 5.2);
      const mid = t * len;
      const at = (s: number, d: number): Pt => [
        from[0] + ux * s + inward[0] * d,
        from[1] + uy * s + inward[1] * d,
      ];

      const chip: Pt[] = [
        at(mid - width / 2, 0),
        at(mid - width * r(0.1, 0.3), depth * r(0.6, 1)),
        at(mid + width * r(0, 0.2), depth),
        at(mid + width / 2, 0),
      ];

      chipStarts.add(pts.length);
      chipStarts.add(pts.length + 1);
      chipStarts.add(pts.length + 2);
      pts.push(...chip);
    }
  };

  // Rounded corners (CARD_RADIUS), each a little worn: a slightly
  // different radius and a wobble so no two corners match.
  const corner = (cx: number, cy: number, from: number) => {
    const radius = CARD_RADIUS + r(-0.4, 1.4);
    const steps = 6;

    for (let i = 0; i <= steps; i++) {
      const theta = from + (i / steps) * (Math.PI / 2);
      const wobble = i > 0 && i < steps ? r(-0.35, 0.2) : 0;
      pts.push([
        cx + (radius + wobble) * Math.cos(theta),
        cy + (radius + wobble) * Math.sin(theta),
      ]);
    }
  };

  // Top-left corner → top edge → top-right → right edge → …
  corner(CARD_RADIUS, CARD_RADIUS, Math.PI);
  chips([0, 0], [w, 0], [0, 1]);
  corner(w - CARD_RADIUS, CARD_RADIUS, Math.PI * 1.5);
  chips([w, 0], [w, h], [-1, 0]);
  corner(w - CARD_RADIUS, h - CARD_RADIUS, 0);
  chips([w, h], [0, h], [0, -1]);
  corner(CARD_RADIUS, h - CARD_RADIUS, Math.PI / 2);
  chips([0, h], [0, 0], [1, 0]);

  const toPoly = (list: Pt[]) =>
    `polygon(${list.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})`;

  // One or two creases, starting at an edge near a corner and running
  // inward on a slight curve — where a print gets bent in a wallet.
  const creasePts: [Pt, Pt, Pt][] = [];
  const creaseCount = rand() < 0.3 ? 1 : 2;

  for (let i = 0; i < creaseCount; i++) {
    const cornerIndex = Math.floor(rand() * 4);
    const cx = cornerIndex === 1 || cornerIndex === 2 ? w : 0;
    const cy = cornerIndex >= 2 ? h : 0;
    const dirX = cx === 0 ? 1 : -1;
    const dirY = cy === 0 ? 1 : -1;
    const onTopOrBottom = rand() < 0.5;
    const offset = r(14, 70);
    const start: Pt = onTopOrBottom
      ? [cx + dirX * offset, cy]
      : [cx, cy + dirY * offset];
    const vx = onTopOrBottom ? dirX * r(-0.9, 0.9) : dirX;
    const vy = onTopOrBottom ? dirY : dirY * r(-0.9, 0.9);
    const vl = Math.hypot(vx, vy);
    const length = r(22, 64);
    const end: Pt = [
      start[0] + (vx / vl) * length,
      start[1] + (vy / vl) * length,
    ];
    const bend = r(-6, 6);
    const ctrl: Pt = [
      (start[0] + end[0]) / 2 + bend,
      (start[1] + end[1]) / 2 - bend,
    ];

    creasePts.push([start, ctrl, end]);

    // A short hairline branching off, the way gloss cracks splinter.
    const t = r(0.4, 0.7);
    const u = 1 - t;
    const fork: Pt = [
      u * u * start[0] + 2 * u * t * ctrl[0] + t * t * end[0],
      u * u * start[1] + 2 * u * t * ctrl[1] + t * t * end[1],
    ];
    const side = rand() < 0.5 ? 1 : -1;
    const bl = r(8, 20);
    const bx = (vx / vl) * 0.55 - side * (vy / vl) * 0.85;
    const by = (vy / vl) * 0.55 + side * (vx / vl) * 0.85;
    const branchEnd: Pt = [fork[0] + bx * bl, fork[1] + by * bl];

    creasePts.push([
      fork,
      [(fork[0] + branchEnd[0]) / 2 + r(-2, 2), (fork[1] + branchEnd[1]) / 2 + r(-2, 2)],
      branchEnd,
    ]);
  }

  const toPath = ([a, c, b]: [Pt, Pt, Pt]): Crease => ({
    d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`,
  });
  const mirrorX = (list: Pt[]): Pt[] => list.map(([x, y]) => [w - x, y]);

  const rim: RimSegment[] = [];

  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    const len = Math.hypot(bx - ax, by - ay);

    if (len < 0.05) continue;

    // Clockwise in y-down space, so outward is the direction turned left.
    rim.push({
      ax,
      ay,
      bx,
      by,
      chip: chipStarts.has(i),
      nx: (by - ay) / len,
      ny: -(bx - ax) / len,
    });
  }

  return {
    back: toPoly(mirrorX(pts)),
    rim,
    creases: creasePts.map(toPath),
    creasesMirrored: creasePts.map(
      (c) => toPath(mirrorX(c) as [Pt, Pt, Pt]),
    ),
    front: toPoly(pts),
  };
}

// iOS asks for motion permission once per page load; remember the answer so
// reopening the lightbox doesn't need another tap.
let gyroPermission: "unknown" | "granted" | "denied" = "unknown";

type OrientationPermissionApi = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

function gyroNeedsPermission() {
  return (
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof (DeviceOrientationEvent as unknown as OrientationPermissionApi)
      .requestPermission === "function"
  );
}

interface PostcardPhoto {
  alt?: string;
  id: string;
  imageSrc: string;
  meta?: PhotoMeta;
  orientation?: PhotoOrientation;
}

interface SlideState {
  /** Track position of the outgoing card; the incoming one rides one slot behind. */
  front: number;
  blur: number;
  dir: 1 | -1;
  from: PostcardPhoto;
  /** Whether the outgoing card was showing its note side. */
  fromBack: boolean;
  // Slot width used by this slide (center → fully offscreen), captured so
  // interrupts stay continuous even if the viewport changed.
  slot: number;
}

interface PostcardProps {
  photo: PostcardPhoto;
  navDirection?: 1 | -1 | null;
  onNavigate?: (delta: 1 | -1) => void;
  /** Called when the card turns over, so surrounding hints can follow. */
  onSideChange?: (showingBack: boolean) => void;
  open: boolean;
  closing?: boolean;
  hideImage?: boolean;
  chromeIntro?: PostcardChromeIntro;
  /** Eased 0–1 for padding / caption */
  introProgress?: number;
  scale?: number;
}

interface HoloLight {
  /** Specular hotspot position on the front face, 0–100 (%). */
  specX: MotionValue<number>;
  specY: MotionValue<number>;
  spec: MotionValue<string>;
  specMirrored: MotionValue<string>;
  /** 0–1: how squarely the gloss reflects the light at the viewer. */
  specOpacity: MotionValue<number>;
  /** Diffuse shading: darker turned away from the light, brighter toward it. */
  shadeDark: MotionValue<number>;
  shadeLight: MotionValue<number>;
  envPos: MotionValue<string>;
  foilPos: MotionValue<string>;
  foilPosMirrored: MotionValue<string>;
  foilOpacity: MotionValue<number>;
  foilMultiplyOpacity: MotionValue<number>;
}

export function Postcard({
  photo,
  navDirection = null,
  onNavigate,
  onSideChange,
  open,
  closing = false,
  hideImage = false,
  chromeIntro = "done",
  introProgress,
  scale = 1,
}: PostcardProps) {
  const globeMotion = usePhotoGlobeMotion();
  const frame = globeMotion.lightboxFrame;
  const holo = globeMotion.holoCard;

  const meta = { ...DEFAULT_META, ...photo.meta };
  const metaFontScale = metaFontScaleFor(scale);
  const padBoost = framePadBoostFor(scale);
  const cardH = cardHeightFor(scale, frame.paddingInnerMax, photo.orientation);
  const wear = useMemo(
    () => makeWear(photo.id, CARD_W, cardH),
    [cardH, photo.id],
  );

  const prefersReducedMotion = useReducedMotion();
  const [slide, setSlide] = useState<SlideState | null>(null);
  // Accumulated flip angle: each tap adds ±180 so the card keeps turning
  // the way it was tapped instead of unwinding.
  const [flipAngle, setFlipAngle] = useState(0);
  const [gyroGranted, setGyroGranted] = useState(
    () => gyroPermission === "granted",
  );

  const dragging = useRef(false);
  const dragStart = useRef({ t: 0, x: 0, y: 0 });
  const dragDelta = useRef({ x: 0, y: 0 });
  const suppressClick = useRef(false);
  const prevPhotoRef = useRef(photo);
  const flipAngleRef = useRef(flipAngle);
  const slideRef = useRef<SlideState | null>(null);
  const slideRaf = useRef(0);
  const [introT, setIntroT] = useState(chromeIntro === "active" ? 0 : 1);
  const chromeIntroRun = useRef(0);

  const effectiveIntroT = introProgress ?? introT;
  const backShowing = isBackShowing(flipAngle);

  useEffect(() => {
    onSideChange?.(backShowing);
  }, [backShowing, onSideChange]);

  // Tilt only once the card has landed: during the fly-in/out the overlay's
  // flat image layer has to line up with the photo.
  const tiltEnabled =
    !prefersReducedMotion &&
    open &&
    !closing &&
    !hideImage &&
    chromeIntro !== "active";

  // ── Motion values (no React re-renders while tilting) ──────────────────
  // Normalised tilt input, -1..1 on each axis.
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const tiltSpring = {
    damping: holo.tiltDamping,
    mass: 0.6,
    stiffness: holo.tiltStiffness,
  };
  const sx = useSpring(tiltX, tiltSpring);
  const sy = useSpring(tiltY, tiltSpring);
  // Pointer on the right pushes the right edge away; pointer at the top
  // pushes the top edge away — the card "presses" under the cursor.
  const rotateY = useTransform(sx, (v) => v * holo.tiltMax);
  const rotateX = useTransform(sy, (v) => -v * holo.tiltMax);

  const dragX = useMotionValue(0);
  const dragXSpring = useSpring(dragX, { damping: 32, stiffness: 420 });

  const flip = useSpring(0, {
    damping: holo.flipDamping,
    stiffness: holo.flipStiffness,
  });
  const flipLift = useTransform(flip, (v) =>
    Math.abs(Math.sin((v * Math.PI) / 180)),
  );
  const flipScale = useTransform(flipLift, (l) => 1 + holo.flipLift * l);

  const light = useHoloLight(sx, sy, holo);

  // Cast shadow lives outside the 3D stack: it narrows as the card turns
  // edge-on and spreads as the card lifts mid-flip.
  const shadowScaleX = useTransform(flip, (v) =>
    Math.max(0.04, Math.abs(Math.cos((v * Math.PI) / 180))),
  );
  const shadowX = useTransform(sx, (v) => 4 - v * 8);
  const shadowY = useTransform([sy, flipLift], ([v, l]) =>
    12 - (v as number) * 6 + (l as number) * 22,
  );
  // A solid, blurred shape rather than box-shadow: box-shadow leaves its
  // own box unpainted, which showed up as a light rectangle once the
  // tilted card stopped covering it.
  const shadowBlur = useTransform(flipLift, (l) => 14 + l * 12);
  const shadowFilter = useMotionTemplate`blur(${shadowBlur}px)`;
  const shadowOpacity = useTransform(flipLift, (l) => 0.2 - l * 0.07);

  // The cut edge, chips included, lit run by run from its real 3D normal.
  // A new photo brings a new outline: bump a version so the lighting
  // recomputes even if the card isn't moving.
  const rimRef = useRef(wear.rim);
  const rimVersion = useMotionValue(0);
  useEffect(() => {
    rimRef.current = wear.rim;
    rimVersion.set(rimVersion.get() + 1);
  }, [rimVersion, wear.rim]);
  const rimLight = useTransform([rotateX, rotateY, flip, rimVersion], ([ax, by, f]) =>
    lightRim(rimRef.current, ax as number, by as number, f as number),
  );

  useEffect(() => {
    flipAngleRef.current = flipAngle;

    if (prefersReducedMotion) {
      flip.jump(flipAngle);
    } else {
      flip.set(flipAngle);
    }
  }, [flip, flipAngle, prefersReducedMotion]);

  const resetTilt = useCallback(
    (instant = false) => {
      tiltX.set(0);
      tiltY.set(0);

      if (instant) {
        tiltX.jump(0);
        tiltY.jump(0);
        sx.jump(0);
        sy.jump(0);
      }
    },
    [sx, sy, tiltX, tiltY],
  );

  useEffect(() => {
    if (!tiltEnabled) {
      resetTilt(true);
    }
  }, [resetTilt, tiltEnabled]);

  // ── Device tilt (phones) ───────────────────────────────────────────────
  useEffect(() => {
    if (!tiltEnabled || typeof window === "undefined") {
      return;
    }

    if (typeof DeviceOrientationEvent === "undefined") {
      return;
    }

    // Only touch-first devices; laptops with sensors keep pointer tilt.
    if (!window.matchMedia("(hover: none)").matches) {
      return;
    }

    if (gyroNeedsPermission() && !gyroGranted) {
      return;
    }

    let base: { fb: number; lr: number } | null = null;

    const handle = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null || dragging.current) {
        return;
      }

      const angle = window.screen.orientation?.angle ?? 0;
      let lr = event.gamma;
      let fb = event.beta;

      if (angle === 90) {
        lr = event.beta;
        fb = -event.gamma;
      } else if (angle === 270 || angle === -90) {
        lr = -event.beta;
        fb = event.gamma;
      } else if (angle === 180) {
        lr = -event.gamma;
        fb = -event.beta;
      }

      // The first reading is "flat" — however the phone is being held. The
      // baseline then drifts slowly so a new grip recentres by itself.
      if (!base) {
        base = { fb, lr };
      }

      base.lr += (lr - base.lr) * 0.008;
      base.fb += (fb - base.fb) * 0.008;

      tiltX.set(clamp((lr - base.lr) / holo.gyroRange, -1, 1));
      tiltY.set(clamp((fb - base.fb) / holo.gyroRange, -1, 1));
    };

    window.addEventListener("deviceorientation", handle);

    return () => {
      window.removeEventListener("deviceorientation", handle);
    };
  }, [gyroGranted, holo.gyroRange, tiltEnabled, tiltX, tiltY]);

  const requestGyroPermission = useCallback(() => {
    if (gyroPermission !== "unknown" || !gyroNeedsPermission()) {
      return;
    }

    // Must be called synchronously inside the tap's handler.
    (DeviceOrientationEvent as unknown as OrientationPermissionApi)
      .requestPermission?.()
      .then((result) => {
        gyroPermission = result;

        if (result === "granted") {
          setGyroGranted(true);
        }
      })
      .catch(() => {
        gyroPermission = "denied";
      });
  }, []);

  // ── Chrome intro (padding + caption reveal) ────────────────────────────
  useEffect(() => {
    if (introProgress !== undefined) {
      return;
    }

    if (chromeIntro !== "active") {
      if (chromeIntro === "done") {
        setIntroT(1);
      }
      return;
    }

    const runId = ++chromeIntroRun.current;
    setIntroT(0);

    const start = performance.now();
    let raf = 0;

    const step = () => {
      if (chromeIntroRun.current !== runId) {
        return;
      }

      const linear = Math.min(
        1,
        (performance.now() - start) / globeMotion.lightboxOpen.openIntroTimelineMs,
      );
      setIntroT(easeOutQuart(linear));

      if (linear < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
    };
  }, [chromeIntro, globeMotion.lightboxOpen.openIntroTimelineMs, introProgress]);

  // Always start (and leave) photo side up. Closing snaps to the nearest
  // front-facing angle so the photo flying home matches the card.
  useLayoutEffect(() => {
    if (open && !closing && chromeIntro !== "active") {
      return;
    }

    const front = Math.round(flipAngleRef.current / 360) * 360;
    setFlipAngle(front);
    flip.jump(front);
  }, [chromeIntro, closing, flip, open]);

  // Layout effect so the first painted frame after a photo change already
  // has the incoming card offscreen — a plain effect runs post-paint and
  // flashes the new card centered for one frame.
  useLayoutEffect(() => {
    const prev = prevPhotoRef.current;
    prevPhotoRef.current = photo;

    if (prev.id === photo.id) {
      return;
    }

    const interrupted = slideRef.current;
    const fromBack = interrupted ? false : isBackShowing(flipAngleRef.current);

    setFlipAngle(0);
    flip.jump(0);
    dragging.current = false;
    dragX.jump(0);
    dragXSpring.jump(0);

    if (!navDirection) {
      return;
    }

    const dir = navDirection;

    // Slot width: from center to fully past the viewport edge (in stage
    // coordinates, hence / scale) so cards start and end offscreen.
    const slot =
      (window.innerWidth / scale + CARD_W) / 2 + SLIDE_OVERSHOOT;

    // Continuity on interrupt: the outgoing card starts wherever the
    // (previously incoming) card currently sits on the track.
    const startFront = interrupted
      ? interrupted.front + interrupted.dir * interrupted.slot
      : 0;
    const targetX = -dir * slot;

    cancelAnimationFrame(slideRaf.current);

    const start = performance.now();
    let lastFront = startFront;
    let lastT = start;

    const commit = (state: SlideState | null) => {
      slideRef.current = state;
      setSlide(state);
    };

    commit({
      blur: 0,
      dir,
      from: prev,
      fromBack,
      front: startFront,
      slot,
    });

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / holo.slideDurationMs);

      if (t >= 1) {
        commit(null);
        return;
      }

      const front =
        startFront + (targetX - startFront) * easeOutQuart(t);
      const dt = Math.max(1, now - lastT);
      const blur = Math.min(
        SLIDE_MAX_BLUR,
        (Math.abs(front - lastFront) / dt) * SLIDE_BLUR_PER_SPEED,
      );

      lastFront = front;
      lastT = now;

      commit({ blur, dir, from: prev, fromBack, front, slot });
      slideRaf.current = requestAnimationFrame(tick);
    };

    slideRaf.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id]);

  useEffect(() => {
    return () => cancelAnimationFrame(slideRaf.current);
  }, []);

  const canFlip = open && !closing && chromeIntro !== "active" && !slide;

  const flipCard = useCallback((dir: 1 | -1) => {
    setFlipAngle((angle) => angle + dir * 180);
  }, []);

  // ── Pointer: hover tilt, drag tilt, swipe nav, tap flip ────────────────
  const tiltFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;

    tiltX.set(clamp(nx, -1, 1));
    tiltY.set(clamp(ny, -1, 1));
  };

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      if (slide || (event.pointerType === "mouse" && event.button !== 0)) {
        return;
      }

      event.currentTarget.setPointerCapture(event.pointerId);
      dragging.current = true;
      dragStart.current = {
        t: performance.now(),
        x: event.clientX,
        y: event.clientY,
      };
      dragDelta.current = { x: 0, y: 0 };
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      if (dragging.current) {
        const dx = (event.clientX - dragStart.current.x) / scale;
        const dy = (event.clientY - dragStart.current.y) / scale;

        dragDelta.current = { x: dx, y: dy };

        if (onNavigate) {
          dragX.set(dx * CONFIG.dragFollow);
        }

        if (tiltEnabled && event.pointerType !== "mouse") {
          tiltX.set(clamp(dx / CONFIG.dragTiltDistance, -1, 1));
          tiltY.set(clamp(dy / CONFIG.dragTiltDistance, -1, 1));
          return;
        }
      }

      if (tiltEnabled && event.pointerType === "mouse") {
        tiltFromPointer(event);
      }
    },
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging.current) {
        return;
      }

      dragging.current = false;
      dragX.set(0);

      if (event.pointerType !== "mouse") {
        resetTilt();
      }

      const dt = Math.max(1, performance.now() - dragStart.current.t);
      const { x: dx, y: dy } = dragDelta.current;
      const vx = dx / dt;
      const isHorizontal =
        Math.abs(dx) > Math.abs(dy) * CONFIG.navHorizontalRatio;
      const passesNavThreshold =
        Math.abs(dx) > CONFIG.navDistance ||
        Math.abs(vx) > CONFIG.navVelocity;

      if (onNavigate && isHorizontal && passesNavThreshold) {
        suppressClick.current = true;
        onNavigate(dx < 0 ? 1 : -1);
        return;
      }

      if (Math.hypot(dx, dy) > 6) {
        suppressClick.current = true;
      }
    },
    onPointerCancel: () => {
      dragging.current = false;
      dragX.set(0);
      resetTilt();
    },
    onPointerLeave: (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && !dragging.current) {
        resetTilt();
      }
    },
    onClick: (event: React.MouseEvent<HTMLDivElement>) => {
      requestGyroPermission();

      if (suppressClick.current) {
        suppressClick.current = false;
        return;
      }

      if (!canFlip) {
        return;
      }

      // Turn the way it was tapped: right half flips leftward, and back.
      const rect = event.currentTarget.getBoundingClientRect();
      flipCard(event.clientX >= rect.left + rect.width / 2 ? 1 : -1);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();

      if (canFlip) {
        flipCard(1);
      }
    },
  };

  // The incoming card rides exactly one slot behind the outgoing card on
  // the same track, so it reads as pushing the old one out.
  const slideNewX = slide ? slide.front + slide.dir * slide.slot : 0;
  const contentIntro = chromeIntro === "active" ? effectiveIntroT : 1;
  const half = CARD_THICKNESS / 2;
  const faceStyle: React.CSSProperties = {
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };

  return (
    <div
      style={{
        height: cardH,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        width: CARD_W,
      }}
    >
      <div className="relative" style={{ height: cardH, width: CARD_W }}>
        {slide ? (
          <OutgoingCard
            slide={slide}
            metaFontScale={metaFontScale}
            padBoost={padBoost}
            cardH={cardH}
            // Its own height: the photo it shows may be the other shape.
            fromCardH={cardHeightFor(
              scale,
              frame.paddingInnerMax,
              slide.from.orientation,
            )}
          />
        ) : null}

        <div
          className="absolute inset-0"
          style={{
            filter:
              slide && slide.blur > 0.2 ? `blur(${slide.blur}px)` : undefined,
            transform: `translateX(${slideNewX}px)`,
          }}
        >
          <motion.div
            {...handlers}
            role="button"
            tabIndex={open && !closing ? 0 : -1}
            aria-pressed={backShowing}
            aria-label={
              backShowing ? "Turn the photo back over" : "Turn the photo over to read the note"
            }
            className="absolute inset-0 select-none outline-none"
            style={{
              cursor: "pointer",
              perspective: 1400,
              touchAction: "none",
              x: dragXSpring,
            }}
          >
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[6px] bg-black"
              style={{
                borderRadius: CARD_RADIUS,
                filter: shadowFilter,
                opacity: shadowOpacity,
                scaleX: shadowScaleX,
                x: shadowX,
                y: shadowY,
              }}
            />
            <motion.div
              className="absolute inset-0"
              style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            >
              <motion.div
                className="absolute inset-0"
                style={{
                  rotateY: flip,
                  scale: flipScale,
                  transformStyle: "preserve-3d",
                }}
              >
                <PaperRim rim={wear.rim} light={rimLight} />

                {/* Front: glossy photo print */}
                <div
                  className="absolute inset-0 isolate overflow-hidden bg-fullwhite"
                  style={{
                    ...faceStyle,
                    clipPath: wear.front,
                    transform: `translateZ(${half}px)`,
                  }}
                >
                  <PaperGrain opacity={0.08} frequency={1.1} />
                  <PhotoFace
                    photo={photo}
                    meta={meta}
                    shadow={0}
                    metaFontScale={metaFontScale}
                    hideImage={hideImage}
                    contentIntro={contentIntro}
                    padMin={frame.paddingInnerMin}
                    padMax={frame.paddingInnerMax * padBoost}
                    gapMax={frame.captionGap}
                    metaRevealStart={frame.captionOpacityStart}
                    metaRevealRange={frame.captionOpacityDuration}
                  />
                  <GlossyLight
                    light={light}
                    creases={wear.creases}
                    height={cardH}
                  />
                  <FaceRim rim={wear.rim} light={rimLight} height={cardH} />
                </div>

                {/* Back: matte paper with the note and a holo stamp */}
                <div
                  aria-hidden={!backShowing}
                  className="absolute inset-0 isolate overflow-hidden bg-lightgrey"
                  style={{
                    ...faceStyle,
                    clipPath: wear.back,
                    transform: `rotateY(180deg) translateZ(${half}px)`,
                  }}
                >
                  <PaperGrain opacity={0.2} frequency={0.6} />
                  <NoteFace
                    note={meta.note}
                    signature={meta.signature}
                    shadow={0}
                    stamp={<HoloStamp meta={meta} light={light} />}
                  />
                  <MatteLight
                    light={light}
                    creases={wear.creasesMirrored}
                    height={cardH}
                  />
                  <FaceRim rim={wear.rim} light={rimLight} height={cardH} back />
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

type Vec3 = [number, number, number];

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Local normal → world, following the CSS transforms: the tilt layer's
 * rotateX(ax) rotateY(by), then the flipper's rotateY(f).
 */
function toWorld([x, y, z]: Vec3, ax: number, by: number, f: number): Vec3 {
  const rad = Math.PI / 180;
  const yaw = (by + f) * rad;
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const pitch = ax * rad;

  return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
}

interface RimLight {
  /** Shade / light on the paper wall standing along this run. */
  wallDark: number;
  wallLit: number;
  /** The bevelled lip where the front (or back) face meets the wall. */
  frontDark: number;
  frontLit: number;
  backDark: number;
  backLit: number;
}

function lightBevel(n: Vec3): [number, number] {
  const lam = dot3(n, LIGHT);
  const spec = dot3(n, HALF);
  const glint = Math.pow(clamp((spec - 0.84) / 0.16, 0, 1), 2);

  return [
    clamp((LIGHT[2] - lam) * 0.5, 0, 0.32),
    clamp((lam - LIGHT[2]) * 1.4, 0, 0.35) + glint * 0.75,
  ];
}

function lightRim(rim: RimSegment[], ax: number, by: number, f: number): RimLight[] {
  const s = Math.SQRT1_2;

  return rim.map(({ nx, ny }) => {
    const wall = toWorld([nx, ny, 0], ax, by, f);
    const lam = dot3(wall, LIGHT);
    const glint = Math.pow(clamp((dot3(wall, HALF) - 0.26) / 0.34, 0, 1), 2);
    const [frontDark, frontLit] = lightBevel(toWorld([nx * s, ny * s, s], ax, by, f));
    const [backDark, backLit] = lightBevel(toWorld([nx * s, ny * s, -s], ax, by, f));

    return {
      backDark,
      backLit,
      frontDark,
      frontLit,
      wallDark: clamp(0.1 - lam * 0.45, 0, 0.5),
      wallLit: clamp(lam * 0.35, 0, 0.3) + glint * 0.8,
    };
  });
}

/**
 * The print's thickness: a strip of paper core standing along every run of
 * the worn outline, so chips and rounded corners have real walls that catch
 * (or lose) the light as the card turns.
 */
function PaperRim({
  rim,
  light,
}: {
  rim: RimSegment[];
  light: MotionValue<RimLight[]>;
}) {
  return (
    <>
      {rim.map((seg, i) => (
        <RimWall key={i} seg={seg} index={i} light={light} />
      ))}
    </>
  );
}

const RIM_CORE =
  "linear-gradient(180deg, #f1efe9 0%, #e4e0d6 45%, #dcd7cc 55%, #ebe8e1 100%)";
const RIM_CHIP_CORE =
  "linear-gradient(180deg, #ebe6da 0%, #d9d2c2 50%, #e6e0d3 100%)";

function RimWall({
  seg,
  index,
  light,
}: {
  seg: RimSegment;
  index: number;
  light: MotionValue<RimLight[]>;
}) {
  const t = CARD_THICKNESS;
  const len = Math.hypot(seg.bx - seg.ax, seg.by - seg.ay) + 0.6;
  const angle = Math.atan2(seg.by - seg.ay, seg.bx - seg.ax);
  const dark = useTransform(light, (l) => l[index]?.wallDark ?? 0);
  const lit = useTransform(light, (l) => l[index]?.wallLit ?? 0);

  return (
    <div
      aria-hidden="true"
      className="absolute overflow-hidden"
      style={{
        backgroundImage: seg.chip ? RIM_CHIP_CORE : RIM_CORE,
        height: t,
        left: (seg.ax + seg.bx) / 2 - len / 2,
        top: (seg.ay + seg.by) / 2 - t / 2,
        transform: `rotateZ(${angle}rad) rotateX(90deg)`,
        width: len,
      }}
    >
      <motion.div className="absolute inset-0 bg-black" style={{ opacity: dark }} />
      <motion.div className="absolute inset-0 bg-white" style={{ opacity: lit }} />
    </div>
  );
}

/**
 * The lip of each face along the worn outline. Clean cuts get a hairline
 * bevel; chips expose rough paper core where the coating broke away. Both
 * light from their real normals, so a chip turned to the light flashes.
 */
function FaceRim({
  rim,
  light,
  height,
  back = false,
}: {
  rim: RimSegment[];
  light: MotionValue<RimLight[]>;
  height: number;
  back?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[6]"
      width={CARD_W}
      height={height}
      viewBox={`0 0 ${CARD_W} ${height}`}
    >
      {rim.map((seg, i) => (
        <FaceRimRun key={i} seg={seg} index={i} light={light} back={back} />
      ))}
    </svg>
  );
}

function FaceRimRun({
  seg,
  index,
  light,
  back,
}: {
  seg: RimSegment;
  index: number;
  light: MotionValue<RimLight[]>;
  back: boolean;
}) {
  const dark = useTransform(light, (l) => (back ? l[index]?.backDark : l[index]?.frontDark) ?? 0);
  const lit = useTransform(light, (l) => (back ? l[index]?.backLit : l[index]?.frontLit) ?? 0);
  // The back face is the front turned over: mirror the run horizontally.
  const x1 = back ? CARD_W - seg.ax : seg.ax;
  const x2 = back ? CARD_W - seg.bx : seg.bx;
  // Centred on the clip line, so only the inner half shows.
  const width = seg.chip ? 4.2 : 2.4;
  const line = { x1, x2, y1: seg.ay, y2: seg.by, strokeLinecap: "round" as const };

  return (
    <g>
      {seg.chip && (
        <>
          <line {...line} stroke="rgba(214,204,186,0.95)" strokeWidth={width} />
          <line {...line} stroke="rgba(90,75,55,0.3)" strokeWidth={0.9} />
        </>
      )}
      <motion.line {...line} stroke="#000" strokeWidth={width} style={{ opacity: dark }} />
      <motion.line {...line} stroke="#fff" strokeWidth={width} style={{ opacity: lit }} />
    </g>
  );
}

function useHoloLight(
  sx: MotionValue<number>,
  sy: MotionValue<number>,
  holo: {
    foilBase: number;
    foilTilt: number;
    tiltMax: number;
  },
): HoloLight {
  // Face normal after the tilt (rotateX then rotateY, small angles are fine
  // but we keep the trig): n = (sin b, -sin a, cos a cos b).
  const normal = useTransform([sx, sy], ([x, y]) => {
    const b = (((x as number) * holo.tiltMax) * Math.PI) / 180;
    const a = ((-(y as number) * holo.tiltMax) * Math.PI) / 180;
    return [Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)];
  });

  // Lambert diffuse, relative to how the card is lit lying flat.
  const diffuse = useTransform(normal, (n) => {
    const [nx, ny, nz] = n as number[];
    return nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] - LIGHT[2];
  });
  const shadeDark = useTransform(diffuse, (d) => clamp(-d * 1.15, 0, 0.16));
  const shadeLight = useTransform(diffuse, (d) => clamp(d * 0.9, 0, 0.12));

  // Specular: the hotspot sits where the gloss mirrors the light into the
  // eye. Turning the face toward the light pulls it in from the corner and
  // brightens it; turning away pushes it off the edge.
  const SPEC_TRAVEL = 170;
  const specX = useTransform(normal, (n) => 50 + (HALF[0] - (n as number[])[0]) * SPEC_TRAVEL);
  const specY = useTransform(normal, (n) => 50 + (HALF[1] - (n as number[])[1]) * SPEC_TRAVEL);
  const specMirroredX = useTransform(specX, (v) => 100 - v);
  const specOpacity = useTransform(normal, (n) => {
    const [nx, ny] = n as number[];
    const miss = Math.hypot(HALF[0] - nx, HALF[1] - ny);
    const align = clamp(1 - miss / 0.42, 0, 1);
    return 0.28 + Math.pow(align, 1.6) * 0.72;
  });

  // Environment reflection and foil travel further than the tilt so small
  // movements still sweep across the print.
  const ex = useTransform(sx, (v) => 50 - v * 70);
  const ey = useTransform(sy, (v) => 50 - v * 30);
  const fx = useTransform(sx, (v) => 50 - v * 60);
  const fy = useTransform(sy, (v) => 50 - v * 45);
  const fxMirrored = useTransform(fx, (v) => 100 - v);
  const magnitude = useTransform([sx, sy], ([x, y]) =>
    Math.min(1, Math.hypot(x as number, y as number)),
  );

  const foilOpacity = useTransform(
    magnitude,
    (m) => holo.foilBase + m * holo.foilTilt,
  );
  const foilMultiplyOpacity = useTransform(foilOpacity, (o) => o * 0.3);

  return {
    envPos: useMotionTemplate`${ex}% ${ey}%`,
    foilMultiplyOpacity,
    foilOpacity,
    foilPos: useMotionTemplate`${fx}% ${fy}%`,
    foilPosMirrored: useMotionTemplate`${fxMirrored}% ${fy}%`,
    shadeDark,
    shadeLight,
    spec: useMotionTemplate`radial-gradient(ellipse 34% 26% at ${specX}% ${specY}%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.35) 32%, rgba(255,255,255,0) 72%)`,
    specMirrored: useMotionTemplate`radial-gradient(ellipse 60% 48% at ${specMirroredX}% ${specY}%, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 70%)`,
    specOpacity,
    specX,
    specY,
  };
}

/** Diffuse shading shared by both faces. */
function DiffuseShade({ light, strength = 1 }: { light: HoloLight; strength?: number }) {
  const dark = useTransform(light.shadeDark, (v) => v * strength);
  const bright = useTransform(light.shadeLight, (v) => v * strength);

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] bg-black"
        style={{ opacity: dark }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] bg-white"
        style={{ mixBlendMode: "soft-light", opacity: bright }}
      />
    </>
  );
}

/**
 * Edge wear: handled prints darken slightly toward the edges. The lit rim
 * itself follows the worn outline (see FaceRim), not this rectangle.
 */
function EdgeWear({ matte = false }: { matte?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5]"
      style={{
        borderRadius: CARD_RADIUS,
        boxShadow: [
          `inset 0 0 ${matte ? 22 : 16}px rgba(120,100,70,${matte ? 0.16 : 0.1})`,
        ].join(", "),
      }}
    />
  );
}

/**
 * Creases: a bent print cracks along a line. On gloss the crack shows the
 * white paper underneath and catches light; on matte it's a soft dent.
 */
function Creases({
  creases,
  height,
  gloss,
  highlight,
}: {
  creases: Crease[];
  height: number;
  gloss: boolean;
  highlight: MotionValue<number>;
}) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5]"
      width={CARD_W}
      height={height}
      viewBox={`0 0 ${CARD_W} ${height}`}
    >
      {creases.map((crease, i) => (
        <g key={i} fill="none" strokeLinecap="round">
          <path
            d={crease.d}
            stroke={gloss ? "rgba(0,0,0,0.34)" : "rgba(60,50,35,0.28)"}
            strokeWidth={gloss ? 1.4 : 1.7}
            transform="translate(0.7 0.7)"
          />
          <motion.path
            d={crease.d}
            stroke="#fff"
            strokeWidth={gloss ? 1.1 : 1.1}
            style={{ opacity: highlight }}
          />
        </g>
      ))}
    </svg>
  );
}

/** Everything that makes the front read as glossy photo paper. */
function GlossyLight({
  light,
  creases,
  height,
}: {
  light: HoloLight;
  creases: Crease[];
  height: number;
}) {
  const creaseHighlight = useTransform(light.specOpacity, (o) => 0.6 + o * 0.4);

  return (
    <>
      <DiffuseShade light={light} />
      {/* Foil tint — multiply so it also reads on the white border */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: HOLO_FOIL,
          backgroundPosition: light.foilPos,
          backgroundSize: "300% 300%",
          mixBlendMode: "multiply",
          opacity: light.foilMultiplyOpacity,
        }}
      />
      {/* Foil shine — screen lights up the photo with spectral streaks */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: HOLO_FOIL,
          backgroundPosition: light.foilPos,
          backgroundSize: "300% 300%",
          mixBlendMode: "screen",
          opacity: light.foilOpacity,
        }}
      />
      {/* Room reflection sliding across the coating */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: ENV_SWEEP,
          backgroundPosition: light.envPos,
          backgroundSize: "260% 260%",
          mixBlendMode: "screen",
        }}
      />
      {/* Specular hotspot from the key light */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: light.spec,
          mixBlendMode: "screen",
          opacity: light.specOpacity,
        }}
      />
      <Creases
        creases={creases}
        height={height}
        gloss
        highlight={creaseHighlight}
      />
      <EdgeWear />
    </>
  );
}

/** The back is matte: diffuse light and a broad, dull sheen — no hotspot. */
function MatteLight({
  light,
  creases,
  height,
}: {
  light: HoloLight;
  creases: Crease[];
  height: number;
}) {
  const sheen = useTransform(light.specOpacity, (o) => o * 0.35);
  const creaseHighlight = useTransform(light.specOpacity, (o) => 0.35 + o * 0.35);

  return (
    <>
      <DiffuseShade light={light} strength={1.25} />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: light.specMirrored,
          mixBlendMode: "soft-light",
          opacity: sheen,
        }}
      />
      <Creases
        creases={creases}
        height={height}
        gloss={false}
        highlight={creaseHighlight}
      />
      <EdgeWear matte />
    </>
  );
}

function locationParts(location: string) {
  return location
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** "Kasarani Indoor Arena, Nairobi, KE" → "Nairobi": the stamp is tiny. */
function stampPlace(location: string) {
  const parts = locationParts(location);
  return parts.length >= 3 ? parts[parts.length - 2] : (parts[0] ?? "");
}

/** "Kasarani Indoor Arena, Nairobi, KE" → "Nairobi, KE": a postmark names the town. */
function postmarkPlace(location: string) {
  const parts = locationParts(location);
  return (parts.length >= 3 ? parts.slice(-2) : parts).join(", ");
}

function stampLabel(meta: Required<PhotoMeta>) {
  const place = stampPlace(meta.location).toUpperCase();
  const year = meta.date.match(/\d{4}/)?.[0] ?? "";

  return { place, year };
}

/**
 * Small holographic stamp on the back, perforated like a postage stamp.
 * It's the only shiny thing on the matte side, so it catches the light
 * whenever the card is tilted.
 */
/** Stamp design size (card units) before scaling; perforations sit on 8px. */
const STAMP_W = 80;
const STAMP_H = 96;
/** Size of the folded-over (dog-eared) bottom-left corner. */
const STAMP_FOLD = 22;

function postmarkDate(date: string) {
  const match = date.match(/([A-Za-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})/);

  if (!match) {
    return date.toUpperCase();
  }

  return `${match[2]} ${match[1].toUpperCase()} ${match[3].slice(2)}`;
}

/**
 * A weathered holographic postage stamp stuck on the back of the print:
 * perforated paper with a printed frame, faded foil, a crease, a
 * dog-eared corner folded over to show its gummed back, and a postmark
 * inked across it onto the card.
 */
function HoloStamp({
  meta,
  light,
}: {
  meta: Required<PhotoMeta>;
  light?: HoloLight;
}) {
  const { place, year } = stampLabel(meta);
  const f = STAMP_FOLD;

  return (
    <div
      aria-hidden="true"
      className="absolute right-5 top-5"
      style={{
        height: STAMP_H,
        // Grows from its top-right corner so it stays tucked in the corner.
        transform: "rotate(3deg) scale(1.95)",
        transformOrigin: "top right",
        width: STAMP_W,
      }}
    >
      {/* Stamp paper + fold, lifted slightly off the card */}
      <div
        className="absolute inset-0"
        style={{ filter: "drop-shadow(0.5px 1px 1px rgba(40,30,20,0.22))" }}
      >
        <div
          className="absolute inset-0"
          style={{
            // Perforations: a grid of holes, of which only the edge row
            // shows around the printed panel.
            background:
              "radial-gradient(circle at 4px 4px, transparent 2.4px, #f6f3ec 2.9px) -4px -4px / 8px 8px",
            clipPath: `polygon(0 0, 100% 0, 100% 100%, ${f}px 100%, 0 calc(100% - ${f}px))`,
          }}
        >
          <div className="absolute inset-[6px] overflow-hidden rounded-[1px]">
            {/* Faded foil — the ink has lost some of its punch */}
            <motion.div
              className="absolute inset-0"
              style={{
                backgroundColor: "#dcdce4",
                backgroundImage: `${HOLO_LINES}, ${STAMP_FOIL}`,
                backgroundPosition: light?.foilPosMirrored ?? "50% 50%",
                backgroundSize: "100% 100%, 260% 260%",
                filter: "saturate(0.78) sepia(0.14)",
              }}
            />
            {light ? (
              <motion.div
                className="absolute inset-0"
                style={{
                  backgroundImage: light.specMirrored,
                  mixBlendMode: "overlay",
                  opacity: light.specOpacity,
                }}
              />
            ) : null}
            {/* Printed frame line */}
            <div className="absolute inset-[3px] border-[0.75px] border-black/30" />
            <div className="relative flex h-full flex-col items-center justify-between py-2.5 text-black/70">
              <StampStar />
              <div className="flex w-full flex-col items-center px-1">
                <span className="w-full truncate text-center font-montreal text-[8.5px] font-medium leading-[11px] tracking-[0.08em]">
                  {place}
                </span>
                <span className="font-montreal text-[8.5px] font-medium leading-[11px] tracking-[0.08em]">
                  {year}
                </span>
              </div>
            </div>
          </div>
          {/* A crease across the stamp from being handled */}
          <svg
            className="absolute inset-0"
            width={STAMP_W}
            height={STAMP_H}
            viewBox={`0 0 ${STAMP_W} ${STAMP_H}`}
          >
            <path
              d="M58 0 Q52 30 66 96"
              fill="none"
              stroke="rgba(60,45,25,0.22)"
              strokeWidth="0.9"
              transform="translate(0.5 0.4)"
            />
            <path d="M58 0 Q52 30 66 96" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
          </svg>
        </div>

        {/* Shadow the folded flap casts onto the stamp */}
        <div
          className="absolute left-0"
          style={{
            background: "rgba(40,30,20,0.32)",
            clipPath: "polygon(0 0, 100% 100%, 100% 0)",
            filter: "blur(1.2px)",
            height: f,
            top: STAMP_H - f,
            transform: "translate(1.6px, 1.4px)",
            width: f,
          }}
        />
        {/* The folded corner: the stamp's gummed back, darker where it
            bends along the fold, catching light toward its tip. */}
        <div
          className="absolute left-0"
          style={{
            background:
              "linear-gradient(to top right, #bfb59c 0%, #ddd4bf 18%, #ece5d4 55%, #f6f2e8 100%)",
            clipPath: "polygon(0 0, 100% 100%, 100% 0)",
            height: f,
            top: STAMP_H - f,
            width: f,
          }}
        />
      </div>

      <Postmark
        place={postmarkPlace(meta.location)}
        date={postmarkDate(meta.date)}
      />
    </div>
  );
}

/**
 * A round cancellation mark with wavy lines, inked half on the stamp and
 * half on the card, with the same ink skips as the handwriting.
 */
function Postmark({ place, date }: { place: string; date: string }) {
  const id = `postmark-${useId().replace(/:/g, "")}`;
  const ink = "rgba(26,30,58,0.62)";

  return (
    <svg
      className="pointer-events-none absolute"
      width={116}
      height={64}
      viewBox="0 0 116 64"
      style={{
        left: -66,
        maskImage: INK_SKIP_MASK,
        mixBlendMode: "multiply",
        top: 24,
        transform: "rotate(-9deg)",
        WebkitMaskImage: INK_SKIP_MASK,
      }}
    >
      <defs>
        <path id={id} d="M 59 32 A 23 23 0 1 1 105 32 A 23 23 0 1 1 59 32" />
      </defs>
      {/* Wavy cancel lines running off onto the card */}
      {[18, 26, 34, 42].map((y) => (
        <path
          key={y}
          d={`M2 ${y} q6 -3 12 0 t12 0 t12 0 t12 0 t10 0`}
          fill="none"
          stroke={ink}
          strokeWidth="1.1"
        />
      ))}
      <circle cx="82" cy="32" r="27" fill="none" stroke={ink} strokeWidth="1.3" />
      <circle cx="82" cy="32" r="16" fill="none" stroke={ink} strokeWidth="0.9" />
      <text
        fill={ink}
        fontFamily="ui-monospace, monospace"
        fontSize="6.4"
        letterSpacing="1.4"
      >
        <textPath href={`#${id}`} startOffset="2%">
          {place.toUpperCase()}
        </textPath>
      </text>
      <text
        x="82"
        y="34.5"
        fill={ink}
        fontFamily="ui-monospace, monospace"
        fontSize="6.2"
        textAnchor="middle"
      >
        {date}
      </text>
    </svg>
  );
}

function StampStar() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0c.5 4.6 2.9 7 7.5 8-4.6 1-7 3.4-7.5 8-.5-4.6-2.9-7-7.5-8C5.1 7 7.5 4.6 8 0Z" />
    </svg>
  );
}

function OutgoingCard({
  slide,
  metaFontScale,
  padBoost,
  cardH,
  fromCardH,
}: {
  slide: SlideState;
  metaFontScale: number;
  padBoost: number;
  cardH: number;
  fromCardH: number;
}) {
  const meta = { ...DEFAULT_META, ...slide.from.meta };
  const wear = useMemo(
    () => makeWear(slide.from.id, CARD_W, fromCardH),
    [fromCardH, slide.from.id],
  );

  return (
    <div
      className="pointer-events-none absolute inset-x-0 select-none"
      style={{
        filter: slide.blur > 0.2 ? `blur(${slide.blur}px)` : undefined,
        // Centred on the incoming card, which may be taller or shorter.
        height: fromCardH,
        top: (cardH - fromCardH) / 2,
        transform: `translateX(${slide.front}px)`,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-[3px]"
        style={{ borderRadius: CARD_RADIUS, boxShadow: CARD_SHADOW }}
      />
      <div
        className={`absolute inset-0 isolate overflow-hidden ${
          slide.fromBack ? "bg-lightgrey" : "bg-fullwhite"
        }`}
        style={{ clipPath: slide.fromBack ? wear.back : wear.front }}
      >
        {slide.fromBack ? (
          <>
            <PaperGrain opacity={0.2} frequency={0.6} />
            <NoteFace
              note={meta.note}
              signature={meta.signature}
              shadow={0}
              stamp={<HoloStamp meta={meta} />}
            />
            <EdgeWear matte />
          </>
        ) : (
          <>
            <PaperGrain opacity={0.08} frequency={1.1} />
            <PhotoFace
              photo={slide.from}
              meta={meta}
              shadow={0}
              metaFontScale={metaFontScale}
              padMax={CARD_IMAGE_PAD * padBoost}
            />
            <EdgeWear />
          </>
        )}
      </div>
    </div>
  );
}

function PhotoFace({
  photo,
  meta,
  shadow,
  metaFontScale,
  hideImage = false,
  contentIntro = 1,
  padMin = CARD_IMAGE_PAD_MIN,
  padMax = CARD_IMAGE_PAD,
  gapMax = CARD_IMAGE_GAP,
  metaRevealStart = 0.22,
  metaRevealRange = 0.5,
}: {
  photo: PostcardProps["photo"];
  meta: Required<PhotoMeta>;
  shadow: number;
  metaFontScale: number;
  hideImage?: boolean;
  contentIntro?: number;
  padMin?: number;
  padMax?: number;
  gapMax?: number;
  metaRevealStart?: number;
  metaRevealRange?: number;
}) {
  const pad =
    (padMin ?? CARD_IMAGE_PAD_MIN) +
    ((padMax ?? CARD_IMAGE_PAD) - (padMin ?? CARD_IMAGE_PAD_MIN)) *
      easeOutQuart(contentIntro);
  const gap = (gapMax ?? CARD_IMAGE_GAP) * easeOutQuart(contentIntro);
  const metaReveal = clamp(
    (contentIntro - (metaRevealStart ?? 0.22)) /
      (metaRevealRange ?? 0.5),
    0,
    1,
  );

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-black"
        style={{ opacity: shadow }}
      />
      <div
        className="flex h-full w-full flex-col bg-fullwhite"
        style={{ gap, padding: pad }}
      >
        <div
          className="relative shrink-0 overflow-hidden"
          style={{
            // From the finished frame, so the shape holds while it grows in.
            height: photoWindowHeight(photo.orientation, padMax),
            borderRadius: PHOTO_RADIUS,
          }}
        >
          {hideImage ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-transparent"
            />
          ) : (
            <Image
              src={photo.imageSrc}
              alt={photo.alt ?? "Postcard photo"}
              fill
              draggable={false}
              className="pointer-events-none select-none object-cover"
              sizes={`${Math.round(CARD_W * DESKTOP_CARD_SCALE)}px`}
            />
          )}
        </div>
        <div
          className="flex items-start gap-[7px] self-stretch"
          style={{
            opacity: metaReveal,
            transform: `translateY(${(1 - metaReveal) * -14}px)`,
          }}
        >
          {/* The left column takes whatever the fixed right one leaves, so
              a long location has room before it has to shrink. */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <InfoRow
              icon={<CameraIcon />}
              value={meta.camera}
              fontScale={metaFontScale}
            />
            <InfoRow
              icon={<FocalLengthIcon />}
              value={meta.focalLength}
              fontScale={metaFontScale}
            />
            <InfoRow
              icon={<LocationIcon />}
              value={meta.location}
              fontScale={metaFontScale}
              fit
            />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <InfoRow
              icon={<ApertureIcon />}
              value={meta.aperture}
              fontScale={metaFontScale}
              fixed
            />
            <InfoRow
              icon={<CalendarIcon />}
              value={meta.date}
              fontScale={metaFontScale}
              fixed
            />
            <InfoRow
              icon={<ShutterIcon />}
              value={meta.shutter}
              fontScale={metaFontScale}
              fixed
            />
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Handwriting pressed into the paper. Two stacked copies of the text: the
 * groove the pen left (shadow on the upper-left wall, light catching the
 * lower-right lip, for a light from the top left) and the ink itself,
 * multiplied into the paper with flecks where the ink skipped.
 */
function InkText({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`${handwriting.className} relative block ${className}`}>
      <span
        className="block"
        style={{
          color: "transparent",
          textShadow:
            "-0.5px -0.6px 0 rgba(70,60,40,0.2), 0.6px 0.8px 0.2px rgba(255,255,255,0.9)",
        }}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 block"
        style={{
          backgroundClip: "text",
          backgroundImage: INK_GRADIENT,
          color: "transparent",
          filter: "blur(0.15px)",
          maskImage: INK_SKIP_MASK,
          mixBlendMode: "multiply",
          opacity: 0.9,
          WebkitBackgroundClip: "text",
          WebkitMaskImage: INK_SKIP_MASK,
        }}
      >
        {children}
      </span>
    </span>
  );
}

function NoteFace({
  note,
  signature,
  shadow,
  stamp,
}: {
  note: string;
  signature: string;
  shadow: number;
  stamp?: React.ReactNode;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [noteSize, setNoteSize] = useState(NOTE_SIZE);

  // A long note on a short (landscape) back would climb into the stamp, so
  // the writing gets smaller until it fits below it. Measured in card
  // units (layout ignores the card's scale), again once the font is in.
  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      const area = areaRef.current;
      const block = blockRef.current;
      const text = textRef.current;
      if (!area || !block || !text || cancelled) return;
      const style = getComputedStyle(area);
      const room =
        area.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom);
      let size = NOTE_SIZE;
      for (; size > NOTE_MIN_SIZE; size -= 1) {
        text.style.fontSize = `${size}px`;
        if (block.offsetHeight <= room) break;
      }
      text.style.fontSize = "";
      setNoteSize(size);
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      cancelled = true;
    };
  }, [note, signature]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black"
        style={{ opacity: shadow }}
      />
      <div className="relative flex h-full w-full flex-col p-6">
        {stamp}
        {/* Written along the bottom on a slight slant, like a note scribbled
            across the back of a print under the stamp, and never above it. */}
        <div
          ref={areaRef}
          className="flex min-h-0 flex-1 flex-col justify-end px-3 pb-6"
          style={{ paddingTop: STAMP_CLEARANCE }}
        >
          <div ref={blockRef} className="max-w-[84%] -rotate-[1.5deg]">
            <div ref={textRef} style={{ fontSize: noteSize }}>
              <InkText className="leading-[1.75]">{note}</InkText>
            </div>
            <div className="mt-2 pl-[52%]">
              <InkText className="text-[32px] leading-none">{signature}</InkText>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Handwriting size on the back, and the smallest a long note shrinks to. */
const NOTE_SIZE = 25;
const NOTE_MIN_SIZE = 17;
/**
 * Space at the top of the back's writing area (inside its 24px margin)
 * that the stamp and its postmark cover: they end about 215 units down.
 */
const STAMP_CLEARANCE = 192;

function InfoRow({
  icon,
  value,
  fontScale,
  fixed = false,
  fit = false,
}: {
  icon: React.ReactNode;
  value: string;
  fontScale: number;
  fixed?: boolean;
  /** Ends in "…" when it runs out of room (long locations). */
  fit?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-[7.2px] ${
        fixed ? "w-[128px]" : "w-full min-w-0"
      }`}
    >
      {icon}
      <span
        title={fit ? value : undefined}
        className={`whitespace-nowrap font-montreal font-medium text-fullgrey ${
          fit ? "min-w-0 overflow-hidden text-ellipsis" : ""
        }`}
        style={{ fontSize: 14 * fontScale, lineHeight: `${18 * fontScale}px` }}
      >
        {value}
      </span>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <g transform="matrix(1 0 0 1 0 1.742)">
        <path d="M11.413 2.141C11.413 2.141 10.051 0.000 10.051 0.000C10.051 0.000 5.949 0.000 5.949 0.000C5.949 0.000 4.587 2.141 4.587 2.141C4.587 2.141 0.000 2.141 0.000 2.141C0.000 2.141 0.000 12.516 0.000 12.516C0.000 12.516 16.000 12.516 16.000 12.516C16.000 12.516 16.000 2.141 16.000 2.141C16.000 2.141 11.413 2.141 11.413 2.141ZM6.464 0.938C6.464 0.938 9.536 0.938 9.536 0.938C9.536 0.938 10.302 2.141 10.302 2.141C10.302 2.141 5.698 2.141 5.698 2.141C5.698 2.141 6.464 0.938 6.464 0.938ZM15.063 11.578C15.063 11.578 0.938 11.578 0.938 11.578C0.938 11.578 0.938 3.078 0.938 3.078C0.938 3.078 15.063 3.078 15.063 3.078C15.063 3.078 15.063 11.578 15.063 11.578Z" fill="#6C727C" />
      </g>
      <g transform="matrix(1 0 0 1 4.641 5.711)">
        <path d="M3.359 0.000C1.507 0.000 0.000 1.507 0.000 3.359C0.000 5.212 1.507 6.719 3.359 6.719C5.212 6.719 6.719 5.212 6.719 3.359C6.719 1.507 5.212 0.000 3.359 0.000ZM3.359 5.781C2.024 5.781 0.938 4.695 0.938 3.359C0.938 2.024 2.024 0.938 3.359 0.938C4.695 0.938 5.781 2.024 5.781 3.359C5.781 4.695 4.695 5.781 3.359 5.781Z" fill="#6C727C" />
      </g>
      <g transform="matrix(1 0 0 1 13.133 5.703)">
        <path d="M0.000 0.000C0.000 0.000 0.953 0.000 0.953 0.000C0.953 0.000 0.953 0.953 0.953 0.953C0.953 0.953 0.000 0.953 0.000 0.953C0.000 0.953 0.000 0.000 0.000 0.000Z" fill="#6C727C" />
      </g>
    </svg>
  );
}

function FocalLengthIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <g transform="matrix(0 1 -1 0 16 0)">
        <path d="M0.000 0.000C0.000 0.000 0.000 16.000 0.000 16.000C0.000 16.000 16.000 16.000 16.000 16.000C16.000 16.000 16.000 0.000 16.000 0.000C16.000 0.000 0.000 0.000 0.000 0.000ZM15.063 0.980C15.063 0.980 15.063 1.889 15.063 1.889C15.063 1.889 0.938 1.889 0.938 1.889C0.938 1.889 0.938 0.980 0.938 0.980C0.938 0.980 15.063 0.980 15.063 0.980ZM6.766 15.063C6.958 14.568 7.439 14.216 8.000 14.216C8.561 14.216 9.042 14.568 9.234 15.063C9.234 15.063 6.766 15.063 6.766 15.063ZM10.210 15.063C9.990 14.044 9.083 13.279 8.000 13.279C6.917 13.279 6.010 14.044 5.790 15.063C5.790 15.063 0.938 15.063 0.938 15.063C0.938 15.063 0.938 2.827 0.938 2.827C0.938 2.827 15.063 2.827 15.063 2.827C15.063 2.827 15.063 15.063 15.063 15.063C15.063 15.063 10.210 15.063 10.210 15.063Z" fill="#6C727C" />
        <path transform="matrix(1 0 0 1 6.261 3.636)" d="M2.814 2.401C2.814 2.401 3.477 1.739 3.477 1.739C3.477 1.739 1.739 0.000 1.739 0.000C1.739 0.000 0.000 1.739 0.000 1.739C0.000 1.739 0.663 2.401 0.663 2.401C0.663 2.401 1.270 1.795 1.270 1.795C1.270 1.795 1.270 6.991 1.270 6.991C1.270 6.991 0.663 6.384 0.663 6.384C0.663 6.384 0.000 7.047 0.000 7.047C0.000 7.047 1.739 8.786 1.739 8.786C1.739 8.786 3.477 7.047 3.477 7.047C3.477 7.047 2.814 6.384 2.814 6.384C2.814 6.384 2.207 6.991 2.207 6.991C2.207 6.991 2.207 1.795 2.207 1.795C2.207 1.795 2.814 2.401 2.814 2.401Z" fill="#6C727C" />
      </g>
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <g transform="matrix(1 0 0 1 2.205 0)">
        <path d="M5.795 0.000C2.599 0.000 0.000 2.599 0.000 5.795C0.000 9.760 5.186 15.581 5.406 15.827C5.614 16.058 5.976 16.057 6.183 15.827C6.404 15.581 11.589 9.760 11.589 5.795C11.589 2.599 8.990 0.000 5.795 0.000ZM5.795 14.679C4.049 12.606 1.043 8.516 1.043 5.795C1.043 3.175 3.175 1.043 5.795 1.043C8.414 1.043 10.546 3.175 10.546 5.795C10.546 8.516 7.540 12.605 5.795 14.679Z" fill="#6C727C" />
      </g>
      <g transform="matrix(1 0 0 1 5.085 2.879)">
        <path d="M2.915 0.000C1.308 0.000 0.000 1.308 0.000 2.915C0.000 4.523 1.308 5.831 2.915 5.831C4.523 5.831 5.831 4.523 5.831 2.915C5.831 1.308 4.523 0.000 2.915 0.000ZM2.915 4.787C1.883 4.787 1.044 3.948 1.044 2.915C1.044 1.883 1.883 1.043 2.915 1.043C3.948 1.043 4.787 1.883 4.787 2.915C4.787 3.948 3.948 4.787 2.915 4.787Z" fill="#6C727C" />
      </g>
    </svg>
  );
}

function ApertureIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <path d="M8.000 0.000C3.589 0.000 0.000 3.589 0.000 8.000C0.000 12.411 3.589 16.000 8.000 16.000C12.411 16.000 16.000 12.411 16.000 8.000C16.000 3.589 12.411 0.000 8.000 0.000ZM8.000 0.938C9.315 0.938 10.546 1.299 11.602 1.927C11.602 1.927 5.511 6.353 5.511 6.353C5.511 6.353 4.128 2.097 4.128 2.097C5.240 1.364 6.571 0.938 8.000 0.938ZM8.001 5.702C8.001 5.702 10.185 7.289 10.185 7.289C10.185 7.289 9.350 9.858 9.350 9.858C9.350 9.858 6.650 9.858 6.650 9.858C6.650 9.858 5.815 7.290 5.815 7.290C5.815 7.290 8.001 5.702 8.001 5.702ZM0.938 8.000C0.938 5.891 1.867 3.995 3.338 2.700C3.338 2.700 5.664 9.858 5.664 9.858C5.664 9.858 1.186 9.858 1.186 9.858C1.024 9.266 0.938 8.643 0.938 8.000ZM7.662 15.054C4.906 14.924 2.558 13.206 1.515 10.796C1.515 10.796 9.046 10.796 9.046 10.796C9.046 10.796 7.662 15.054 7.662 15.054ZM8.655 15.032C8.655 15.032 10.983 7.868 10.983 7.868C10.983 7.868 14.605 10.500 14.605 10.500C13.667 12.969 11.384 14.780 8.655 15.032ZM8.798 5.123C8.798 5.123 12.417 2.494 12.417 2.494C14.029 3.789 15.063 5.776 15.063 8.000C15.063 8.532 15.003 9.050 14.891 9.549C14.891 9.549 8.798 5.123 8.798 5.123Z" fill="#6C727C" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <path d="M15.375 12.250C14.341 12.250 13.500 11.409 13.500 10.375C13.500 10.375 13.500 1.875 13.500 1.875C13.500 1.530 13.220 1.250 12.875 1.250C12.875 1.250 11.000 1.250 11.000 1.250C11.000 1.250 11.000 0.625 11.000 0.625C11.000 0.280 10.720 0.000 10.375 0.000C10.030 0.000 9.750 0.280 9.750 0.625C9.750 0.625 9.750 1.250 9.750 1.250C9.750 1.250 3.750 1.250 3.750 1.250C3.750 1.250 3.750 0.625 3.750 0.625C3.750 0.280 3.470 0.000 3.125 0.000C2.780 0.000 2.500 0.280 2.500 0.625C2.500 0.625 2.500 1.250 2.500 1.250C2.500 1.250 0.625 1.250 0.625 1.250C0.280 1.250 0.000 1.530 0.000 1.875C0.000 1.875 0.000 15.375 0.000 15.375C0.000 15.720 0.280 16.000 0.625 16.000C0.625 16.000 12.875 16.000 12.875 16.000C13.220 16.000 13.500 15.720 13.500 15.375C13.500 15.375 13.500 13.500 13.500 13.500C13.500 13.500 15.375 13.500 15.375 13.500C15.720 13.500 16.000 13.220 16.000 12.875C16.000 12.530 15.720 12.250 15.375 12.250ZM3.125 12.250C2.091 12.250 1.250 11.409 1.250 10.375C1.250 10.375 1.250 6.250 1.250 6.250C1.250 6.250 12.250 6.250 12.250 6.250C12.250 6.250 12.250 10.375 12.250 10.375C12.250 11.078 12.483 11.727 12.876 12.250C12.876 12.250 3.125 12.250 3.125 12.250ZM2.500 2.500C2.500 2.500 2.500 3.125 2.500 3.125C2.500 3.470 2.780 3.750 3.125 3.750C3.470 3.750 3.750 3.470 3.750 3.125C3.750 3.125 3.750 2.500 3.750 2.500C3.750 2.500 9.750 2.500 9.750 2.500C9.750 2.500 9.750 3.125 9.750 3.125C9.750 3.470 10.030 3.750 10.375 3.750C10.720 3.750 11.000 3.470 11.000 3.125C11.000 3.125 11.000 2.500 11.000 2.500C11.000 2.500 12.250 2.500 12.250 2.500C12.250 2.500 12.250 5.000 12.250 5.000C12.250 5.000 1.250 5.000 1.250 5.000C1.250 5.000 1.250 2.500 1.250 2.500C1.250 2.500 2.500 2.500 2.500 2.500ZM12.250 14.750C12.250 14.750 1.250 14.750 1.250 14.750C1.250 14.750 1.250 12.873 1.250 12.873C1.773 13.267 2.422 13.500 3.125 13.500C3.125 13.500 12.250 13.500 12.250 13.500C12.250 13.500 12.250 14.750 12.250 14.750Z" fill="#6C727C" />
    </svg>
  );
}

function ShutterIcon() {
  return (
    <svg viewBox="0 0 12.13 16" width="13" height="16" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
      <path d="M11.585 14.902C11.585 14.902 10.644 14.902 10.644 14.902C10.644 14.902 10.644 13.216 10.644 13.216C10.644 11.510 9.708 9.942 8.008 8.800C7.797 8.658 7.665 8.352 7.665 8.000C7.665 7.648 7.797 7.342 8.008 7.200C9.708 6.058 10.644 4.490 10.644 2.784C10.644 2.784 10.644 1.098 10.644 1.098C10.644 1.098 11.585 1.098 11.585 1.098C11.888 1.098 12.134 0.852 12.134 0.549C12.134 0.246 11.888 0.000 11.585 0.000C11.585 0.000 0.549 0.000 0.549 0.000C0.246 0.000 0.000 0.246 0.000 0.549C0.000 0.852 0.246 1.098 0.549 1.098C0.549 1.098 1.490 1.098 1.490 1.098C1.490 1.098 1.490 2.784 1.490 2.784C1.490 4.490 2.426 6.058 4.126 7.200C4.337 7.342 4.469 7.648 4.469 8.000C4.469 8.352 4.337 8.658 4.126 8.800C2.426 9.942 1.490 11.510 1.490 13.216C1.490 13.216 1.490 14.902 1.490 14.902C1.490 14.902 0.549 14.902 0.549 14.902C0.246 14.902 0.000 15.148 0.000 15.451C0.000 15.754 0.246 16.000 0.549 16.000C0.549 16.000 11.585 16.000 11.585 16.000C11.888 16.000 12.134 15.754 12.134 15.451C12.134 15.148 11.888 14.902 11.585 14.902ZM2.588 13.216C2.588 11.423 3.935 10.251 4.738 9.712C5.257 9.363 5.567 8.723 5.567 8.000C5.567 7.277 5.257 6.637 4.738 6.288C3.935 5.749 2.588 4.577 2.588 2.784C2.588 2.784 2.588 1.098 2.588 1.098C2.588 1.098 9.546 1.098 9.546 1.098C9.546 1.098 9.546 2.784 9.546 2.784C9.546 4.577 8.199 5.749 7.396 6.288C6.877 6.637 6.567 7.277 6.567 8.000C6.567 8.724 6.877 9.363 7.396 9.712C8.199 10.251 9.546 11.423 9.546 13.216C9.546 13.216 9.546 14.902 9.546 14.902C9.546 14.902 2.588 14.902 2.588 14.902C2.588 14.902 2.588 13.216 2.588 13.216Z" fill="#6C727C" />
    </svg>
  );
}
