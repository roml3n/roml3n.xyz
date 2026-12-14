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

const TvScene = dynamic(() => import("./TvScene"), {
  ssr: false,
  loading: () => null,
});

const CAPTIONS = [
  "No signal. Drag the antenna tips to find one.",
  "No signal. Drag the antenna tips to find one.",
  "Something's coming through…",
  "Getting warmer…",
  "Almost. Don't breathe.",
  "Hold it right there…",
];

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
  const [soundOn, setSoundOn] = useState(true);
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

  useStaticHiss(store, interacted && soundOn && !locked);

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

  const caption = locked
    ? "Never gonna give you up 🕺"
    : CAPTIONS[Math.min(dots, CAPTIONS.length - 1)];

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

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-3 px-6 pt-24 text-center md:gap-4 md:pt-28">
        <h1 className="font-montreal text-4xl font-medium text-fullwhite drop-shadow-[0_1px_12px_rgba(0,0,0,0.35)] md:text-5xl">
          404
        </h1>
        <p className="min-h-[1.5em] font-montreal text-lg text-fullwhite/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)] md:text-xl">
          {caption}
        </p>
        <div className="pointer-events-auto flex items-center gap-3">
          <Button variant="ghost" url="/" label="Take me home" />
          <button
            type="button"
            onClick={() => {
              if (needsTap) {
                window.dispatchEvent(new Event("rickroll:unmute"));
                return;
              }
              setSoundOn((on) => !on);
            }}
            aria-pressed={needsTap ? undefined : soundOn}
            className="rounded-full border border-midgrey bg-fullwhite px-4 py-2 font-montreal text-base text-fullgrey transition-transform duration-150 ease-out active:scale-[0.97] sm:text-lg"
          >
            {needsTap ? "🔇 Tap for sound" : soundOn ? "Sound on" : "Sound off"}
          </button>
        </div>
      </div>
    </section>
  );
}
