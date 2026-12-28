"use client";

import { motion, useReducedMotion } from "framer-motion";

import { PHOTO_GLOBE_EASE } from "@/app/components/PhotoGlobe/photoGlobeMotion.defaults";

/*
 * The site's one page overlay: a faint dark wash with an 8px blur, behind
 * every lightbox and the scroll indicator's titles. It fills its positioned
 * parent, or the screen with className="fixed ...".
 *
 * The blur radius stays fixed and only opacity animates, which the compositor
 * can do without re-blurring the page every frame.
 */

const ease = [...PHOTO_GLOBE_EASE] as [number, number, number, number];

const PageOverlay = ({
  shown = true,
  className = "absolute",
}: {
  /** Fades in on mount; set to false to fade it out. */
  shown?: boolean;
  className?: string;
}) => {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className={`inset-0 bg-[rgba(5,9,15,0.28)] ${className}`}
      style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: shown ? 1 : 0 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.2, ease } }}
      transition={{ duration: reduce ? 0 : shown ? 0.45 : 0.3, ease }}
    />
  );
};

export default PageOverlay;
