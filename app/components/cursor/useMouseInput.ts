"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the person is driving the page with a mouse or trackpad right now.
 *
 * Starts from what the device says it has: any pointer that can hover
 * precisely (so a touchscreen laptop or an iPad with a trackpad counts, not
 * just devices whose *primary* pointer is a mouse). Then follows what is
 * actually used: a mouse moving turns it on, a finger touching turns it off.
 * Phones never send a mouse move, so they stay off.
 */
const ANY_FINE_HOVER = "(any-hover: hover) and (any-pointer: fine)";

let usingMouse = false;
let started = false;
const listeners = new Set<() => void>();

const set = (next: boolean) => {
  if (next === usingMouse) return;
  usingMouse = next;
  listeners.forEach((listener) => listener());
};

const start = () => {
  if (started || typeof window === "undefined") return;
  started = true;

  const media = window.matchMedia(ANY_FINE_HOVER);
  usingMouse = media.matches;
  media.addEventListener("change", () => set(media.matches));

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "mouse") set(true);
    else if (event.pointerType === "touch") set(false);
  };

  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
};

const subscribe = (listener: () => void) => {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useMouseInput() {
  return useSyncExternalStore(
    subscribe,
    () => usingMouse,
    () => false,
  );
}
