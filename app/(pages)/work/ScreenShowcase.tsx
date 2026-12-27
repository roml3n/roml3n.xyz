"use client";

import Image from "next/image";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { cursorLabelProps } from "@/app/components/cursor/cursorProps";
import { playSound, preloadSounds } from "@/app/components/sound/uiSound";
import { ArrowKeycap, NavArrow } from "@/app/components/PhotoGlobe/PhotoGlobeOverlay";
import { PHOTO_GLOBE_EASE } from "@/app/components/PhotoGlobe/photoGlobeMotion.defaults";
import Reveal from "@/app/components/reveal/Reveal";

/*
 * App screens laid over a soft backdrop, as in the Figma frames, where every
 * screen opens in a lightbox.
 *
 * A box is three layers: the backdrop image (exported without the phones),
 * the screens, and an inset vignette on top that softens the screens into the
 * backdrop. Every size is given in the Figma frame's pixels and converted to
 * percentages and container units, so the whole box scales as one picture.
 *
 * The lightbox lifts the clicked screen out of its box and grows it to the
 * middle of the screen; the arrows (and arrow keys) step through the other
 * screens in the same box. A box with one screen has nothing to step to, so
 * it shows no arrows.
 */

export type Screen = {
  src: string;
  alt: string;
  /** The image's own size, for the lightbox. */
  width: number;
  height: number;
  /** Placement in the box, in Figma pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius in Figma pixels; [top, bottom] when they differ. */
  radius: number | [number, number];
  /** Drop shadow in Figma pixels: x, y, blur, colour. */
  shadow: [number, number, number, string];
  /** Where to anchor a screen that is cropped to fit its slot. */
  position?: "top" | "bottom";
  /** false for a picture that only decorates its box: no lightbox. */
  interactive?: boolean;
  /** Corner radius in the lightbox, in CSS pixels. Phone screens leave it
   *  out and get a radius in proportion to their width. */
  openRadius?: number;
  /** The image's `sizes` in its box and in the lightbox, for anything wider
   *  than a phone screen. */
  sizes?: string;
  openSizes?: string;
  /** Serve the file as it is, e.g. to keep an animated image moving. */
  unoptimized?: boolean;
};

export type ScreenBoxData = {
  id: string;
  /** Backdrop image and the frame's size in Figma pixels. */
  background: string;
  width: number;
  height: number;
  /** Inset shadows over the screens: [x, y, blur, colour] each. */
  vignette: [number, number, number, string][];
  screens: Screen[];
};

type Registered = Screen & { key: string };

type Ctx = {
  open: (key: string, from: HTMLElement) => void;
  openKey: string | null;
};

const LightboxContext = createContext<Ctx | null>(null);

const ease = [...PHOTO_GLOBE_EASE] as [number, number, number, number];

// Figma pixels -> container units of the box (its width is 100cqw).
const cq = (px: number, frame: number) => `${(px / frame) * 100}cqw`;

