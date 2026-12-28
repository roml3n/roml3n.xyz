"use client";

import Image from "next/image";
import React, { useRef, useState } from "react";
import { motion, useInView, useReducedMotion, useSpring } from "framer-motion";

import { cursorHiddenProps } from "@/app/components/cursor/cursorProps";
import { useFlipTimer, useLoadedFrames } from "./Flip";
import { boxRadius, screenSlot, vignetteShadow } from "./screenGeometry";
import type { ScreenBoxData } from "./ScreenShowcase";

/*
 * A box that holds a reel: its images take turns as the cover, slowly, under a
 * floating button ("View concepts"). The whole box is the button. With a mouse,
 * the pill trails the pointer around the box (in place of the site's cursor)
 * and drifts back to the middle when it leaves.
 *
 * The covers load two ahead of the one showing, and only once the box is on
 * screen. The grid's own files start loading when a mouse comes over the box,
 * or when the reel is opened. With reduced motion the first image stays.
 */

/** How large a reel's images are: its cover in the box, and once open. */
export const REEL_SIZES = {
  cover: "(min-width: 1440px) 584px, (min-width: 768px) 41vw, 82vw",
  grid: "(min-width: 640px) 32vw, 94vw",
};
/** How long each image stays as the cover. */
const COVER_INTERVAL = 3000;

const SPRING = { stiffness: 170, damping: 22, mass: 0.6 };
/** Space kept between the pill and the box's edges. */
const MARGIN = 8;

const PLAY_FILL =
  "radial-gradient(circle at 82% 12%, #62beff 0%, #5b89ff 30%, #5454ff 60%, #1515ff 90%, #0000ff 100%)";

const ReelBox = ({
  box,
  opened,
  onOpen,
  className = "",
}: {
  box: ScreenBoxData;
  /** The reel is in the lightbox, so its cover has left the box. */
  opened: boolean;
  onOpen: (index: number, cover: HTMLElement) => void;
  className?: string;
}) => {
  const { screens, reel } = box;
  const boxRef = useRef<HTMLButtonElement>(null);
  const coverRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [warm, setWarm] = useState(false);
  const [index, setIndex] = useState(0);
  const inView = useInView(boxRef, { amount: 0.35 });
  const flipping = inView && !reduce && !opened;
  const [started, setStarted] = useState(false);
  if (flipping && !started) setStarted(true);
  const frames = useLoadedFrames(screens.length, index, started ? undefined : 0);
  useFlipTimer(
    flipping,
    () => {
      if (frames.nextReady()) setIndex((i) => (i + 1) % screens.length);
    },
    { interval: COVER_INTERVAL, offset: reel?.offset },
  );
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  const follow = (e: React.PointerEvent<HTMLButtonElement>) => {
    const pill = pillRef.current;
    if (e.pointerType !== "mouse" || !pill) return;
    const r = e.currentTarget.getBoundingClientRect();
    const maxX = Math.max(0, (r.width - pill.offsetWidth) / 2 - MARGIN);
    const maxY = Math.max(0, (r.height - pill.offsetHeight) / 2 - MARGIN);
    const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));
    move(
      clamp(e.clientX - r.left - r.width / 2, maxX),
      clamp(e.clientY - r.top - r.height / 2, maxY),
    );
  };
  // With reduced motion the pill stands in for the cursor exactly, no trailing.
  const move = (toX: number, toY: number) => {
    if (reduce) {
      x.jump(toX);
      y.jump(toY);
    } else {
      x.set(toX);
      y.set(toY);
    }
  };
  const recentre = () => move(0, 0);

  return (
    <button
      ref={boxRef}
      type="button"
      aria-label={`${reel?.label}, ${screens.length} images: ${screens[0].alt}`}
      className={`group relative isolate block w-full overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-mainblue md:rounded-2xl [container-type:inline-size] ${className}`}
      style={{ aspectRatio: `${box.width} / ${box.height}`, backgroundColor: box.fill }}
      {...cursorHiddenProps()}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setWarm(true);
      }}
      onPointerMove={follow}
      onPointerLeave={recentre}
      onClick={(e) => {
        // Space would otherwise press this again behind the lightbox.
        e.currentTarget.blur();
        if (coverRef.current) onOpen(index, coverRef.current);
      }}
    >
      <span
        ref={coverRef}
        data-screen-key={`${box.id}-${index}`}
        className="absolute overflow-hidden"
        style={{
          ...screenSlot(screens[0], box),
          borderRadius: boxRadius(screens[0], box.width),
          visibility: opened ? "hidden" : undefined,
        }}
      >
        {screens.map((s, i) =>
          i < frames.mounted ? (
            <Image
              key={s.src}
              src={s.src}
              alt=""
              fill
              loading={i === 0 ? "lazy" : "eager"}
              sizes={REEL_SIZES.cover}
              onLoad={() => frames.onLoad(i)}
              className={`object-cover ${i === index ? "" : "invisible"}`}
            />
          ) : null,
        )}
      </span>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: vignetteShadow(box) }}
      />

      <motion.span
        ref={pillRef}
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 rounded-full [translate:-50%_-50%]"
        style={{ x, y }}
      >
        <span className="flex items-center gap-1 rounded-full bg-[#12121299] py-1 pl-1 pr-3 shadow-[inset_0_0_3px_0_#dde4ff66,inset_0_0_12px_0_#5585ff99] backdrop-blur-[8px] transition-transform duration-150 ease-out group-active:scale-[0.96]">
          <span
            className="flex size-7 items-center justify-center rounded-full pl-0.5 shadow-[inset_0.3px_-0.3px_2px_0_#ffffff33,inset_-1px_1px_4px_0_#ffffff80]"
            style={{ backgroundImage: PLAY_FILL }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/work/icon-play.svg" alt="" width={16} height={16} />
          </span>
          <span className="whitespace-nowrap font-montreal text-base font-medium leading-[21px] text-fullwhite">
            {reel?.label}
          </span>
        </span>
      </motion.span>

      {warm ? (
        <span hidden>
          {screens.map((s) => (
            <Image
              key={s.src}
              src={s.src}
              alt=""
              width={s.width}
              height={s.height}
              loading="eager"
              sizes={REEL_SIZES.grid}
            />
          ))}
        </span>
      ) : null}
    </button>
  );
};

export default ReelBox;
