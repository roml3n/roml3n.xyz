"use client";

import React, { useEffect, useId, useRef } from "react";
import Reveal from "@/app/components/reveal/Reveal";
import { observeReveal } from "@/app/components/reveal/observer";
import { liquidPath, type Box } from "./liquidPath";
import { createBubbles, vigour } from "./soapBubbles";

/*
 * A title with a liquid highlight behind its marked words (see Mark in
 * CaseSplitSection).
 *
 * The highlight is measured from the text itself, one box per line, so it
 * stays on the right words however the title wraps. The boxes sit on springs
 * and are melted into one shape (liquidPath): when a word wraps, the new
 * line's box flows out of the end of the line above, and when lines merge it
 * is drawn back in. The outline also swells towards the mouse,
 * more the faster it moves, and a quick swipe whips bubbles off its edges (soapBubbles).
 *
 * It is drawn straight to the SVG, outside React, and only while something
 * moves. Until it is ready (or without JavaScript) the marked words carry a
 * plain CSS highlight, in globals.css under "Liquid titles".
 */

/** Room beside the words, and how much taller than a line each box is. */
const PAD_X = 8;
const PAD_Y = 1.5;
/** How far the outline reaches towards the mouse, and how much further when
 *  it moves fast. With the spring's overshoot this has to stay within the
 *  MARGIN in liquidPath. */
const SWELL = 16;
const SWELL_FAST = 6;
/** A line that moves further than this flows there; less just follows. */
const FLOW_FROM = 14;
/** Delay between lines when the title first appears. */
const LINE_STAGGER = 90;

const FLOW = { stiffness: 150, damping: 19 };
const FOLLOW = { stiffness: 150, damping: 17 };
const SETTLE = { stiffness: 170, damping: 13 };

type Spring = { stiffness: number; damping: number };
type Value = { at: number; to: number; speed: number };
const value = (at: number, to = at): Value => ({ at, to, speed: 0 });

const advance = (v: Value, spring: Spring, dt: number) => {
  v.speed += ((v.to - v.at) * spring.stiffness - v.speed * spring.damping) * dt;
  v.at += v.speed * dt;
  if (Math.abs(v.to - v.at) < 0.05 && Math.abs(v.speed) < 0.5) {
    v.at = v.to;
    v.speed = 0;
    return false;
  }
  return true;
};

const clampFrame = (seconds: number) => Math.min(Math.max(seconds, 0), 0.1);

const SIDES = ["l", "t", "r", "b"] as const;
type Blob = Record<(typeof SIDES)[number], Value> & { startAt: number; leaving: boolean };

