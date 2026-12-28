"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

import PageOverlay from "@/app/components/PageOverlay";
import { playSound } from "@/app/components/sound/uiSound";
import { REEL_SIZES } from "./ReelBox";
import { fromTo, toRect, type Rect } from "./screenGeometry";
import type { Screen } from "./ScreenShowcase";

/*
 * A reel spread out over the page overlay: its images leave the cover one
 * after another and settle into a grid of three across (one on phones) that
 * scrolls. Clicking an image brings it to the middle at full size, clicking
 * it again puts it back, and clicking anywhere else gathers them all into the
 * cover again.
 *
 * On phones the images fill the width, so there is hardly an "anywhere else",
 * and they are already as large as they can be: a tap on one does nothing, and
 * a close button floats under the menu button, in the same shape.
 */

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SPREAD = { duration: 650, step: 35 };
const GATHER = { duration: 380, step: 12 };

const css = (from: Rect, to: Rect) => {
  const t = fromTo(from, to);
  return `translate(${t.x}px, ${t.y}px) scale(${t.scaleX}, ${t.scaleY})`;
};

const ReelGrid = ({
  screens,
  cover,
  origin,
  closing,
  returnTo,
  onClose,
  onClosed,
}: {
  screens: (Screen & { key: string })[];
  /** Which image was the cover: it lies on top of the pile. */
  cover: number;
  /** Where the cover sits on the page. */
  origin: Rect;
  closing: boolean;
  /** Where to gather on close, or null to fade out in place. */
  returnTo: Rect | null;
  onClose: () => void;
  onClosed: () => void;
}) => {
  const reduce = useReducedMotion();
  const gridRef = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState<{ index: number; transform: string } | null>(null);

  const tiles = () => Array.from(gridRef.current?.children ?? []) as HTMLElement[];

  useLayoutEffect(() => {
    const running = tiles().map((el, i) =>
      el.animate(
        reduce
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ transform: css(origin, toRect(el)) }, { transform: "none" }],
        {
          duration: reduce ? 200 : SPREAD.duration,
          delay: reduce ? 0 : i * SPREAD.step,
          easing: EASE,
          fill: "backwards",
        },
      ),
    );
    return () => running.forEach((a) => a.cancel());
    // Once, from the cover's place at the moment it was opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closed = useRef(onClosed);
  useEffect(() => {
    closed.current = onClosed;
  });
  useLayoutEffect(() => {
    if (!closing) return;
    const els = tiles();
    const running = els.map((el, i) => {
      // Where the tile is now, spread, zoomed or halfway, and where it rests.
      const now = getComputedStyle(el);
      const from = { transform: now.transform, opacity: now.opacity };
      el.getAnimations().forEach((a) => a.cancel());
      const { transition, transform } = el.style;
      el.style.transition = "none";
      el.style.transform = "none";
      const rest = toRect(el);
      Object.assign(el.style, { transition, transform });
      return el.animate(
        [
          from,
          returnTo && !reduce
            ? { transform: css(returnTo, rest), opacity: 1 }
            : { transform: from.transform, opacity: 0 },
        ],
        {
          duration: reduce ? 150 : GATHER.duration,
          delay: reduce ? 0 : (els.length - 1 - i) * GATHER.step,
          easing: EASE,
          fill: "both",
        },
      );
    });
    let live = true;
    void Promise.allSettled(running.map((a) => a.finished)).then(() => {
      if (live) closed.current();
    });
    return () => {
      live = false;
    };
  }, [closing, returnTo, reduce]);

  const zoom = (index: number, el: HTMLElement) => {
    if (closing) return;
    if (zoomed?.index === index) {
      playSound("tick");
      return setZoomed(null);
    }
    // offset* ignores transforms, so this holds even if the tile is moving.
    const grid = gridRef.current!.getBoundingClientRect();
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const scale = Math.min((window.innerWidth * 0.9) / w, (window.innerHeight - 160) / h);
    if (scale <= 1) return;
    playSound("tick");
    const left = (window.innerWidth - w * scale) / 2;
    const top = (window.innerHeight - h * scale) / 2;
    setZoomed({
      index,
      transform: `translate(${left - grid.left - el.offsetLeft}px, ${top - grid.top - el.offsetTop}px) scale(${scale})`,
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50">
      <PageOverlay shown={!closing} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Reel: ${screens.length} images`}
        className="absolute inset-0 flex overflow-y-auto overscroll-contain"
        onClick={onClose}
      >
        <div
          ref={gridRef}
          className="relative m-auto grid w-[94vw] max-w-[1760px] grid-cols-1 gap-3 pb-24 pt-[136px] sm:grid-cols-3 md:gap-4 md:pt-24"
        >
          {screens.map((s, i) => {
            const isZoomed = zoomed?.index === i;
            return (
              <button
                key={s.key}
                type="button"
                aria-label={`${isZoomed ? "Put back" : "Enlarge"}: ${s.alt}`}
                className={`relative block origin-top-left overflow-hidden rounded-lg bg-[#0d0d0e] outline-none transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:ring-2 focus-visible:ring-white/80 motion-reduce:transition-none ${
                  isZoomed ? "z-20" : ""
                } ${zoomed && !isZoomed ? "opacity-30" : ""}`}
                style={{
                  aspectRatio: "16 / 9",
                  zIndex: isZoomed
                    ? undefined
                    : zoomed && !closing
                      ? 0
                      : i === cover
                        ? screens.length + 1
                        : screens.length - i,
                  transform: isZoomed ? zoomed.transform : undefined,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  zoom(i, e.currentTarget);
                }}
              >
                <Image
                  src={s.src}
                  alt=""
                  fill
                  loading="eager"
                  draggable={false}
                  // A zoomed tile swaps in a larger file.
                  sizes={isZoomed ? "90vw" : REEL_SIZES.grid}
                  className="select-none object-cover"
                />
              </button>
            );
          })}
        </div>

        {/* Under the header's menu button: same place, size and glass, but
            filled blue. A click bubbles up to the dialog, which closes. */}
        <motion.button
          type="button"
          aria-label="Close reel"
          className="fixed right-[max(1rem,calc(5%-6px))] top-[72px] z-30 flex h-12 w-[72px] items-center justify-center rounded-full bg-mainblue/90 outline-none backdrop-blur-[12px] transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-white active:scale-[0.97] md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: closing ? 0 : 1 }}
          transition={{ duration: reduce ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          <span aria-hidden className="absolute h-[1.5px] w-6 rotate-45 rounded-full bg-fullwhite" />
          <span aria-hidden className="absolute h-[1.5px] w-6 -rotate-45 rounded-full bg-fullwhite" />
        </motion.button>
      </div>
    </div>,
    document.body,
  );
};

export default ReelGrid;
