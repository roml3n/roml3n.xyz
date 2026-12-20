"use client";

import { useEffect, useRef } from "react";

/**
 * Thin glowing bar at the very top of the viewport that fills as you scroll.
 * Hidden on pages too short to scroll.
 */
export default function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = bar.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
      el.style.transform = `scaleX(${progress})`;
      el.style.opacity = max > 80 ? "1" : "0";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Content that loads late (images, route changes) changes the page height.
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={bar}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[10000] h-[2px] w-full origin-left shadow-[0_0_6px_rgba(0,0,255,0.22)]"
      style={{
        transform: "scaleX(0)",
        opacity: 0,
        background: "linear-gradient(90deg, #0000FF, #8E92FF 60%, #FFB59A)",
      }}
    />
  );
}
