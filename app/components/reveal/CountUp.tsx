"use client";

import { useEffect, useRef } from "react";
import { observeReveal } from "./observer";

/*
 * A headline number ("7k+", "24h", "+28%") that ticks up from 0 when it scrolls into
 * view. The server renders the final value, so without JavaScript, or with
 * reduced motion, it simply reads right. Digits are tabular so the width
 * holds still while it counts.
 */

const DURATION = 1400;
const DELAY = 250;

const CountUp = ({ value }: { value: string }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const match = value.match(/^(\D*)(\d+)(.*)$/);
    if (!el || !match) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const before = match[1];
    const target = Number(match[2]);
    const rest = match[3];
    let frame = 0;
    let timer = 0;

    el.textContent = `${before}0${rest}`;
    const stop = observeReveal(el, () => {
      timer = window.setTimeout(() => {
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / DURATION);
          const eased = 1 - (1 - p) ** 4;
          el.textContent = `${before}${Math.round(target * eased)}${rest}`;
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }, DELAY);
    });

    return () => {
      stop();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  );
};

export default CountUp;
