import type React from "react";
import type { Screen, ScreenBoxData } from "./ScreenShowcase";

/*
 * Where things sit in a screen box and on the page. Boxes are described in
 * Figma pixels; here they become percentages and container units (the box is
 * 100cqw wide), so a box scales as one picture.
 */

export const cq = (px: number, frame: number) => `${(px / frame) * 100}cqw`;

export const screenSlot = (
  s: Pick<Screen, "x" | "y" | "w" | "h">,
  { width: W, height: H }: Pick<ScreenBoxData, "width" | "height">,
): React.CSSProperties => ({
  left: `${(s.x / W) * 100}%`,
  top: `${(s.y / H) * 100}%`,
  width: `${(s.w / W) * 100}%`,
  height: `${(s.h / H) * 100}%`,
});

export const boxRadius = (s: Pick<Screen, "radius">, W: number) => {
  const [top, bottom] = typeof s.radius === "number" ? [s.radius, s.radius] : s.radius;
  return `${cq(top, W)} ${cq(top, W)} ${cq(bottom, W)} ${cq(bottom, W)}`;
};

export const boxShadow = (s: Pick<Screen, "shadow">, W: number) => {
  const [x, y, blur, colour] = s.shadow;
  return `${cq(x, W)} ${cq(y, W)} ${cq(blur, W)} 0 ${colour}`;
};

export const vignetteShadow = ({ vignette, width: W }: Pick<ScreenBoxData, "vignette" | "width">) =>
  vignette.map(([x, y, b, c]) => `inset ${cq(x, W)} ${cq(y, W)} ${cq(b, W)} 0 ${c}`).join(", ");

export type Rect = { left: number; top: number; width: number; height: number };

export const toRect = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

// The transform that puts a box drawn at `to` over `from` (scaled from its
// top left corner), so flights only ever animate transforms.
export const fromTo = (from: Rect, to: Rect) => ({
  x: from.left - to.left,
  y: from.top - to.top,
  scaleX: from.width / to.width,
  scaleY: from.height / to.height,
});
