"use client";

import { memo } from "react";
import Image from "next/image";
import { playSound } from "@/app/components/sound/uiSound";
import type { PhotoOrientation } from "@/app/data/photos";
import { globeFaceSize } from "./photoGeometry";

export interface GlobeCardElements {
  button: HTMLButtonElement;
  face: HTMLDivElement;
}

interface GlobeCardProps {
  id: string;
  imageAlt: string;
  imageSrc: string;
  /** Landscape photos get a card on its side. */
  orientation?: PhotoOrientation;
  /** Pose for the server render and first paint; the globe's animation loop
   *  owns `transform`, `box-shadow`, clickability and tab order after that. */
  initialTransform: string;
  initialShadow: string;
  initialClickable: boolean;
  initialTabbable: boolean;
  /** Load now at high priority: one of the front cards the LCP lands on. */
  eager?: boolean;
  selected?: boolean;
  hidden?: boolean;
  register: (id: string, elements: GlobeCardElements | null) => void;
  onSelect: (id: string) => void;
}

/**
 * One photo on the globe. Rendered once: per-frame pose updates are written
 * to the DOM by `PhotoGlobe`'s animation loop, so these props never change
 * while the globe spins and the memo keeps React out of the frame budget.
 */
export const GlobeCard = memo(function GlobeCard({
  id,
  imageAlt,
  imageSrc,
  orientation = "portrait",
  initialTransform,
  initialShadow,
  initialClickable,
  initialTabbable,
  eager = false,
  selected = false,
  hidden = false,
  register,
  onSelect,
}: GlobeCardProps) {
  return (
    <button
      // The browser re-serializes the float-heavy inline transform, so its
      // text never matches the server's; the animation loop rewrites it on
      // the first frame anyway.
      suppressHydrationWarning
      type="button"
      data-globe-card=""
      data-clickable={initialClickable ? "" : undefined}
      aria-pressed={selected}
      aria-label={`View ${imageAlt}`}
      aria-hidden={initialClickable ? undefined : true}
      tabIndex={initialTabbable ? 0 : -1}
      onClick={(event) => {
        if (event.currentTarget.hasAttribute("data-clickable")) {
          playSound("open");
          onSelect(id);
        }
      }}
      className="globe-card absolute left-1/2 top-1/2 appearance-none border-0 bg-transparent p-0 outline-none focus:outline-none focus-visible:outline-none"
      style={{
        transform: initialTransform,
        transformOrigin: "center",
        touchAction: "none",
        visibility: hidden ? "hidden" : "visible",
        willChange: "transform",
      }}
    >
      <div
        ref={(face) => {
          // Child refs attach before the parent's, so reach the button
          // through the DOM rather than a second ref.
          const button = face?.parentElement;

          if (face && button instanceof HTMLButtonElement) {
            register(id, { button, face });
          }

          return () => register(id, null);
        }}
        suppressHydrationWarning
        className="globe-card-face relative overflow-hidden rounded-[6px] border border-black/10 [corner-shape:squircle]"
        style={{
          ...globeFaceSize(orientation),
          // Just enough rounding to read at this size without going soft.
          borderRadius: 6,
          boxShadow: initialShadow,
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[5px] [corner-shape:squircle]">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            draggable={false}
            className="pointer-events-none select-none object-cover"
            sizes={`${globeFaceSize(orientation).width}px`}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
          />
        </div>
      </div>
    </button>
  );
});