export const ScreenBox = ({ box, className = "" }: { box: ScreenBoxData; className?: string }) => {
  const ctx = useContext(LightboxContext);
  const { width: W, height: H } = box;

  return (
    <div
      className={`relative overflow-hidden rounded-xl md:rounded-2xl [container-type:inline-size] ${className}`}
      style={{ aspectRatio: `${W} / ${H}` }}
    >
      <Image
        src={box.background}
        alt=""
        fill
        sizes="(min-width: 1440px) 930px, 90vw"
        className="pointer-events-none scale-[1.02] object-cover"
      />

      {box.screens.map((s, i) => {
        const key = `${box.id}-${i}`;
        const [top, bottom] = typeof s.radius === "number" ? [s.radius, s.radius] : s.radius;
        const [sx, sy, sb, sc] = s.shadow;
        const slot: React.CSSProperties = {
          left: `${(s.x / W) * 100}%`,
          top: `${(s.y / H) * 100}%`,
          width: `${(s.w / W) * 100}%`,
          height: `${(s.h / H) * 100}%`,
          borderRadius: `${cq(top, W)} ${cq(top, W)} ${cq(bottom, W)} ${cq(bottom, W)}`,
          boxShadow: `${cq(sx, W)} ${cq(sy, W)} ${cq(sb, W)} 0 ${sc}`,
        };
        const picture = (
          <Image
            src={s.src}
            alt={s.alt}
            fill
            unoptimized={s.unoptimized}
            sizes={s.sizes ?? "(min-width: 1440px) 310px, 30vw"}
            className={`object-cover ${s.position === "bottom" ? "object-bottom" : "object-top"}`}
          />
        );
        if (s.interactive === false) {
          return (
            <div key={key} className="absolute overflow-hidden" style={slot}>
              {picture}
            </div>
          );
        }
        return (
          <button
            key={key}
            type="button"
            aria-label={`View screen: ${s.alt}`}
            data-screen-key={key}
            onClick={(e) => ctx?.open(key, e.currentTarget)}
            {...cursorLabelProps("view screen")}
            className="absolute overflow-hidden outline-none transition-transform duration-200 ease-out focus-visible:ring-2 focus-visible:ring-white/80 active:scale-[0.98]"
            // The lifted screen leaves its slot while the lightbox is open.
            style={{ ...slot, visibility: ctx?.openKey === key ? "hidden" : undefined }}
          >
            {picture}
          </button>
        );
      })}

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          boxShadow: box.vignette
            .map(([x, y, b, c]) => `inset ${cq(x, W)} ${cq(y, W)} ${cq(b, W)} 0 ${c}`)
            .join(", "),
        }}
      />
    </div>
  );
};

type Rect = { left: number; top: number; width: number; height: number };

const toRect = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

// Where a screen sits when open: as tall as the window allows, with room
// for the arrows and the hint underneath.
const targetRect = (s: Screen): Rect => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxH = Math.min(vh - (vw < 768 ? 140 : 180), 820);
  const maxW = vw - (vw < 768 ? 48 : 200);
  const scale = Math.min(maxH / s.height, maxW / s.width);
  const width = s.width * scale;
  const height = s.height * scale;
  return { left: (vw - width) / 2, top: (vh - height) / 2 - 24, width, height };
};

// The transform that puts a box drawn at `to` over `from` (scaled from its
// top left corner), so flights only ever animate transforms.
const fromTo = (from: Rect, to: Rect) => ({
  x: from.left - to.left,
  y: from.top - to.top,
  scaleX: from.width / to.width,
  scaleY: from.height / to.height,
});
const AT_REST = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

type LightboxState = {
  /** The screens of the box that was clicked. */
  screens: Registered[];
  index: number;
  /** The slot the first screen was lifted from. */
  origin: Rect;
  closing: boolean;
  /** The slot to fly back to on close, or null to fade out in place. */
  returnTo: Rect | null;
  direction: 1 | -1;
};

