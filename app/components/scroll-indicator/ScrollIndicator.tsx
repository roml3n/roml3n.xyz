"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "framer-motion";

import PageOverlay from "@/app/components/PageOverlay";
import { playSound, preloadSounds } from "@/app/components/sound/uiSound";

/*
 * A table of contents drawn as a stack of bars on the left edge: one bar per
 * section, longest and strongest at the section being read, shorter and
 * fainter further away.
 *
 * CaseBody renders one, so every case study has it. It lists every section
 * marked with sectionAnchor() (the case study sections and text blocks are),
 * in page order, so there is nothing to keep in sync. It fades in once the
 * reader is past the hero and the overview, and out again at the end of the
 * [data-sections] block around them, so it never sits over the footer.
 *
 * Hovering (or tabbing into) the stack spreads the bars apart and brings up
 * the page overlay and the title of the bar under the pointer; running down
 * the stack runs through the titles, and a click goes there. It needs the side
 * margin, so it only shows from 1024px up.
 *
 * It turns white over anything marked data-section-tone="dark".
 */

type Section = { id: string; title: string };

// By distance from the active bar, as in the spec. Widths are scales of 24px.
const STEPS = [
  { scale: 1, opacity: 1 },
  { scale: 20 / 24, opacity: 0.6 },
  { scale: 0.5, opacity: 0.4 },
];
const FAR = { scale: 0.5, opacity: 0.2 };

/** Distance between bars, at rest and spread, in pixels. */
const PITCH = 10;
const PITCH_OPEN = 20;
const SPREAD =
  "transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

const ScrollIndicator = () => {
  const [sections, setSections] = useState<Section[]>([]);
  const [current, setCurrent] = useState(0);
  const [visible, setVisible] = useState(false);
  const [onDark, setOnDark] = useState(false);
  // The bar under the pointer or holding keyboard focus.
  const [picked, setPicked] = useState<number | null>(null);
  // The bar the stack spreads away from: the first one picked. It holds still,
  // so the pointer stays on the bar it came in on.
  const [pivot, setPivot] = useState(0);

  const pick = (i: number) => {
    if (picked === null) setPivot(i);
    setPicked(i);
  };

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
    setSections(els.map((el) => ({ id: el.id, title: el.dataset.section ?? "" })));
    if (!els.length) return;
    preloadSounds("tick");
    const dark = Array.from(document.querySelectorAll('[data-section-tone="dark"]'));
    const start = els.find((el) => el.dataset.section !== "Overview") ?? els[0];
    const last = els[els.length - 1];
    const end = last.closest("[data-sections]") ?? last;

    let frame = 0;
    const read = () => {
      frame = 0;
      const vh = window.innerHeight;
      const rects = els.map((el) => el.getBoundingClientRect());
      const reading = rects.findLastIndex((r) => r.top <= vh * 0.4);
      setCurrent(Math.max(0, reading));
      setVisible(
        start.getBoundingClientRect().top <= vh * 0.5 &&
          end.getBoundingClientRect().bottom >= vh * 0.5,
      );
      setOnDark(
        dark.some((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= vh / 2 && r.bottom >= vh / 2;
        }),
      );
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  if (!sections.length) return null;

  const open = visible && picked !== null;
  const active = open ? picked : current;

  return createPortal(
    <>
      <AnimatePresence>
        {open ? <PageOverlay className="pointer-events-none fixed z-40" /> : null}
      </AnimatePresence>

      <nav
        aria-label="On this page"
        className={`fixed left-0 top-1/2 z-50 hidden -translate-y-1/2 py-3 transition-[opacity,visibility] duration-300 ease-out lg:block ${
          visible ? "opacity-100" : "invisible opacity-0"
        }`}
        onPointerLeave={() => setPicked(null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setPicked(null);
        }}
      >
        <ol>
          {sections.map(({ id, title }, i) => {
            const { scale, opacity } = STEPS[Math.abs(i - active)] ?? FAR;
            const named = open && i === active;
            return (
              <li
                key={id}
                className={SPREAD}
                style={{
                  transform: `translateY(${open ? (i - pivot) * (PITCH_OPEN - PITCH) : 0}px)`,
                }}
              >
                {/* The ::before is the click target. It grows in step with the
                    spread, so there are never gaps or overlaps between bars. */}
                <a
                  href={`#${id}`}
                  aria-label={title}
                  aria-current={i === current ? "location" : undefined}
                  className={`relative flex h-2.5 w-14 items-center pl-[22px] outline-none before:absolute before:inset-0 before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.23,1,0.32,1)] before:content-[''] motion-reduce:before:transition-none ${
                    open ? "before:scale-y-[2]" : ""
                  }`}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse" || i === picked) return;
                    playSound("tick");
                    pick(i);
                  }}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) pick(i);
                  }}
                >
                  <span
                    aria-hidden
                    className={`h-1 w-6 origin-left rounded-l-[1px] rounded-r-[2px] transition-[transform,opacity,background-color] duration-200 ease-out motion-reduce:transition-none ${
                      onDark ? "bg-fullwhite" : "bg-mainblue"
                    }`}
                    style={{ transform: `scaleX(${scale})`, opacity }}
                  />
                  {/* Fades with the overlay, but swaps at once from bar to bar. */}
                  <span
                    aria-hidden
                    className={`absolute left-[54px] top-1/2 -translate-y-1/2 whitespace-nowrap font-montreal text-lg font-medium leading-[22px] transition-opacity ease-out ${
                      onDark ? "text-fullwhite" : "text-black"
                    } ${named ? "opacity-100" : "pointer-events-none opacity-0"} ${
                      open ? "duration-0" : "duration-150"
                    }`}
                  >
                    {title}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </>,
    document.body,
  );
};

export default ScrollIndicator;
