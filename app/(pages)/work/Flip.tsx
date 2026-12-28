"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

import { boxRadius, boxShadow, screenSlot } from "./screenGeometry";
import type { ScreenBoxData } from "./ScreenShowcase";

/*
 * Images that replace one another in place, like a flipbook: a hard cut every
 * FLIP_INTERVAL, looping, inside a box (motion "flip").
 *
 * Images load as they are needed, two ahead of the one showing, and a flip
 * waits for the next one rather than cutting to a blank. It only runs while
 * the box is on screen. With reduced motion it stays on the first image.
 */

const FLIP_INTERVAL = 600;
const AHEAD = 2;

/**
 * Calls `flip` every `interval` ms while `running` and the tab is visible.
 *
 * The beat is kept on the page's clock rather than from when each box came
 * into view, so boxes with the same interval stay in step, and `offset` holds
 * one that far behind the others.
 */
export const useFlipTimer = (
  running: boolean,
  flip: () => void,
  { interval = FLIP_INTERVAL, offset = 0 } = {},
) => {
  const latest = useRef(flip);
  useEffect(() => {
    latest.current = flip;
  });
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const wait = () => {
      const now = performance.now() - offset;
      const next = (Math.floor(now / interval) + 1) * interval;
      // A timer can fire a hair early; don't count the same beat twice.
      const ms = next - now < 20 ? next - now + interval : next - now;
      id = window.setTimeout(() => {
        if (!document.hidden) latest.current();
        wait();
      }, ms);
    };
    wait();
    return () => window.clearTimeout(id);
  }, [running, interval, offset]);
};

/** Which images to mount so far, and whether the next one has loaded. */
export const useLoadedFrames = (count: number, index: number, ahead = AHEAD) => {
  const loaded = useRef(new Set<number>());
  const [seen, setSeen] = useState(index);
  // The furthest image reached; going back past the first mounts them all.
  if (index > seen) setSeen(index);
  const onLoad = useCallback((i: number) => loaded.current.add(i), []);

  return {
    mounted: Math.min(count, seen + 1 + ahead),
    onLoad,
    nextReady: () => loaded.current.has((index + 1) % count),
  };
};

/** The screens of a box with motion "flip": each keeps its own place and size. */
export const FlipScreens = ({ box }: { box: ScreenBoxData }) => {
  const { screens } = box;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  if (inView && !reduce && !started) setStarted(true);
  const frames = useLoadedFrames(screens.length, index, started ? AHEAD : 0);

  useFlipTimer(inView && !reduce, () => {
    if (frames.nextReady()) setIndex((i) => (i + 1) % screens.length);
  });

  return (
    <div ref={ref} className="absolute inset-0">
      {screens.map((s, i) =>
        i < frames.mounted ? (
          <div
            key={s.src}
            className={`absolute overflow-hidden ${i === index ? "" : "invisible"}`}
            style={{
              ...screenSlot(s, box),
              borderRadius: boxRadius(s, box.width),
              boxShadow: boxShadow(s, box.width),
            }}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              loading={i === 0 ? "lazy" : "eager"}
              sizes={s.sizes ?? "(min-width: 1440px) 640px, 90vw"}
              onLoad={() => frames.onLoad(i)}
              className="object-cover"
            />
          </div>
        ) : null,
      )}
    </div>
  );
};