const LiquidTitle = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const gradientRef = useRef<SVGLinearGradientElement>(null);
  const bubblesRef = useRef<SVGGElement>(null);
  const layerRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    const path = pathRef.current;
    const gradient = gradientRef.current;
    const bubbleLayer = bubblesRef.current;
    if (!root || !layer || !path || !gradient || !bubbleLayer) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const blobs: Blob[] = [];
    const mouse = { x: value(0), y: value(0), amount: value(0) };
    const getBoxes = (): Box[] =>
      blobs.map((b) => ({ l: b.l.at, t: b.t.at, r: b.r.at, b: b.b.at }));
    const bubbles = createBubbles({
      layer: bubbleLayer,
      fill: `url(#${id})`,
      getBoxes,
    });
    /** Where the mouse last was, when, and its smoothed speed. */
    let trail: { x: number; y: number; time: number; speed: number } | null = null;
    let shown = false;
    let frame = 0;
    let last = 0;

    const measure = (): Box[] => {
      const origin = root.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(root.querySelector("h2")!).lineHeight);
      const half = lineHeight / 2 + PAD_Y;
      return Array.from(root.querySelectorAll(".liquid-mark")).flatMap((mark) =>
        Array.from(mark.getClientRects())
          .filter((r) => r.width > 1)
          .map((r) => {
            const middle = (r.top + r.bottom) / 2 - origin.top;
            return {
              l: r.left - origin.left - PAD_X,
              r: r.right - origin.left + PAD_X,
              t: middle - half,
              b: middle + half,
            };
          }),
      );
    };

    const draw = () => {
      if (!blobs.length) return;
      const boxes = getBoxes();
      path.setAttribute(
        "d",
        liquidPath(boxes, { x: mouse.x.at, y: mouse.y.at, amount: mouse.amount.at }),
      );
      gradient.setAttribute("y1", String(Math.min(...boxes.map((b) => b.t))));
      gradient.setAttribute("y2", String(Math.max(...boxes.map((b) => b.b))));
    };

    const tick = (now: number) => {
      // Long gaps (a hidden tab) count as one short frame; small steps keep
      // the springs stable at any frame rate.
      const elapsed = clampFrame((now - last) / 1000);
      last = now;
      const steps = Math.max(1, Math.ceil(elapsed * 240));
      let moving = false;
      for (let s = 0; s < steps; s++) {
        const dt = elapsed / steps;
        moving = false;
        for (const blob of blobs) {
          if (now < blob.startAt) {
            moving = true;
            continue;
          }
          for (const side of SIDES) if (advance(blob[side], FLOW, dt)) moving = true;
        }
        if (advance(mouse.x, FOLLOW, dt)) moving = true;
        if (advance(mouse.y, FOLLOW, dt)) moving = true;
        if (advance(mouse.amount, SETTLE, dt)) moving = true;
      }
      for (let i = blobs.length - 1; i >= 0; i--) {
        if (blobs[i].leaving && blobs[i].r.at - blobs[i].l.at < 2) blobs.splice(i, 1);
      }
      if (bubbles.step(elapsed)) moving = true;
      // A mouse that has stopped lets the swell relax.
      if (trail && mouse.amount.to > SWELL) {
        if (now - trail.time > 60) mouse.amount.to = SWELL;
        moving = true;
      }
      draw();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const place = () => {
      if (!shown) return;
      const boxes = measure();

      if (still.matches) {
        blobs.length = 0;
        bubbles.clear();
        boxes.forEach((box) =>
          blobs.push({ l: value(box.l), t: value(box.t), r: value(box.r), b: value(box.b), startAt: 0, leaving: false }),
        );
        draw();
        return;
      }

      boxes.forEach((box, i) => {
        const blob = blobs[i];
        if (!blob) {
          // A new line flows out of the end of the one above it.
          const above = blobs[i - 1];
          const x = above ? above.r.at - PAD_X : box.l;
          blobs.push({
            l: value(x, box.l),
            r: value(x, box.r),
            t: value(above ? above.t.at : box.t, box.t),
            b: value(above ? above.b.at : box.b, box.b),
            startAt: 0,
            leaving: false,
          });
          return;
        }
        blob.leaving = false;
        for (const side of SIDES) {
          const v = blob[side];
          const change = box[side] - v.to;
          if (Math.abs(change) <= FLOW_FROM) v.at += change;
          v.to = box[side];
        }
      });
      // Lines that are gone are drawn back into the end of the last one.
      const end = boxes[boxes.length - 1];
      for (const blob of blobs.slice(boxes.length)) {
        blob.leaving = true;
        if (!end) continue;
        blob.l.to = blob.r.to = end.r - PAD_X;
        blob.t.to = end.t;
        blob.b.to = end.b;
      }
      draw();
      wake();
    };

    const show = () => {
      shown = true;
      root.dataset.liquid = "";
      if (!still.matches) {
        const now = performance.now();
        measure().forEach((box, i) =>
          blobs.push({
            l: value(box.l),
            r: value(box.l, box.r),
            t: value(box.t),
            b: value(box.b),
            startAt: now + 120 + i * LINE_STAGGER,
            leaving: false,
          }),
        );
      }
      place();
    };

    // Follows the mouse through every point the browser saw since the last
    // frame, so a quick swipe isn't reduced to one or two positions.
    const stir = (e: PointerEvent, origin: DOMRect) => {
      const seen = e.getCoalescedEvents?.() ?? [];
      for (const point of seen.length ? seen : [e]) {
        const at = { x: point.clientX - origin.left, y: point.clientY - origin.top };
        const time = point.timeStamp;
        if (!trail || time - trail.time > 120) {
          trail = { ...at, time, speed: 0 };
          continue;
        }
        const gap = time - trail.time;
        if (gap < 1) continue;
        const speed = (Math.hypot(at.x - trail.x, at.y - trail.y) / gap) * 1000;
        const smooth = trail.speed + (speed - trail.speed) * (1 - Math.exp(-gap / 20));
        bubbles.stir(trail, at, smooth);
        trail = { ...at, time, speed: smooth };
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still.matches || !canHover.matches || !shown) return;
      const origin = root.getBoundingClientRect();
      mouse.x.to = e.clientX - origin.left;
      mouse.y.to = e.clientY - origin.top;
      if (Math.abs(mouse.amount.at) < 0.5) {
        mouse.x.at = mouse.x.to;
        mouse.y.at = mouse.y.to;
      }
      stir(e, origin);
      mouse.amount.to = SWELL + SWELL_FAST * vigour(trail?.speed ?? 0);
      wake();
    };
    const onLeave = (e: PointerEvent) => {
      // The last stretch of a swipe that ends outside the title.
      if (trail && e.pointerType === "mouse" && !still.matches) stir(e, root.getBoundingClientRect());
      trail = null;
      mouse.amount.to = 0;
      wake();
    };

    const resize = new ResizeObserver(place);
    resize.observe(root);
    // The words can only be measured once their font is in. Only the first
    // family is asked for: the load fails outright if any family in the list
    // does, and the metric fallback fails wherever Times isn't installed.
    let gone = false;
    let stop = () => {};
    const font = getComputedStyle(root.querySelector("h2")!).font.split(",")[0];
    const fonts = document.fonts?.load?.(font) ?? Promise.resolve();
    fonts
      .catch(() => {})
      .then(() => {
        if (!gone) stop = observeReveal(layer, show);
      });
    still.addEventListener("change", place);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);

    return () => {
      gone = true;
      stop();
      resize.disconnect();
      cancelAnimationFrame(frame);
      bubbles.clear();
      still.removeEventListener("change", place);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      delete root.dataset.liquid;
    };
  }, [id]);

  return (
    <div ref={rootRef} className={`liquid-title relative isolate ${className}`}>
      <span ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <svg className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient ref={gradientRef} id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="120">
              <stop stopColor="#B9E9FF" />
              <stop offset="1" stopColor="#8FFFA4" />
            </linearGradient>
          </defs>
          <g ref={bubblesRef} />
          <path ref={pathRef} fill={`url(#${id})`} />
        </svg>
      </span>
      <Reveal
        as="h2"
        kind="words"
        index={0}
        className="font-season text-[2rem] leading-[1.23] text-fullgrey md:text-[clamp(1.625rem,3.34vw,3rem)]"
      >
        {children}
      </Reveal>
    </div>
  );
};

export default LiquidTitle;
