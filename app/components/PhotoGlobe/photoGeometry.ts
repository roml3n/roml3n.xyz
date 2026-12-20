import type { PhotoOrientation } from "@/app/data/photos";

// Sizes that follow a photo's orientation. Photos are 4:5 (portrait) or
// 5:4 (landscape); the print keeps one width and its photo window takes
// the photo's exact shape, so nothing is cropped beyond rounding and the
// frame and caption around it never change.
//
// Kept apart from Postcard so the globe (first load) can use it without
// pulling in the lightbox.

/** Print width in card units. */
export const CARD_W = 512;
/** White frame around the photo window, in card units. */
export const CARD_IMAGE_PAD = 16;
/** Print height minus its photo window: frame, gap and caption block. */
const CARD_CHROME_H = 119;

/** Photo window height over width: 5/4 portrait, 4/5 landscape. */
export function windowAspect(orientation: PhotoOrientation = "portrait") {
  return orientation === "landscape" ? 4 / 5 : 5 / 4;
}

/**
 * Photo window height in card units for a frame this thick: 600 portrait,
 * 384 landscape at the normal frame. Small screens thicken the frame, which
 * narrows the window, so its height follows to keep the exact shape.
 */
export function photoWindowHeight(
  orientation: PhotoOrientation = "portrait",
  pad = CARD_IMAGE_PAD,
) {
  return (CARD_W - pad * 2) * windowAspect(orientation);
}

/** Print height at scale 1, before the small-screen caption boost. */
export function baseCardHeight(orientation: PhotoOrientation = "portrait") {
  return CARD_CHROME_H + photoWindowHeight(orientation);
}

/** The globe card's face in its own pixels: lies on its side when landscape. */
export function globeFaceSize(orientation: PhotoOrientation = "portrait") {
  return orientation === "landscape"
    ? { width: 72, height: 58 }
    : { width: 58, height: 72 };
}