const Lightbox = ({
  state,
  onNavigate,
  onClose,
  onClosed,
}: {
  state: LightboxState;
  onNavigate: (delta: 1 | -1) => void;
  onClose: () => void;
  onClosed: () => void;
}) => {
  const reduce = useReducedMotion();
  const { screens, index, closing, returnTo, direction } = state;
  const screen = screens[index];
  const several = screens.length > 1;
  const [target, setTarget] = useState<Rect>(() => targetRect(screen));
  const firstKey = useRef(screen.key);
  const press = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const update = () => setTarget(targetRect(screen));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [screen]);

  const isFirst = screen.key === firstKey.current;
  const duration = reduce ? 0 : 0.5;

  return createPortal(
    <div
      className="fixed inset-0 z-50 touch-none"
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
        moved.current = false;
      }}
      onPointerUp={(e) => {
        const p = press.current;
        press.current = null;
        if (!p) return;
        const dx = e.clientX - p.x;
        const dy = e.clientY - p.y;
        if (Math.hypot(dx, dy) > 8) moved.current = true;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) onNavigate(dx < 0 ? 1 : -1);
      }}
      onClick={() => {
        if (!moved.current) onClose();
      }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-[rgba(5,9,15,0.28)]"
        // Fixed blur, animated opacity: the compositor never re-blurs.
        style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: reduce ? 0 : closing ? 0.3 : 0.45, ease }}
      />

      <div role="dialog" aria-modal="true" aria-label={`Viewing screen: ${screen.alt}`}>
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={screen.key}
            className="fixed overflow-hidden bg-[#e9e9eb] shadow-[0_24px_60px_rgba(0,0,0,0.25)]"
            style={{
              ...target,
              borderRadius: screen.openRadius ?? target.width * 0.11,
              transformOrigin: "0 0",
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (!moved.current) onClose();
            }}
            initial={
              isFirst
                ? { ...fromTo(state.origin, target), opacity: 1 }
                : { ...AT_REST, x: direction * 56, opacity: 0 }
            }
            animate={
              closing
                ? returnTo
                  ? { ...fromTo(returnTo, target), opacity: 1 }
                  : { ...AT_REST, scaleX: 0.96, scaleY: 0.96, opacity: 0 }
                : { ...AT_REST, opacity: 1 }
            }
            exit={{
              ...AT_REST,
              x: direction * -56,
              opacity: 0,
              transition: { duration: reduce ? 0 : 0.22, ease },
            }}
            transition={{ duration: closing ? (reduce ? 0 : 0.38) : duration, ease }}
            onAnimationComplete={() => {
              if (closing) onClosed();
            }}
          >
            <Image
              src={screen.src}
              alt={screen.alt}
              fill
              priority
              draggable={false}
              sizes={screen.openSizes ?? "(min-width: 768px) 440px, 80vw"}
              className="select-none object-cover object-top"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {(several ? (["left", "right"] as const) : []).map((side) => (
        <motion.button
          key={side}
          type="button"
          aria-label={side === "left" ? "Previous screen" : "Next screen"}
          className="fixed top-1/2 z-30 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full text-white outline-none transition-colors hover:bg-white/10 focus:outline-none md:flex"
          style={side === "left" ? { left: 16 } : { right: 16 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: closing ? 0 : 1 }}
          transition={{ duration: reduce ? 0 : 0.22, ease }}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(side === "left" ? -1 : 1);
          }}
        >
          <NavArrow direction={side} />
        </motion.button>
      ))}

      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 z-30 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-6 text-center font-montreal text-base leading-6 text-white md:text-lg"
        style={{ top: target.top + target.height + 24 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: reduce ? 0 : 0.22, ease }}
      >
        {several ? (
          <>
            <span>
              {index + 1} of {screens.length}
            </span>
            <span className="hidden items-center gap-1.5 md:flex">
              · Hit
              <span className="flex items-center gap-1">
                <ArrowKeycap direction="left" />
                or
                <ArrowKeycap direction="right" />
              </span>
              for the next screen.
            </span>
            <span className="md:hidden">· Swipe for more, tap outside to close.</span>
          </>
        ) : (
          <>
            <span className="hidden md:inline">Click anywhere to close.</span>
            <span className="md:hidden">Tap anywhere to close.</span>
          </>
        )}
      </motion.div>
    </div>,
    document.body,
  );
};

/** Wrap a case study's boxes: a screen opens in a lightbox with the others in
 *  its box. */
