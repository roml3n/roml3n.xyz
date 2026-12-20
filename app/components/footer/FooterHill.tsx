"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { HEADROOM } from "./hillFrame";

// three.js only loads once someone scrolls near the footer.
const HillCanvas = dynamic(() => import("./HillCanvas"), { ssr: false });

// The hill strip from the artwork (1803 × 153), plus headroom on top.
const ASPECT = 1803 / (153 * (1 + HEADROOM));

export default function FooterHill() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(motion.matches);
    const onMotion = () => setStill(motion.matches);
    motion.addEventListener("change", onMotion);

    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  // The cursor says "Touch grass" only over the grass itself, not the air
  // above it. The custom cursor reads this on its next move.
  const onOver = useCallback((over: boolean) => {
    const element = box.current;
    if (!element) return;
    if (over) {
      element.dataset.cursor = "label";
      element.dataset.cursorLabel = "Touch grass ;-)";
    } else {
      delete element.dataset.cursor;
      delete element.dataset.cursorLabel;
    }
  }, []);

  return (
    // Wider than the page, like the artwork: the slopes run off both sides.
    <div
      ref={box}
      aria-hidden="true"
      className="absolute bottom-0 left-[-180px] right-[-183px]"
      style={{ aspectRatio: ASPECT }}
    >
      {near ? <HillCanvas active={onScreen} still={still} onOver={onOver} /> : null}
    </div>
  );
}
