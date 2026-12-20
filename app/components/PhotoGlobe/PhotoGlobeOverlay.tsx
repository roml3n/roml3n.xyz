"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

import type { PhotoMeta, PhotoOrientation } from "@/app/data/photos";
import {
  CARD_IMAGE_PAD,
  CARD_W,
  cardHeightFor,
  DESKTOP_CARD_SCALE,
  framePadBoostFor,
  Postcard,
  type RectSnapshot,
} from "./Postcard";
import { usePhotoGlobeMotion } from "./PhotoGlobeMotionProvider";
import {
  baseCardHeight,
  globeFaceSize,
  windowAspect,
} from "./photoGeometry";
import { PHOTO_GLOBE_EASE } from "./photoGlobeMotion.defaults";

export type { RectSnapshot };

interface Photo {
  alt?: string;
  id: string;
  imageSrc: string;
  meta?: PhotoMeta;
  orientation?: PhotoOrientation;
}

interface PhotoGlobeOverlayProps {
  photo: Photo;
  /** The globe card's on-screen box and angle when it was clicked. */
  originRect: RectSnapshot;
  originLatitude: number;
  originLongitude: number;
  /** Where the card goes back to on close (re-measured at close time). */
  returnRect: RectSnapshot | null;
  returnLatitude: number;
  returnLongitude: number;
  /** The small image the globe card is showing, already loaded. */
  thumbSrc?: string;
  closing: boolean;
  navDirection: 1 | -1 | null;
  onClose: () => void;
  onClosingComplete: () => void;
  onRevealGlobeSlot: () => void;
  onNavigate: (delta: 1 | -1) => void;
}

const BACKDROP_TAP_DISTANCE = 8;
const BACKDROP_NAV_HORIZONTAL_RATIO = 1.4;
const BACKDROP_NAV_DISTANCE = 90;
const BACKDROP_NAV_VELOCITY = 0.5;

type OverlayPhase = "opening" | "open" | "closing";

export function NavArrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 9.67 7.81"
      width="19"
      height="16"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      {direction === "left" ? (
        <path d="M4.438 7.028C4.438 7.028 3.612 7.812 3.612 7.812C3.612 7.812 0.000 3.906 0.000 3.906C0.000 3.906 3.612 0.000 3.612 0.000C3.612 0.000 4.438 0.770 4.438 0.770C4.438 0.770 2.044 3.332 2.044 3.332C2.044 3.332 9.674 3.332 9.674 3.332C9.674 3.332 9.674 4.466 9.674 4.466C9.674 4.466 2.044 4.466 2.044 4.466C2.044 4.466 4.438 7.028 4.438 7.028Z" fill="#FFFFFF" />
      ) : (
        <path d="M9.674 3.906C9.674 3.906 6.048 7.812 6.048 7.812C6.048 7.812 5.222 7.028 5.222 7.028C5.222 7.028 7.630 4.466 7.630 4.466C7.630 4.466 0.000 4.466 0.000 4.466C0.000 4.466 0.000 3.332 0.000 3.332C0.000 3.332 7.630 3.332 7.630 3.332C7.630 3.332 5.222 0.770 5.222 0.770C5.222 0.770 6.048 0.000 6.048 0.000C6.048 0.000 9.674 3.906 9.674 3.906Z" fill="#FFFFFF" />
      )}
    </svg>
  );
}

export function ArrowKeycap({ direction }: { direction: "left" | "right" }) {
  return (
    <span className="flex size-4 items-center justify-center rounded-sm border border-b-2 border-[#DDDDDD99]">
      <svg
        viewBox="0 0 9.67 7.81"
        width="10"
        height="8"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {direction === "left" ? (
          <path d="M4.438 7.028C4.438 7.028 3.612 7.812 3.612 7.812C3.612 7.812 0.000 3.906 0.000 3.906C0.000 3.906 3.612 0.000 3.612 0.000C3.612 0.000 4.438 0.770 4.438 0.770C4.438 0.770 2.044 3.332 2.044 3.332C2.044 3.332 9.674 3.332 9.674 3.332C9.674 3.332 9.674 4.466 9.674 4.466C9.674 4.466 2.044 4.466 2.044 4.466C2.044 4.466 4.438 7.028 4.438 7.028Z" fill="#FFFFFF" />
        ) : (
          <path d="M9.674 3.906C9.674 3.906 6.048 7.812 6.048 7.812C6.048 7.812 5.222 7.028 5.222 7.028C5.222 7.028 7.630 4.466 7.630 4.466C7.630 4.466 0.000 4.466 0.000 4.466C0.000 4.466 0.000 3.332 0.000 3.332C0.000 3.332 7.630 3.332 7.630 3.332C7.630 3.332 5.222 0.770 5.222 0.770C5.222 0.770 6.048 0.000 6.048 0.000C6.048 0.000 9.674 3.906 9.674 3.906Z" fill="#FFFFFF" />
        )}
      </svg>
    </span>
  );
}

