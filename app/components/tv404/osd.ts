import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

/**
 * The set's own on-screen display, in a hand-drawn 5×7 pixel font so every
 * letter stays legible: each font pixel is a crisp block, the way an old
 * tuner's character generator drew them.
 */

// Rows top to bottom, five columns each.
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

/** Layout grid, in font pixels; the canvas draws each one SCALE texels wide. */
const W = 132;
const H = 99;
const SCALE = 4;

/** What the set says at each signal level, once an aerial has been touched. */
const TUNING_LINES: string[][] = [
  ["SEARCHING..."],
  ["SEARCHING..."],
  ["SOMETHING'S", "COMING THROUGH"],
  ["GETTING WARMER..."],
  ["ALMOST.", "DON'T BREATHE"],
  ["HOLD IT", "RIGHT THERE..."],
];

export interface OsdState {
  touched: boolean;
  dots: number;
}

export function createOsdTexture() {
  const canvas =
    typeof document === "undefined" ? undefined : document.createElement("canvas");
  const texture = new CanvasTexture(canvas as HTMLCanvasElement);
  // Blocks stay sharp up close; mipmaps keep them from shimmering on phones.
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  if (canvas) {
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    paintOsd(texture, { touched: false, dots: 0 });
  }
  return texture;
}

function textWidth(text: string, size: number) {
  return text.length * 6 * size - size;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  top: number,
  size: number,
) {
  let x = Math.round(centerX - textWidth(text, size) / 2);
  for (const char of text) {
    const glyph = GLYPHS[char] ?? GLYPHS[" "];
    glyph.forEach((row, gy) => {
      for (let gx = 0; gx < 5; gx += 1) {
        if (row[gx] === "1") {
          ctx.fillRect(
            (x + gx * size) * SCALE,
            (top + gy * size) * SCALE,
            size * SCALE,
            size * SCALE,
          );
        }
      }
    });
    x += 6 * size;
  }
}

/** Signal meter: five bars of rising height, the first `lit` of them filled. */
function drawBars(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  bottom: number,
  lit: number,
  barW: number,
  gap: number,
  step: number,
) {
  const left = Math.round(centerX - (5 * barW + 4 * gap) / 2);
  for (let i = 0; i < 5; i += 1) {
    const h = 3 + i * step;
    const x = left + i * (barW + gap);
    const y = bottom - h;
    if (i < lit) {
      ctx.fillRect(x * SCALE, y * SCALE, barW * SCALE, h * SCALE);
    } else {
      ctx.fillRect(x * SCALE, y * SCALE, barW * SCALE, SCALE);
      ctx.fillRect(x * SCALE, (bottom - 1) * SCALE, barW * SCALE, SCALE);
      ctx.fillRect(x * SCALE, y * SCALE, SCALE, h * SCALE);
      ctx.fillRect((x + barW - 1) * SCALE, y * SCALE, SCALE, h * SCALE);
    }
  }
}

export function paintOsd(texture: CanvasTexture, { touched, dots }: OsdState) {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cx = W / 2;

  if (!touched) {
    // Dark slab behind the text so it reads over the snow.
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(10 * SCALE, 21 * SCALE, (W - 20) * SCALE, 59 * SCALE);
    ctx.fillStyle = "#fff";
    drawText(ctx, "NO SIGNAL", cx, 26, 2);
    drawText(ctx, "MOVE THE ANTENNA", cx, 46, 1);
    drawText(ctx, "TO TUNE IN", cx, 55, 1);
    drawBars(ctx, cx, 75, 0, 5, 2, 2);
  } else {
    const lines = TUNING_LINES[Math.min(dots, TUNING_LINES.length - 1)];
    const lineH = 10;
    const blockH = lines.length * lineH + 12;
    const top = Math.round((H - blockH) / 2);
    // A lighter slab, so the picture rolling underneath still shows.
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(14 * SCALE, (top - 5) * SCALE, (W - 28) * SCALE, (blockH + 9) * SCALE);
    ctx.fillStyle = "#fff";
    lines.forEach((line, i) => drawText(ctx, line, cx, top + i * lineH, 1));
    drawBars(ctx, cx, top + blockH, dots, 3, 2, 1.5);
  }
  texture.needsUpdate = true;
}
