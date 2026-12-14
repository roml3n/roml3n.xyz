import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * Dandelion seeds, painted once into canvases: a pappus of many fine,
 * tapering filaments (each with tiny side hairs near its tip), a long thin
 * beak, and a ridged brown achene. The pappus apex sits at the texture's
 * centre so sprites hang and spin from the parachute, like the real thing.
 */

const SIZE = 256;
const C = SIZE / 2;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

type View = "side" | "tilted" | "wisp";

function filament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  droop: number,
  squash: number,
) {
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length * squash;
  // Curves outward, tips sagging a touch.
  const cx = x + Math.cos(angle) * length * 0.55;
  const cy = y + Math.sin(angle) * length * 0.55 * squash - droop * 0.3;
  const tipY = ey + droop;

  const gradient = ctx.createLinearGradient(x, y, ex, tipY);
  gradient.addColorStop(0, "rgba(255,255,255,0.95)");
  gradient.addColorStop(0.7, "rgba(250,250,246,0.75)");
  gradient.addColorStop(1, "rgba(245,245,240,0.25)");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = rand(0.45, 0.9);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy, ex, tipY);
  ctx.stroke();

  // Branching hairs on the outer half of the filament.
  ctx.lineWidth = 0.35;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  const hairs = Math.floor(rand(3, 7));
  for (let i = 0; i < hairs; i += 1) {
    const t = rand(0.5, 0.95);
    const hx = x + (ex - x) * t;
    const hy = y + (tipY - y) * t;
    const side = Math.random() < 0.5 ? -1 : 1;
    const ha = angle + side * rand(0.35, 0.7);
    const hl = rand(4, 10) * (1 - t * 0.4);
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(ha) * hl, hy + Math.sin(ha) * hl * squash);
    ctx.stroke();
  }
}

function paintSeed(view: View) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.lineCap = "round";

  const beakLength = view === "tilted" ? 58 : rand(78, 92);
  const lean = view === "wisp" ? rand(-0.25, 0.25) : rand(-0.08, 0.08);
  const bx = C + Math.sin(lean) * beakLength;
  const by = C + Math.cos(lean) * beakLength;

  // Beak: a hair-thin stalk, darker toward the seed.
  const beak = ctx.createLinearGradient(C, C, bx, by);
  beak.addColorStop(0, "rgba(235,232,222,0.9)");
  beak.addColorStop(1, "rgba(120,96,64,0.95)");
  ctx.strokeStyle = beak;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(C, C);
  ctx.quadraticCurveTo(C + Math.sin(lean) * beakLength * 0.4 + 2, C + beakLength * 0.5, bx, by);
  ctx.stroke();

  // Achene: a slim ridged spindle, warm brown with a lit edge.
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-lean);
  const al = view === "tilted" ? 24 : 32;
  const aw = 4.2;
  const body = ctx.createLinearGradient(-aw, 0, aw, 0);
  body.addColorStop(0, "#5a4126");
  body.addColorStop(0.45, "#a47c4c");
  body.addColorStop(0.7, "#c9a06a");
  body.addColorStop(1, "#6b4d2c");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.bezierCurveTo(aw, al * 0.25, aw, al * 0.7, 0, al);
  ctx.bezierCurveTo(-aw, al * 0.7, -aw, al * 0.25, 0, -2);
  ctx.fill();
  // Tiny barbs and ridges along the top of the seed.
  ctx.strokeStyle = "rgba(60,40,20,0.6)";
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 6; i += 1) {
    const y = al * (0.1 + i * 0.07);
    ctx.beginPath();
    ctx.moveTo(-aw * 0.8, y);
    ctx.lineTo(aw * 0.8, y + 1.5);
    ctx.stroke();
  }
  ctx.restore();

  // Pappus: one to two hundred filaments.
  if (view === "side") {
    // Side-on parachute: a shallow bowl opening upward.
    for (let i = 0; i < 150; i += 1) {
      const a = -Math.PI / 2 + rand(-1.25, 1.25) * Math.pow(Math.random(), 0.35);
      filament(ctx, C, C, a, rand(62, 96), rand(2, 10), 1);
    }
  } else if (view === "tilted") {
    // Seen from above at an angle: a squashed starburst.
    for (let i = 0; i < 190; i += 1) {
      const a = rand(0, Math.PI * 2);
      filament(ctx, C, C, a, rand(60, 92), rand(0, 5), 0.48);
    }
  } else {
    // Windblown, lopsided and sparse.
    for (let i = 0; i < 110; i += 1) {
      const a = -Math.PI / 2 + rand(-1.5, 1.1);
      filament(ctx, C, C, a, rand(48, 100), rand(4, 14), 0.8);
    }
  }

  // A bright knot where the filaments meet.
  const knot = ctx.createRadialGradient(C, C, 0, C, C, 5);
  knot.addColorStop(0, "rgba(255,255,255,1)");
  knot.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = knot;
  ctx.fillRect(C - 6, C - 6, 12, 12);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createSeedTextures() {
  return [paintSeed("side"), paintSeed("side"), paintSeed("tilted"), paintSeed("wisp")];
}

/** Soft warm glow used for the halation when a seed catches the sun. */
export function createSeedGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,250,235,0.9)");
  g.addColorStop(0.15, "rgba(255,240,210,0.45)");
  g.addColorStop(0.45, "rgba(255,230,190,0.12)");
  g.addColorStop(1, "rgba(255,230,190,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