const MOBILE_CARD_SCALE = 1.2;

// Every print gets the width a portrait one can fit, so a landscape print
// is the same width and just shorter, and swiping between the two shapes
// keeps one scale.
function getCenterRect(orientation: PhotoOrientation = "portrait") {
  const isMobile = window.innerWidth < 640;

  const maxHeight = window.innerHeight - 96;
  let width = Math.min(
    isMobile ? CARD_W * 0.8 : CARD_W * DESKTOP_CARD_SCALE,
    // Phones show the card 1.2x the old 55px-margin size; arrows are hidden there.
    isMobile ? (window.innerWidth - 110) * MOBILE_CARD_SCALE : window.innerWidth - 72,
    (maxHeight * CARD_W) / baseCardHeight("portrait"),
  );
  // Small cards get a taller frame (bigger caption + border), which can
  // push past the viewport; shrink to fit, twice is enough to converge.
  for (let i = 0; i < 2; i++) {
    const tall =
      (cardHeightFor(width / CARD_W, CARD_IMAGE_PAD, "portrait") * width) /
      CARD_W;

    if (tall <= maxHeight) {
      break;
    }

    width *= maxHeight / tall;
  }
  const height =
    (cardHeightFor(width / CARD_W, CARD_IMAGE_PAD, orientation) * width) /
    CARD_W;

  return {
    height,
    left: window.innerWidth / 2 - width / 2,
    top: window.innerHeight / 2 - height / 2,
    width,
  };
}

// ── The flight ───────────────────────────────────────────────────────────
//
// Opening and closing are one rigid flight of the finished card: the full
// postcard is laid out at its final size from the first frame, and a single
// transform carries it between the globe card's spot and the middle of the
// screen. Nothing re-lays-out or re-renders while it moves: every frame is
// sampled up front into Web Animations keyframes, so the browser runs it on
// the compositor and a busy main thread (mounting the card, decoding the
// photo) can't make it skip.
//
// The photo rides on top as a "cover" while the polaroid frame fades in
// around it. The cover's box morphs from the globe card's shape to
// the print's window, and the image inside is counter-scaled so the photo
// itself never stretches.

/** Screen-space perspective, close to the globe's camera. */
const PERSPECTIVE = 900;
const DEG = Math.PI / 180;
/** Keyframe sampling rate; linear between samples is invisible at this rate. */
const SAMPLE_HZ = 120;

interface FlightPose {
  /** Offset of the photo window's centre from where it rests, px. */
  x: number;
  y: number;
  /** Uniform scale of the whole card. */
  m: number;
  /** Shape of the photo window relative to the card (portrait → print). */
  bw: number;
  bh: number;
  rx: number;
  ry: number;
  rz: number;
  /** Opacity of the polaroid frame and caption. */
  card: number;
  /** Opacity of the photo cover. */
  cover: number;
}

const RESTING: FlightPose = {
  x: 0,
  y: 0,
  m: 1,
  bw: 1,
  bh: 1,
  rx: 0,
  ry: 0,
  rz: 0,
  card: 1,
  cover: 1,
};

