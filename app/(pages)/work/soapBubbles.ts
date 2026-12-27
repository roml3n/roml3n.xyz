import type { Box } from "./liquidPath";

/*
 * The bubbles a fast mouse whips up in a LiquidTitle, like a hand through
 * thick soapy water.
 *
 * They bud off the edge of the highlight nearest the mouse and are thrown
 * outwards. They share its gradient and sit behind it, so each one looks like
 * a piece of the highlight coming loose. How many appear, and how hard they
 * are thrown, follows the speed of the mouse. The water is thick, so they slow
 * down quickly, then drift up and pop into a ring of droplets. The mouse
 * pushes them aside, and pops any it hits at speed.
 *
 * All speeds are in pixels per second.
 */

type Point = { x: number; y: number };
/** A point on the highlight's edge, and which way is out. */
type Edge = Point & { nx: number; ny: number };

type Bubble = Point & {
  vx: number;
  vy: number;
  r: number;
  lift: number;
  age: number;
  life: number;
  /** Seconds since it popped, or -1 while it is whole. */
  popped: number;
  phase: number;
  skin: SVGPathElement;
  glint: SVGCircleElement;
};

/** Slower than this the water only swells. */
const CALM = 220;
/** The speed at which it froths the most. */
const FAST = 2200;
const MAX_BUBBLES = 44;
/** How far from the highlight, and from its edge, the mouse still stirs. */
const WET = 10;
const EDGE_REACH = 48;
/** How quickly the water slows a bubble down, and how it lifts it. */
const DRAG = 4;
const LIFT = 46;
/** How far around the mouse bubbles are pushed. */
const PUSH_REACH = 34;
const GROW = 0.14;
const POP = 0.26;
const DROPLETS = 7;

const SVG = "http://www.w3.org/2000/svg";
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const inside = (b: Box, p: Point, room = 0) =>
  p.x > b.l - room && p.x < b.r + room && p.y > b.t - room && p.y < b.b + room;

/** 0 for a calm mouse, 1 for a fast one. */
export const vigour = (speed: number) => clamp((speed - CALM) / (FAST - CALM), 0, 1);

// An ellipse in plain coordinates: a transform would move the gradient too.
const ellipse = (x: number, y: number, rx: number, ry: number, angle: number) => {
  const dx = Math.cos(angle) * rx;
  const dy = Math.sin(angle) * rx;
  const n = (v: number) => v.toFixed(2);
  const arc = `A${n(rx)} ${n(ry)} ${n((angle * 180) / Math.PI)} 1 1`;
  return `M${n(x - dx)} ${n(y - dy)}${arc} ${n(x + dx)} ${n(y + dy)}${arc} ${n(x - dx)} ${n(y - dy)}Z`;
};

/** A spot on the outer edge of the boxes near a point, mostly the closest. */
const edgeNear = (boxes: Box[], p: Point): Edge | null => {
  if (!boxes.some((b) => inside(b, p, WET))) return null;
  let best: Edge | null = null;
  let bestScore = Infinity;
  for (const b of boxes) {
    if (b.r - b.l < 16) continue;
    const x = clamp(p.x + between(-20, 20), b.l + 8, b.r - 8);
    const y = clamp(p.y + between(-20, 20), b.t + 8, b.b - 8);
    const sides: Edge[] = [
      { x, y: b.t, nx: 0, ny: -1 },
      { x, y: b.b, nx: 0, ny: 1 },
      { x: b.l, y, nx: -1, ny: 0 },
      { x: b.r, y, nx: 1, ny: 0 },
    ];
    for (const side of sides) {
      const gap = Math.hypot(side.x - p.x, side.y - p.y);
      // Where two lines touch there is no edge.
      if (gap > EDGE_REACH || boxes.some((other) => other !== b && inside(other, side, 2))) continue;
      const score = gap * between(0.5, 1.5);
      if (score < bestScore) {
        best = side;
        bestScore = score;
      }
    }
  }
  return best;
};

