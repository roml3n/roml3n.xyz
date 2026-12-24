import type { Screen, ScreenBoxData } from "../ScreenShowcase";

/*
 * The Pawa case study's image boxes, placed as in the Figma frame
 * ("/pawa-website"). Positions and sizes are in the frame's pixels; ScreenBox
 * scales them. Only the old mega menu opens in the lightbox.
 */

const IMG = "/images/work/pawa-website";

const HALF = "(min-width: 1440px) 640px, (min-width: 768px) 45vw, 90vw";

const PANEL: Screen["shadow"] = [0, 2, 24, "#0000001f"];
const DEEP: Screen["shadow"] = [0, 8, 32, "#00000047"];
const NONE: Screen["shadow"] = [0, 0, 0, "#00000000"];

const oldMenu = (name: string, alt: string, height: number, y: number, h: number): Screen => ({
  src: `${IMG}/old-menu-${name}.webp`,
  alt,
  width: 2450,
  height,
  x: 10,
  y,
  w: 472,
  h,
  radius: 8,
  shadow: PANEL,
  sizes: "(min-width: 1440px) 480px, (min-width: 768px) 36vw, 88vw",
  openRadius: 12,
  openSizes: "(min-width: 768px) 90vw, 95vw",
});

export const OLD_MENU: ScreenBoxData = {
  id: "old-menu",
  background: `${IMG}/bg-menu.webp`,
  width: 492,
  height: 490,
  vignette: [[0, 0, 64, "#ffffff"]],
  screens: [
    oldMenu("offerings", "The old Our Cloud Offerings menu: five links beside a block of text", 520, 71.87, 94),
    oldMenu("pillars", "The old Our Cloud Solution Pillars menu: seven links beside a block of text", 664, 181.87, 117),
    oldMenu("initiatives", "The old Our Initiatives menu: six campaign links beside a block of text", 520, 314.87, 94),
  ],
};

export const MENU_PROTOTYPE: ScreenBoxData = {
  id: "menu-prototype",
  background: `${IMG}/bg-streaks.webp`,
  width: 792,
  height: 490,
  vignette: [[0, 0, 74, "#ffffff"]],
  screens: [
    {
      src: `${IMG}/mega-menu-interaction.webp`,
      alt: "Prototype of the new mega menu opening on hover, with every offering laid out as cards",
      width: 800,
      height: 372,
      x: 16,
      y: 68.16,
      w: 761,
      h: 354,
      radius: 12,
      shadow: NONE,
      interactive: false,
      unoptimized: true,
    },
  ],
};

const concept = (n: 1 | 2 | 3, alt: string, at: Pick<Screen, "x" | "y" | "w" | "h" | "radius">): Screen => ({
  src: `${IMG}/light-concept-${n}.webp`,
  alt,
  width: 900,
  height: n === 3 ? 1129 : 1084,
  shadow: PANEL,
  interactive: false,
  sizes: "(min-width: 1440px) 400px, 31vw",
  ...at,
});

export const LIGHT_CONCEPT: ScreenBoxData = {
  id: "light-concept",
  background: `${IMG}/bg-streaks-wide.webp`,
  width: 1300,
  height: 490,
  vignette: [[0, 0, 74, "#ffffff"]],
  screens: [
    concept(1, "The light concept's homepage hero, on white with sky blue accents", { x: 34, y: 40.87, w: 382, h: 460, radius: [8, 0] }),
    concept(2, "The light concept's solutions and partners sections", { x: 447, y: -12.13, w: 400, h: 513, radius: 0 }),
    concept(3, "The light concept's pricing plans and footer", { x: 877, y: -12.13, w: 382, h: 476, radius: [0, 8] }),
  ],
};

const tile = (name: string, alt: string, height: number, at: Pick<Screen, "x" | "y" | "w" | "h" | "radius">): ScreenBoxData => ({
  id: `ui-${name}`,
  background: `${IMG}/bg-ui.webp`,
  width: 632,
  height: 412.656,
  vignette: [[0, 0, 24, "#ffffff1a"]],
  screens: [
    {
      src: `${IMG}/ui-${name}.webp`,
      alt,
      width: 1280,
      height,
      shadow: DEEP,
      interactive: false,
      sizes: HALF,
      ...at,
    },
  ],
});

export const ILLUSTRATIONS: ScreenBoxData[] = [
  tile("learning", "Learning and collaboration section, with line illustrations of hands and connected people", 958, { x: 38, y: 26.27, w: 621, h: 465, radius: 16 }),
  tile("recovery", "Backup and disaster recovery page, with five small technical illustrations", 836, { x: 28, y: 18.62, w: 576, h: 376, radius: 16 }),
  tile("values", "Company values as bento cards, each with its own line illustration", 835, { x: 40, y: -82.38, w: 702, h: 458, radius: 16 }),
  tile("chromebooks", "Chromebooks page, with a folded laptop drawn in blue planes", 942, { x: 0, y: -47.7, w: 603, h: 444, radius: [0, 16] }),
  tile("partners", "Partner logos and testimonials", 836, { x: 0, y: -0.35, w: 632, h: 412.656, radius: 4 }),
  tile("workspace", "Why work with Google Workspace section, with a grid of lights around a padlock", 835, { x: 14, y: -33.73, w: 604, h: 394, radius: 16 }),
  tile("footer", "The site footer, with links, contacts and a newsletter sign-up", 729, { x: 21, y: -0.35, w: 590, h: 336, radius: [0, 16] }),
  tile("business", "Google Workspace for Business page, with app icons orbiting the Google logo", 1000, { x: 48, y: -42.04, w: 539, h: 421, radius: [0, 16] }),
  tile("mobile", "Mobile workforce page, with a phone, tablet, laptop and monitor drawn in blue", 968, { x: 28, y: -59.04, w: 586, h: 443, radius: [0, 16] }),
  tile("solutions", "Solutions section as six bento cards with custom icons", 913, { x: 16, y: -42.7, w: 600, h: 428, radius: [0, 16] }),
];