/** Damped spring step response, 0 → 1 (overshoots when zeta < 1). */
function springAt(t: number, omega: number, zeta: number) {
  if (zeta >= 1) {
    return 1 - Math.exp(-omega * t) * (1 + omega * t);
  }

  const wd = omega * Math.sqrt(1 - zeta * zeta);

  return (
    1 -
    Math.exp(-zeta * omega * t) *
      (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t))
  );
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function smoothstep(n: number) {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * The pose that lines the photo window up with a globe card: same centre,
 * same size and the same 3D angle, recovered from its on-screen box.
 */
function poseFromGlobeCard(
  rect: RectSnapshot,
  latitude: number,
  longitude: number,
  slot: RectSnapshot,
  orientation: PhotoOrientation = "portrait",
): FlightPose {
  // The globe card face, in its own pixels (see GlobeCard).
  const { width: FACE_W, height: FACE_H } = globeFaceSize(orientation);
  const a = latitude * DEG;
  const b = longitude * DEG;
  // The card is turned rotateY(lon) rotateX(-lat), which foreshortens its
  // box; undo that to get its real on-screen scale.
  const fromHeight = rect.height / (FACE_H * Math.max(0.2, Math.cos(a)));
  const fromWidth =
    rect.width /
    (FACE_W * Math.max(0.2, Math.cos(b)) +
      FACE_H * Math.abs(Math.sin(a) * Math.sin(b)));
  const s = (fromHeight + fromWidth) / 2;
  const faceW = FACE_W * s;
  const faceH = FACE_H * s;
  const m = Math.max(faceW / slot.width, faceH / slot.height);

  return {
    x: rect.left + rect.width / 2 - (slot.left + slot.width / 2),
    y: rect.top + rect.height / 2 - (slot.top + slot.height / 2),
    m,
    bw: faceW / (m * slot.width),
    bh: faceH / (m * slot.height),
    rx: -latitude,
    ry: longitude,
    rz: 0,
    card: 0,
    cover: 1,
  };
}

interface Flight {
  duration: number;
  at: (t: number) => FlightPose;
}

/**
 * Globe → centre. Position and size ride a spring with a little overshoot,
 * so the card pops slightly past full size and settles, like a reward card
 * dropping into its slot. The angle rides a looser spring, so the card
 * swings through flat and wobbles to rest. It arcs up slightly on the way
 * and leans into its travel.
 */
function openFlight(from: FlightPose): Flight {
  const arc = Math.min(56, Math.hypot(from.x, from.y) * 0.12);
  const lean = Math.max(-5, Math.min(5, -from.x / 70));
  const pos = (t: number) => springAt(t, 15, 0.72);
  const rot = (t: number) => springAt(t, 12.5, 0.55);

  return {
    duration: 0.82,
    at: (t) => {
      const p = pos(t);
      const r = rot(t);
      const travel = Math.sin(Math.PI * clamp01(p));

      return {
        x: lerp(from.x, 0, p),
        y: lerp(from.y, 0, p) - arc * travel,
        m: lerp(from.m, 1, p),
        bw: lerp(from.bw, 1, clamp01(p)),
        bh: lerp(from.bh, 1, clamp01(p)),
        rx: lerp(from.rx, 0, r),
        ry: lerp(from.ry, 0, r),
        rz: lerp(from.rz, 0, r) + lean * travel,
        // The frame grows in around the photo once it's well under way.
        card: smoothstep((p - 0.22) / 0.5),
        cover: 1,
      };
    },
  };
}

/** Centre → globe: quicker, no overshoot; the frame folds away first. */
function closeFlight(from: FlightPose, to: FlightPose): Flight {
  const pos = (t: number) => springAt(t, 17, 1);

  return {
    duration: 0.5,
    at: (t) => {
      const p = clamp01(pos(t));

      return {
        x: lerp(from.x, to.x, p),
        y: lerp(from.y, to.y, p),
        m: lerp(from.m, to.m, p),
        bw: lerp(from.bw, to.bw, p),
        bh: lerp(from.bh, to.bh, p),
        rx: lerp(from.rx, to.rx, p),
        ry: lerp(from.ry, to.ry, p),
        rz: lerp(from.rz, to.rz, p),
        card: from.card * (1 - smoothstep(p / 0.4)),
        cover: Math.max(from.cover, smoothstep(p / 0.12)),
      };
    },
  };
}

function cardTransform(p: FlightPose) {
  return (
    `translate3d(${p.x}px, ${p.y}px, 0px) scale(${p.m}) ` +
    `perspective(${PERSPECTIVE / p.m}px) ` +
    `rotateY(${p.ry}deg) rotateX(${p.rx}deg) rotateZ(${p.rz}deg)`
  );
}

function boxTransform(p: FlightPose) {
  return `scale(${p.bw}, ${p.bh})`;
}

/** Undo the box's squash so the photo keeps its proportions (cover-fit). */
function imageTransform(p: FlightPose) {
  const c = Math.max(p.bw, p.bh);
  return `scale(${c / p.bw}, ${c / p.bh})`;
}

interface FlightTargets {
  card: HTMLElement;
  frame: HTMLElement;
  box: HTMLElement;
  image: HTMLElement;
}

function playFlight(targets: FlightTargets, flight: Flight, fill: FillMode) {
  const steps = Math.max(2, Math.ceil(flight.duration * SAMPLE_HZ));
  const poses = Array.from({ length: steps + 1 }, (_, i) =>
    flight.at((i / steps) * flight.duration),
  );
  const timing: KeyframeAnimationOptions = {
    duration: flight.duration * 1000,
    easing: "linear",
    fill,
  };

  return [
    targets.card.animate(
      poses.map((p) => ({ transform: cardTransform(p) })),
      timing,
    ),
    targets.frame.animate(
      poses.map((p) => ({ opacity: p.card })),
      timing,
    ),
    targets.box.animate(
      poses.map((p) => ({ opacity: p.cover, transform: boxTransform(p) })),
      timing,
    ),
    targets.image.animate(
      poses.map((p) => ({ transform: imageTransform(p) })),
      timing,
    ),
  ];
}

export function PhotoGlobeOverlay({
  photo,
  originRect,
  originLatitude,
  originLongitude,
  returnRect,
  returnLatitude,
  returnLongitude,
  thumbSrc,
  closing,
  navDirection,
  onClose,
  onClosingComplete,
  onRevealGlobeSlot,
  onNavigate,
}: PhotoGlobeOverlayProps) {
  const globeMotion = usePhotoGlobeMotion();
  const frameConfig = globeMotion.lightboxFrame;
  const prefersReducedMotion = useReducedMotion();

  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const backdropDrag = useRef({ active: false, startX: 0, startY: 0, t: 0 });
  const running = useRef<Animation[]>([]);
  /** The open flight and when it started, to pick up a close mid-flight. */
  const openRun = useRef<{ flight: Flight; start: number } | null>(null);
  const closeStarted = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [showingBack, setShowingBack] = useState(false);
  const handleSideChange = useCallback((back: boolean) => {
    setShowingBack(back);
  }, []);
  const [centerRect, setCenterRect] = useState<RectSnapshot | null>(null);
  const [phase, setPhase] = useState<OverlayPhase>("opening");
  /** The photo cover rides on top while flying; gone once the card is open. */
  const [coverShown, setCoverShown] = useState(true);

  const cardScale = centerRect ? centerRect.width / CARD_W : 1;
  const pad =
    frameConfig.paddingInnerMax * framePadBoostFor(cardScale) * cardScale;
  // The print's photo window, inside the card and on screen.
  const windowLocal = centerRect
    ? {
        left: pad,
        top: pad,
        width: centerRect.width - pad * 2,
        height: (centerRect.width - pad * 2) * windowAspect(photo.orientation),
      }
    : null;
  const windowOnScreen =
    centerRect && windowLocal
      ? {
          left: centerRect.left + windowLocal.left,
          top: centerRect.top + windowLocal.top,
          width: windowLocal.width,
          height: windowLocal.height,
        }
      : null;

  const targets = (): FlightTargets | null =>
    cardRef.current && frameRef.current && boxRef.current && imageRef.current
      ? {
          card: cardRef.current,
          frame: frameRef.current,
          box: boxRef.current,
          image: imageRef.current,
        }
      : null;

  const stopRunning = () => {
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
  };

  // Re-measured when a swipe lands on a photo of the other shape.
  useLayoutEffect(() => {
    setMounted(true);
    setCenterRect(getCenterRect(photo.orientation));
  }, [photo.orientation]);

  // ── Open ──────────────────────────────────────────────────────────────
  // Starts before the first paint, so the first frame already shows the card
  // sitting exactly where the globe card was.
  useLayoutEffect(() => {
    if (!windowOnScreen || openRun.current || closing) {
      return;
    }

    const els = targets();

    if (!els) {
      return;
    }

    if (prefersReducedMotion) {
      setCoverShown(false);
      setPhase("open");
      return;
    }

    const flight = openFlight(
      poseFromGlobeCard(
        originRect,
        originLatitude,
        originLongitude,
        windowOnScreen,
        photo.orientation,
      ),
    );

    openRun.current = { flight, start: performance.now() };
    running.current = playFlight(els, flight, "none");

    const [main] = running.current;

    main.finished
      .then(() => {
        if (closeStarted.current) return;
        // Same picture underneath (the card's own photo), so the cover can
        // simply fade, leaving the card's gloss and grain showing.
        const fade = els.box.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 160,
          easing: "ease-out",
          fill: "forwards",
        });
        running.current = [fade];
        return fade.finished.then(() => {
          if (closeStarted.current) return;
          setCoverShown(false);
          setPhase("open");
        });
      })
      .catch(() => undefined);
    // Runs once, when the overlay has its layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerRect]);

  // ── Close ─────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    if (!closing || closeStarted.current || !windowOnScreen) {
      return;
    }

    closeStarted.current = true;
    setPhase("closing");
    setCoverShown(true);
  }, [closing, windowOnScreen]);

  // The cover has to be in the DOM before the close flight can drive it, so
  // the flight starts on the render after `closing` mounts it.
  useLayoutEffect(() => {
    if (phase !== "closing" || !windowOnScreen) {
      return;
    }

    const els = targets();

    const finish = () => {
      onRevealGlobeSlot();
      onClosingComplete();
    };

    if (!els || prefersReducedMotion) {
      finish();
      return;
    }

    // Pick up from wherever the card is: resting, or still flying in.
    const opening = openRun.current;
    let from: FlightPose = { ...RESTING, cover: 0 };

    if (opening && running.current.length === 4) {
      const t = (performance.now() - opening.start) / 1000;
      from = t < opening.flight.duration ? opening.flight.at(t) : from;
    }

    stopRunning();

    const to = returnRect
      ? poseFromGlobeCard(
          returnRect,
          returnLatitude,
          returnLongitude,
          windowOnScreen,
          photo.orientation,
        )
      : poseFromGlobeCard(
          originRect,
          originLatitude,
          originLongitude,
          windowOnScreen,
          photo.orientation,
        );

    running.current = playFlight(els, closeFlight(from, to), "forwards");
    running.current[0].finished.then(finish).catch(() => undefined);
    // Starts once per close.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (mounted && phase === "open") {
      cardRef.current?.focus();
    }
  }, [mounted, phase]);

  useEffect(() => {
    // Lock on <html>: it owns the viewport's scrolling (see globals.css).
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;

    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (phase === "closing") {
        return;
      }

      if (event.key === "Escape") {
        onClose();
      } else if (phase === "open" && event.key === "ArrowLeft") {
        onNavigate(-1);
      } else if (phase === "open" && event.key === "ArrowRight") {
        onNavigate(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onNavigate, phase]);

  const handleBackdropPointerDown = (event: React.PointerEvent) => {
    const target = event.target as HTMLElement;

    if (cardRef.current?.contains(target) || target.closest("button")) {
      return;
    }

    backdropDrag.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      t: performance.now(),
    };
  };

  const handleBackdropPointerUp = (event: React.PointerEvent) => {
    if (!backdropDrag.current.active) {
      return;
    }

    backdropDrag.current.active = false;

    if (phase === "closing") {
      return;
    }

    const dx = event.clientX - backdropDrag.current.startX;
    const dy = event.clientY - backdropDrag.current.startY;
    const dt = Math.max(1, performance.now() - backdropDrag.current.t);
    const vx = dx / dt;
    const isHorizontal =
      Math.abs(dx) > Math.abs(dy) * BACKDROP_NAV_HORIZONTAL_RATIO;
    const passesNavThreshold =
      Math.abs(dx) > BACKDROP_NAV_DISTANCE ||
      Math.abs(vx) > BACKDROP_NAV_VELOCITY;

    if (phase === "open" && isHorizontal && passesNavThreshold) {
      onNavigate(dx < 0 ? 1 : -1);
      return;
    }

    if (Math.hypot(dx, dy) < BACKDROP_TAP_DISTANCE) {
      onClose();
    }
  };

  if (!mounted || centerRect === null || windowLocal === null) {
    return null;
  }

  const ease = [...PHOTO_GLOBE_EASE] as [number, number, number, number];
  const chromeShown = phase === "open";
  const photoSizes = `${Math.round(CARD_W * DESKTOP_CARD_SCALE)}px`;

  return createPortal(
    <div
      className="fixed inset-0 z-50 touch-none"
      onPointerDown={handleBackdropPointerDown}
      onPointerUp={handleBackdropPointerUp}
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-[rgba(5,9,15,0.28)]"
        // The blur radius stays fixed and only opacity animates, which the
        // compositor can do without re-blurring the page every frame.
        style={{
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === "closing" ? 0 : 1 }}
        transition={{
          duration: prefersReducedMotion ? 0 : phase === "closing" ? 0.3 : 0.45,
          ease,
        }}
      />

      <div
        ref={cardRef}
        role="dialog"
        aria-label={`Viewing ${photo.alt ?? "selected gallery photo"}`}
        aria-modal="true"
        tabIndex={-1}
        className="fixed z-10 outline-none focus:outline-none focus-visible:outline-none"
        onClick={(event) => {
          event.stopPropagation();
        }}
        style={{
          height: centerRect.height,
          left: centerRect.left,
          top: centerRect.top,
          width: centerRect.width,
          // Turn and scale about the photo's centre, like the globe card.
          transformOrigin: `${windowLocal.left + windowLocal.width / 2}px ${
            windowLocal.top + windowLocal.height / 2
          }px`,
        }}
      >
        <div ref={frameRef} className="absolute inset-0">
          <Postcard
            photo={photo}
            navDirection={navDirection}
            onNavigate={phase === "open" ? onNavigate : undefined}
            onSideChange={handleSideChange}
            open
            // Held still (no tilt, no flip) until it has landed.
            closing={phase !== "open"}
            scale={cardScale}
          />
        </div>

        {coverShown ? (
          <div
            ref={boxRef}
            aria-hidden
            className="pointer-events-none absolute overflow-hidden bg-[#e9e9e9]"
            style={{
              left: windowLocal.left,
              top: windowLocal.top,
              width: windowLocal.width,
              height: windowLocal.height,
              borderRadius: 3 * cardScale,
              boxShadow: "0 10px 30px rgba(0,0,0,0.16)",
            }}
          >
            <div ref={imageRef} className="absolute inset-0">
              {thumbSrc ? (
                // The globe's own small copy, already loaded: something to
                // show on the very first frame while the full one loads.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbSrc}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none object-cover"
                />
              ) : null}
              {/* Same URL as the card's own photo, so it loads once. */}
              <Image
                src={photo.imageSrc}
                alt=""
                fill
                draggable={false}
                loading="eager"
                className="pointer-events-none select-none object-cover"
                sizes={photoSizes}
              />
            </div>
          </div>
        ) : null}
      </div>

      {(["left", "right"] as const).map((side) => (
        <motion.button
          key={side}
          type="button"
          aria-label={side === "left" ? "Previous photo" : "Next photo"}
          className="fixed top-1/2 z-30 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full text-white outline-none transition-colors hover:bg-white/10 focus:outline-none focus-visible:outline-none md:flex"
          style={side === "left" ? { left: 16 } : { right: 16 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: chromeShown ? 1 : 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease }}
          onClick={(event) => {
            event.stopPropagation();
            onNavigate(side === "left" ? -1 : 1);
          }}
        >
          <NavArrow direction={side} />
        </motion.button>
      ))}

      <motion.div
        className="fixed left-0 right-0 z-30 flex flex-col items-center gap-5"
        style={{ top: centerRect.top + centerRect.height + 24 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: chromeShown ? 1 : 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-6 text-center font-montreal text-base leading-6 text-white md:text-lg"
        >
          <span className="md:hidden">
            {showingBack
              ? "Tap to flip back to the photo."
              : prefersReducedMotion
                ? "Tap to flip it over."
                : "Tilt to catch the light. Tap to flip."}
          </span>
          <span className="hidden md:inline">
            {showingBack
              ? "Click to flip back to the photo."
              : prefersReducedMotion
                ? "Click to flip it over."
                : "Move your cursor to tilt it. Click to flip it over."}
          </span>
          <span className="hidden items-center gap-1.5 md:flex">
            Hit
            <span className="flex items-center gap-1">
              <ArrowKeycap direction="left" />
              or
              <ArrowKeycap direction="right" />
            </span>
            for the next photo.
          </span>
          <span className="md:hidden">
            Swipe for more photos, tap outside to close.
          </span>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
