/*
 * One IntersectionObserver for every reveal on the page.
 *
 * An element reveals once: the observer sets data-revealed (the CSS in
 * globals.css does the rest) and lets it go. Elements that come into view in
 * the same frame are staggered in reading order, so a row of images or a run
 * of paragraphs cascades, while something scrolling in alone starts at once.
 * An explicit index (data-reveal-index) wins over the batch order.
 *
 * Anything already above the viewport (a reload halfway down the page) is
 * revealed without waiting, so scrolling back up never finds blank space.
 */

declare global {
  interface Window {
    __revealReady?: boolean;
  }
}

/** The most elements one batch staggers; later ones start with the last. */
const MAX_STAGGER = 6;

const callbacks = new Map<Element, (() => void) | undefined>();
let observer: IntersectionObserver | null = null;

const reveal = (el: Element, batchIndex: number) => {
  if (el instanceof HTMLElement && el.dataset.revealIndex === undefined) {
    el.style.setProperty("--reveal-i", String(Math.min(batchIndex, MAX_STAGGER)));
  }
  el.setAttribute("data-revealed", "");
  observer?.unobserve(el);
  const done = callbacks.get(el);
  callbacks.delete(el);
  done?.();
};

const getObserver = () => {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      const entering = entries
        .filter((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left,
        );
      let batch = 0;
      for (const entry of entering) {
        // Above the viewport: show it as it is, with no stagger.
        reveal(entry.target, entry.isIntersecting ? batch++ : 0);
      }
    },
    // Reveal a little after the element's top edge clears the bottom of the
    // screen, so the motion happens where the eye already is.
    { rootMargin: "0px 0px -10% 0px" },
  );
  return observer;
};

/** Watch an element; returns the cleanup. `onReveal` runs once, on reveal. */
export const observeReveal = (el: Element, onReveal?: () => void) => {
  if (typeof IntersectionObserver === "undefined") {
    el.setAttribute("data-revealed", "");
    onReveal?.();
    return () => {};
  }
  window.__revealReady = true;
  callbacks.set(el, onReveal);
  getObserver().observe(el);
  return () => {
    callbacks.delete(el);
    observer?.unobserve(el);
  };
};
