"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import Button from "@/app/components/Button";
import { Pixelify_Sans } from "next/font/google";
import { RickRoll, SCREEN_PX_H, SCREEN_PX_W } from "./RickRoll";
import {
  clampRod,
  rodCloseness,
  type RodSide,
  setTouchEase,
  snapCloseness,
} from "./signal";
import { createTvStore, type TvStore } from "./store";
import { useStaticHiss } from "./useStaticHiss";

// Chunky pixel type for the 404, like the set's own display.
const pixelify = Pixelify_Sans({ subsets: ["latin"], weight: "600", display: "swap" });

const TvScene = dynamic(() => import("./TvScene"), {
  ssr: false,
  loading: () => null,
});

const KEY_STEP = 0.035;

export default function NotFoundTv() {
  const [store] = useState<TvStore>(() => {
    // Must run before the sweet spot is rolled.
    setTouchEase(
      typeof window !== "undefined" &&
        window.matchMedia("(pointer: coarse)").matches,
    );
    return createTvStore(
      typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  });
  const [dots, setDots] = useState(0);
  const [locked, setLocked] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const warm = useRef(false);
  const screenOverlay = useRef<HTMLDivElement>(null);
  const soundTried = useRef(false);

  // Once the player has been mounted, keep it (remounting would reload it).
  if (interacted || dots >= 3 || locked) {
    warm.current = true;
  }

  useStaticHiss(store, interacted && !locked);

  const onLock = useCallback(() => setLocked(true), []);

  const onRodKey = (side: RodSide) => (event: KeyboardEvent) => {
    const rod = store.rods[side];
    const next = { ...rod };

    if (event.key === "ArrowLeft") next.angle -= KEY_STEP;
    else if (event.key === "ArrowRight") next.angle += KEY_STEP;
    else if (event.key === "ArrowUp") next.length += KEY_STEP;
    else if (event.key === "ArrowDown") next.length -= KEY_STEP;
    else return;

    event.preventDefault();
    setInteracted(true);
    store.touched = true;
    delete store.snapping[side];
    store.rods[side] = clampRod(side, next);

    if (rodCloseness(store.rods[side], store.targets[side]) > snapCloseness()) {
      store.snapping[side] = { ...store.targets[side] };
    }
  };

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  // Tell the scene where the caption and button end, so on phones it can
  // keep the antenna tips out from behind them.
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = heading.current;
    if (!element) return;
    const measure = () => (store.clearTop = element.offsetTop + element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [store]);

  // The 404 is a full-screen scene: no site footer under it.
  useEffect(() => {
    document.documentElement.classList.add("tv404-page");
    return () => document.documentElement.classList.remove("tv404-page");
  }, []);

  // Every touch before the lock primes the player's sound (see RickRoll).
  useEffect(() => {
    if (!interacted || locked) return;
    const prime = () => window.dispatchEvent(new Event("rickroll:prime"));
    const events = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, prime, { capture: true }));
    return () =>
      events.forEach((e) => window.removeEventListener(e, prime, { capture: true }));
  }, [interacted, locked]);

  // Sound with the Rick Roll. Browsers only let the player unmute inside a
  // user gesture, and the lock usually lands mid-drag, so the very next
  // touch release (normally the finger lifting off the antenna) turns the
  // sound on. No separate "tap for sound" needed.
  useEffect(() => {
    if (!locked || (soundTried.current && !needsTap)) return;
    const events = ["pointerup", "touchend", "keydown"] as const;
    const stop = () =>
      events.forEach((e) => window.removeEventListener(e, unmute, { capture: true }));
    function unmute() {
      stop();
      soundTried.current = true;
      window.dispatchEvent(new Event("rickroll:unmute"));
    }
    events.forEach((e) => window.addEventListener(e, unmute, { capture: true }));
    return stop;
  }, [locked, needsTap]);

  // Handle for local testing of the signal lock; never in production.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __tv404?: TvStore }).__tv404 = store;
    }
  }, [store]);

  // How close the signal is now shows on the TV itself.
  const caption = locked
    ? "Never gonna give you up 🕺"
    : "No signal! Drag the antenna tips to find one.";

  return (
    <section
      aria-label="Page not found"
      className="relative ml-[calc(50%-50vw)] h-[100svh] min-h-[560px] w-screen overflow-hidden"
      style={{
        // Sky only (matches the scene's), so nothing odd shows before the
        // 3D fades in.
        background: "linear-gradient(to bottom, #2a63c4 0%, #a6c6ea 100%)",
      }}
      onPointerDown={() => setInteracted(true)}
    >
      <div
        className="absolute inset-0"
        style={{
          opacity: ready ? 1 : 0,
          transition: "opacity 600ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {/* Behind the canvas, pinned onto the glass every frame by the scene;
            the glass turns see-through when the signal locks. */}
        <div
          ref={screenOverlay}
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{ width: SCREEN_PX_W, height: SCREEN_PX_H, transform: "scale(0)" }}
        >
          {warm.current ? (
            <RickRoll playing={locked} onNeedsTap={setNeedsTap} />
          ) : null}
        </div>
        <TvScene
          onReady={onReady}
          store={store}
          onDots={setDots}
          onLock={onLock}
          screenOverlay={screenOverlay}
        />
      </div>

      {/* Keyboard access to the rods. */}
      <div className="sr-only">
        <p id="tv404-help">
          Use the left and right arrow keys to swing a rod, and the up and down
          arrow keys to extend or collapse it.
        </p>
        {(["left", "right"] as const).map((side) => (
          <button
            key={side}
            type="button"
            aria-describedby="tv404-help"
            onFocus={() => (store.focusedRod = side)}
            onBlur={() => (store.focusedRod = null)}
            onKeyDown={onRodKey(side)}
          >
            {side === "left" ? "Left" : "Right"} antenna rod
          </button>
        ))}
        <p aria-live="polite">
          {locked ? "Signal locked." : `Signal ${dots} of 5.`}
        </p>
      </div>

      <div
        ref={heading}
        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-6 px-6 pt-24 text-center text-fullwhite md:gap-10 md:pt-36 lg:gap-6 lg:pt-24"
      >
        <div className="flex flex-col items-center gap-3 md:gap-4 lg:gap-2">
          <h1
            // Outlined: a 1px white stroke over a 10% white fill, so the sky
            // shows through the digits.
            className={`${pixelify.className} text-[92px] font-semibold leading-[0.9] text-white/10 [-webkit-text-stroke:1px_#ffffff] md:text-[128px] lg:text-[192px] lg:leading-[0.8] lg:[-webkit-text-stroke:1.5px_#ffffff]`}
          >
            404
          </h1>
          <p className="min-h-[1.25em] text-balance font-montreal text-lg font-medium leading-normal md:text-2xl">
            {caption}
          </p>
        </div>
        <div className="pointer-events-auto">
          {/* Large button (small on phones, like everywhere), with a bigger
              label from tablet up: it's the page's one way out. */}
          <Button
            variant="secondary"
            size="lg"
            url="/"
            label="Take me home"
            className="md:!text-xl"
          />
        </div>
      </div>
    </section>
  );
}
