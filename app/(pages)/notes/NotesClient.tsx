"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import type { WritingPost } from "@/lib/substack";
import PageTitle, { PAGE_START } from "@/app/components/PageTitle";
import { playSound, preloadSounds } from "@/app/components/sound/uiSound";

type NotesClientProps = {
  posts: WritingPost[];
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

// The front card and the three behind it, as in the design: each one back is
// narrower, sits higher and is washed out further towards the page grey.
const DEPTHS = [
  { y: 0, scale: 1, wash: 0, blur: 0 },
  { y: -11, scale: 0.945, wash: 0.55, blur: 1.5 },
  { y: -21, scale: 0.896, wash: 0.72, blur: 2 },
  { y: -31, scale: 0.841, wash: 0.85, blur: 2.5 },
];

const MAX_TRAIL = DEPTHS.length;

// The stack's full height, back cards included (design: 253).
const STACK_H = 253;
// How much of the pointer's distance from the list's middle the stack
// follows: enough to feel attached, not so much that it chases the cursor.
const FOLLOW = 0.5;

/**
 * The hovered note's image, with the last few you looked at stacked behind
 * it. A new image comes in from a blur; the others step back into the stack,
 * and the oldest slides off the top.
 */
const PreviewStack = ({
  trail,
  visible,
}: {
  trail: WritingPost[];
  visible: boolean;
}) => {
  const reduceMotion = useReducedMotion() === true;

  return (
    <motion.div
      aria-hidden={true}
      initial={false}
      animate={
        visible
          ? { opacity: 1, transform: "scale(1)" }
          : { opacity: 0, transform: reduceMotion ? "scale(1)" : "scale(0.96)" }
      }
      transition={{ duration: visible ? 0.25 : 0.18, ease: EASE_OUT }}
      className="relative h-[253px] w-[365px]"
    >
      <AnimatePresence initial={false}>
        {trail.map((post, depth) => {
          const d = DEPTHS[depth];
          return (
            <motion.div
              key={post.previewImage}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, filter: "blur(8px)", transform: "translateY(16px) scale(1)" }
              }
              animate={{
                opacity: 1,
                filter: reduceMotion ? "blur(0px)" : `blur(${d.blur}px)`,
                transform: reduceMotion ? "none" : `translateY(${d.y}px) scale(${d.scale})`,
              }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(-44px) scale(0.79)" }
              }
              transition={{ duration: 0.28, ease: EASE_OUT }}
              style={{ zIndex: MAX_TRAIL - depth, transformOrigin: "50% 0%" }}
              className="absolute inset-x-0 top-[31px] h-[222px] overflow-hidden rounded-xl bg-[#DFDFDF]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.previewImage}
                alt=""
                decoding="async"
                className="h-full w-full object-cover"
              />
              <motion.span
                initial={false}
                animate={{ opacity: d.wash }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="absolute inset-0 bg-[#ECECEC]"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
};

const ArrowIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden={true}>
    <path
      d="M17.9422 8.56754L14.1922 12.3175C14.0749 12.4348 13.9159 12.5007 13.75 12.5007C13.5841 12.5007 13.4251 12.4348 13.3078 12.3175C13.1905 12.2003 13.1247 12.0412 13.1247 11.8753C13.1247 11.7095 13.1905 11.5504 13.3078 11.4332L15.9914 8.75035H10C8.17727 8.75242 6.42979 9.47741 5.14092 10.7663C3.85206 12.0551 3.12707 13.8026 3.125 15.6253C3.125 15.7911 3.05915 15.9501 2.94194 16.0673C2.82473 16.1845 2.66576 16.2503 2.5 16.2503C2.33424 16.2503 2.17527 16.1845 2.05806 16.0673C1.94085 15.9501 1.875 15.7911 1.875 15.6253C1.87727 13.4712 2.73403 11.4059 4.25727 9.88262C5.78051 8.35938 7.84581 7.50262 10 7.50035H15.9914L13.3078 4.81754C13.2497 4.75947 13.2037 4.69053 13.1723 4.61466C13.1408 4.53879 13.1247 4.45747 13.1247 4.37535C13.1247 4.29323 13.1408 4.21191 13.1723 4.13604C13.2037 4.06017 13.2497 3.99123 13.3078 3.93316C13.4251 3.81588 13.5841 3.75 13.75 3.75C13.8321 3.75 13.9134 3.76618 13.9893 3.7976C14.0652 3.82903 14.1341 3.87509 14.1922 3.93316L17.9422 7.68316C18.0003 7.74121 18.0464 7.81014 18.0778 7.88601C18.1093 7.96188 18.1255 8.04321 18.1255 8.12535C18.1255 8.20748 18.1093 8.28881 18.0778 8.36469C18.0464 8.44056 18.0003 8.50949 17.9422 8.56754Z"
      fill="currentColor"
    />
  </svg>
);

export default function NotesClient({ posts }: NotesClientProps) {
  const [trail, setTrail] = useState<WritingPost[]>([]);
  const [visible, setVisible] = useState(false);
  const warmed = useRef(false);
  const reduceMotion = useReducedMotion() === true;

  // The stack's top inside the list, eased so it glides after the pointer.
  // Driven as a transform string, which stays on the compositor.
  const stackY = useMotionValue(0);
  const stackYSmooth = useSpring(stackY, { stiffness: 260, damping: 32, mass: 0.6 });
  const stackTransform = useTransform(stackYSmooth, (y) => `translateY(${y}px)`);
  const shown = useRef(false);

  useEffect(() => preloadSounds("hover"), []);

  const follow = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const middle = rect.height / 2;
      const pointer = event.clientY - rect.top;
      const target = middle + (pointer - middle) * FOLLOW - STACK_H / 2;
      // Never past the top or bottom of the list.
      const y = Math.min(Math.max(target, 0), Math.max(0, rect.height - STACK_H));

      stackY.set(y);
      // Appear where the pointer is, rather than sliding in from wherever it
      // was last time.
      if (!shown.current || reduceMotion) stackYSmooth.jump(y);
      shown.current = true;
    },
    [reduceMotion, stackY, stackYSmooth],
  );

  // Fetch every preview the first time the pointer reaches the list, so a
  // hovered image is ready rather than painting in late.
  const warm = useCallback(() => {
    if (warmed.current) return;
    warmed.current = true;
    posts.forEach((post) => {
      const img = new window.Image();
      img.src = post.previewImage;
    });
  }, [posts]);

  const show = useCallback((post: WritingPost) => {
    setVisible(true);
    setTrail((current) =>
      current[0]?.previewImage === post.previewImage
        ? current
        : [post, ...current.filter((p) => p.previewImage !== post.previewImage)].slice(0, MAX_TRAIL),
    );
  }, []);

  const hide = useCallback(() => {
    shown.current = false;
    setVisible(false);
    setTrail([]);
  }, []);

  return (
    <section className={`flex w-full flex-col gap-12 md:gap-[76px] ${PAGE_START}`}>
      <PageTitle count={String(posts.length).padStart(2, "0")}>Notes</PageTitle>

      <div
        // While one note is hovered or focused, the others dim back.
        className="relative isolate flex w-full flex-col gap-2 [@media(hover:hover)]:[&:has(>a:hover)>a:not(:hover)]:opacity-40 [&:has(>a:focus-visible)>a:not(:focus-visible)]:opacity-40"
        onPointerEnter={warm}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") follow(e);
        }}
        onPointerLeave={hide}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hide();
        }}
      >
        {posts.map((post, index) => (
          <Link
            key={`${post.href}-${post.date}-${index}`}
            href={post.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-end justify-between gap-6 rounded-xl px-2.5 py-2 outline-none transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              playSound("hover");
              show(post);
            }}
            onFocus={() => show(post)}
          >
            {/* Same scale-in highlight as the work cards. */}
            <span
              aria-hidden={true}
              className="pointer-events-none absolute inset-0 -z-10 scale-95 rounded-xl bg-[rgba(0,0,255,0.05)] opacity-0 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-focus-visible:scale-100 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100 motion-reduce:scale-100"
            />

            <div className="flex w-full max-w-[410px] min-w-0 flex-col gap-2">
              <h2 className="font-montreal text-lg font-medium leading-[22px] text-fullgrey">
                {post.title}
              </h2>
              <p className="line-clamp-2 font-montreal text-base leading-[19px] text-darkgrey opacity-60">
                {post.description}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2 text-darkgrey">
              <span className="-translate-x-1 opacity-0 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-focus-visible:translate-x-0 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:translate-x-0 [@media(hover:hover)]:group-hover:opacity-100 motion-reduce:translate-x-0">
                <ArrowIcon />
              </span>
              <p className="font-montreal text-base font-medium leading-[19px] opacity-60">
                {post.date}
              </p>
            </div>
          </Link>
        ))}

        {/* In the gap between the text and the dates, 120px right of centre as
            in the design, gliding up and down after the pointer within the
            list. Wide screens only: narrower, it would sit on the text. */}
        <div className="pointer-events-none absolute inset-y-0 left-[calc(50%+120px)] z-10 hidden w-[365px] -translate-x-1/2 xl:block">
          <motion.div className="absolute inset-x-0 top-0" style={{ transform: stackTransform }}>
            <PreviewStack trail={trail} visible={visible} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