export const createBubbles = ({
  layer,
  fill,
  getBoxes,
}: {
  layer: SVGGElement;
  /** The highlight's own paint. */
  fill: string;
  /** The highlight as it is now, one box per line. */
  getBoxes: () => Box[];
}) => {
  const bubbles: Bubble[] = [];
  let owed = 0;

  const add = (at: Edge, vx: number, vy: number) => {
    const skin = document.createElementNS(SVG, "path");
    const glint = document.createElementNS(SVG, "circle");
    skin.setAttribute("fill", fill);
    glint.setAttribute("fill", "#fff");
    glint.setAttribute("fill-opacity", "0.75");
    layer.append(skin, glint);
    bubbles.push({
      x: at.x, y: at.y, vx, vy, skin, glint,
      // Mostly small, now and then a big one.
      r: 2.5 + Math.random() ** 2 * 8,
      // Off the bottom edge, rising would take it straight back in.
      lift: at.ny > 0 ? 0 : LIFT,
      age: 0,
      life: between(0.45, 1.2),
      popped: -1,
      phase: between(0, Math.PI * 2),
    });
  };

  const pop = (b: Bubble) => {
    b.popped = 0;
    b.glint.remove();
    b.skin.setAttribute("fill", "none");
    b.skin.setAttribute("stroke", fill);
    b.skin.setAttribute("stroke-linecap", "round");
    b.skin.setAttribute("pathLength", String(DROPLETS));
    b.skin.setAttribute("stroke-dasharray", "0 1");
  };

  /** The mouse went from one point to another. */
  const stir = (from: Point, to: Point, speed: number) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    const force = vigour(speed);
    if (!distance || !force) return;
    const ux = dx / distance;
    const uy = dy / distance;
    const pace = Math.min(speed, FAST);

    for (const b of bubbles) {
      if (b.popped >= 0) continue;
      // The nearest the mouse came to the bubble on its way.
      const along = clamp((b.x - from.x) * ux + (b.y - from.y) * uy, 0, distance);
      const ox = b.x - (from.x + ux * along);
      const oy = b.y - (from.y + uy * along);
      const gap = Math.hypot(ox, oy);
      if (gap > PUSH_REACH) continue;
      if (gap < b.r + 3 && b.age > GROW && force > 0.25) {
        pop(b);
        continue;
      }
      const push = (1 - gap / PUSH_REACH) * pace * 0.12;
      b.vx += (ux * 0.6 + ox / (gap || 1)) * push;
      b.vy += (uy * 0.6 + oy / (gap || 1)) * push;
    }

    owed += distance * (0.02 + 0.055 * force);
    const count = Math.floor(owed);
    owed -= count;
    if (!count) return;
    const boxes = getBoxes();
    for (let i = 0; i < count && bubbles.length < MAX_BUBBLES; i++) {
      const t = Math.random();
      const edge = edgeNear(boxes, { x: from.x + dx * t, y: from.y + dy * t });
      if (!edge) continue;
      // Always outwards, hard enough to clear the swell, and carried along
      // the edge by the stroke.
      const out = 70 + pace * between(0.05, 0.15);
      const drift = (ux * -edge.ny + uy * edge.nx) * pace * between(0.04, 0.16);
      add(edge, edge.nx * out - edge.ny * drift, edge.ny * out + edge.nx * drift);
    }
  };

  /** Moves everything on; false once the water is clear. */
  const step = (dt: number) => {
    const slow = Math.exp(-DRAG * dt);
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt;
      b.vx *= slow;
      b.vy = b.vy * slow - b.lift * dt;
      b.x += (b.vx + Math.sin(b.phase + b.age * 7) * 8) * dt;
      b.y += b.vy * dt;

      if (b.popped >= 0) b.popped += dt;
      else if (b.age > b.life) pop(b);

      if (b.popped >= POP) {
        b.skin.remove();
        bubbles.splice(i, 1);
        continue;
      }

      if (b.popped >= 0) {
        // The skin breaks into droplets that fly out and shrink.
        const t = b.popped / POP;
        const out = 1 - (1 - t) ** 3;
        const r = b.r * (1 + out * 0.9) + out * 3;
        b.skin.setAttribute("d", ellipse(b.x, b.y, r, r, 0));
        b.skin.setAttribute("stroke-width", ((1 - t) * (2 + b.r * 0.3)).toFixed(2));
        continue;
      }

      const t = Math.min(b.age / GROW, 1);
      const r = b.r * (1 - (1 - t) ** 3);
      // Speed stretches it the way it is going.
      const stretch = Math.min(Math.hypot(b.vx, b.vy) / 1400, 0.28);
      b.skin.setAttribute(
        "d",
        ellipse(b.x, b.y, r * (1 + stretch), r * (1 - stretch), Math.atan2(b.vy, b.vx)),
      );
      b.glint.setAttribute("cx", (b.x - r * 0.35).toFixed(2));
      b.glint.setAttribute("cy", (b.y - r * 0.35).toFixed(2));
      b.glint.setAttribute("r", (r * 0.2).toFixed(2));
    }
    return bubbles.length > 0;
  };

  const clear = () => {
    bubbles.length = 0;
    owed = 0;
    layer.replaceChildren();
  };

  return { stir, step, clear };
};