export const ScreenLightbox = ({
  boxes,
  children,
}: {
  boxes: ScreenBoxData[];
  children: React.ReactNode;
}) => {
  const groups = useMemo<Registered[][]>(
    () =>
      boxes.map((b) =>
        b.screens
          .map((s, i) => ({ ...s, key: `${b.id}-${i}` }))
          .filter((s) => s.interactive !== false),
      ),
    [boxes],
  );
  const [state, setState] = useState<LightboxState | null>(null);

  useEffect(() => {
    preloadSounds("open", "close", "tick");
  }, []);

  const open = useCallback(
    (key: string, from: HTMLElement) => {
      const screens = groups.find((group) => group.some((s) => s.key === key));
      if (!screens) return;
      const index = screens.findIndex((s) => s.key === key);
      playSound("open");
      setState({ screens, index, origin: toRect(from), closing: false, returnTo: null, direction: 1 });
    },
    [groups],
  );

  const close = useCallback(() => {
    setState((s) => {
      if (!s || s.closing) return s;
      playSound("close");
      // Fly back to wherever this screen's slot is now, if it is in view.
      const slot = document.querySelector(`[data-screen-key="${s.screens[s.index].key}"]`);
      const r = slot ? toRect(slot) : null;
      const inView = r && r.top + r.height > 0 && r.top < window.innerHeight;
      return { ...s, closing: true, returnTo: inView ? r : null };
    });
  }, []);

  // Opening hides the slot, which drops keyboard focus, so closing hands it
  // back once the slot is visible again.
  const closed = useCallback(() => {
    const key = state && state.screens[state.index].key;
    flushSync(() => setState(null));
    document
      .querySelector<HTMLElement>(`[data-screen-key="${key}"]`)
      ?.focus({ preventScroll: true });
  }, [state]);

  const navigate = useCallback(
    (delta: 1 | -1) => {
      setState((s) => {
        if (!s || s.closing || s.screens.length < 2) return s;
        playSound("tick");
        return {
          ...s,
          index: (s.index + delta + s.screens.length) % s.screens.length,
          direction: delta,
        };
      });
    },
    [],
  );

  // Keys, and the page held still underneath.
  const isOpen = state !== null;
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") navigate(-1);
      if (e.key === "ArrowRight") navigate(1);
    };
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close, navigate]);

  return (
    <LightboxContext.Provider value={{ open, openKey: state ? state.screens[state.index].key : null }}>
      {children}
      {state ? (
        <Lightbox
          state={state}
          onNavigate={navigate}
          onClose={close}
          onClosed={closed}
        />
      ) : null}
    </LightboxContext.Provider>
  );
};

export type ShotRowItem = {
  box: ScreenBoxData;
  caption?: React.ReactNode;
  captionAlign?: "left" | "center" | "right";
};

/**
 * A row of boxes, a little wider than the text column (1300 of 1440). Each
 * box grows by its aspect ratio, so the row shares one height; captions sit
 * 16px below. On phones the boxes stack.
 *
 * Boxes are unmasked from the bottom as they scroll in (only the clip moves,
 * so the lightbox's measurements of the screens stay true) and captions come
 * into focus after them.
 */
export const ShotRow = ({
  items,
  tight = false,
}: {
  items: ShotRowItem[];
  /** Less space between stacked boxes on phones, for grids without captions. */
  tight?: boolean;
}) => (
  <div
    className={`relative left-1/2 flex w-[90vw] max-w-[1300px] -translate-x-1/2 flex-col md:flex-row md:items-start md:gap-4 ${
      tight ? "gap-2" : "gap-6"
    }`}
  >
    {items.map(({ box, caption, captionAlign }) => (
      <figure
        key={box.id}
        className="flex min-w-0 flex-col gap-3 md:gap-4 md:[flex:var(--grow)_1_0%]"
        style={{ "--grow": box.width / box.height } as React.CSSProperties}
      >
        <Reveal kind="image">
          <ScreenBox box={box} />
        </Reveal>
        {caption ? (
          <Reveal
            as="figcaption"
            className={`px-2 font-montreal text-base leading-[20px] text-darkgrey md:text-lg md:leading-[22px] ${
              captionAlign === "right" ? "md:text-right" : captionAlign === "center" ? "text-center italic md:!text-base md:!leading-[19px]" : ""
            }`}
          >
            {caption}
          </Reveal>
        ) : null}
      </figure>
    ))}
  </div>
);
