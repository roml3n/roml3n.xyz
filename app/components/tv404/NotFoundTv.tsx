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
import { RickRoll } from "./RickRoll";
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
  "Hakuna signal. Drag the antenna tips to find one.",
  "Hakuna signal. Drag the antenna tips to find one.",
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
  const warm = useRef(false);

  // Once the player has been mounted, keep it (remounting would reload it).
  if (dots >= 3 || locked) {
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
    delete store.snapping[side];
    store.rods[side] = clampRod(side, next);

    if (rodCloseness(store.rods[side], store.targets[side]) > snapCloseness()) {
      store.snapping[side] = { ...store.targets[side] };
    }
  };

  useEffect(() => () => void (document.body.style.cursor = ""), []);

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
        background: "linear-gradient(to bottom, #2a63c4 0%, #a6c6ea 62%, #2b4517 62%)",
      }}
      onPointerDown={() => setInteracted(true)}
    >
      <div className="absolute inset-0">
        <TvScene
          store={store}
          onDots={setDots}
          onLock={onLock}
          screenContent={
            warm.current ? (
              <RickRoll playing={locked} onNeedsTap={setNeedsTap} />
            ) : null
          }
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

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-6 pb-10 text-center md:pb-14">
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
