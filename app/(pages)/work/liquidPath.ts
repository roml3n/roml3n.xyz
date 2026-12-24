/*
 * The shape behind LiquidTitle: several boxes (one per line of highlighted
 * text) melted into a single outline.
 *
 * Every point around the boxes gets a signed distance to the nearest edge.
 * Where two boxes meet at an angle their distances are blended, which rounds
 * the inner corner the way two drops of liquid join; where their edges run on
 * in line they are left alone, so flush sides stay flat. The outline is the
 * line where the distance is zero, traced with marching squares and returned
 * as an SVG path, so it stays sharp at any zoom.
 */

/** Left, top, right, bottom. */
export type Box = { l: number; t: number; r: number; b: number };

/** A swell in the outline around a point, e.g. the mouse. */
export type Swell = { x: number; y: number; amount: number };

/** Corner radius, and the radius of the curve where two boxes join. */
export const RADIUS = 12;
/** How far around the mouse the outline swells. */
export const SWELL_REACH = 30;
/** Grid size: smaller is smoother and slower. */
const CELL = 4;
/** Room around the boxes for the swell. */
const MARGIN = 28;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

const boxDistance = (b: Box, x: number, y: number) => {
  const dx = Math.max(b.l - x, x - b.r);
  const dy = Math.max(b.t - y, y - b.b);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
};

// A corner that touches another box squares off, so stacked lines with the
// same edge read as one straight side. It rounds as the edges part.
const cornerRadii = (boxes: Box[], i: number) => {
  const b = boxes[i];
  const max = Math.max(0, Math.min(RADIUS, (b.r - b.l) / 2, (b.b - b.t) / 2));
  const at = (x: number, y: number) => {
    let gap = max;
    boxes.forEach((other, j) => {
      if (j !== i && other.r - other.l > 1) gap = Math.min(gap, boxDistance(other, x, y));
    });
    return clamp(gap, 0, max);
  };
  // [top left, top right, bottom left, bottom right]
  return [at(b.l, b.t), at(b.r, b.t), at(b.l, b.b), at(b.r, b.b)];
};

export const liquidPath = (boxes: Box[], swell?: Swell): string => {
  const live = boxes.filter((b) => b.r - b.l > 0.5 && b.b - b.t > 0.5);
  if (!live.length) return "";

  const x0 = Math.min(...live.map((b) => b.l)) - MARGIN;
  const y0 = Math.min(...live.map((b) => b.t)) - MARGIN;
  const cols = Math.ceil((Math.max(...live.map((b) => b.r)) + MARGIN - x0) / CELL) + 1;
  const rows = Math.ceil((Math.max(...live.map((b) => b.b)) + MARGIN - y0) / CELL) + 1;
  const radii = live.map((_, i) => cornerRadii(live, i));
  const field = new Float32Array(cols * rows);

  for (let row = 0; row < rows; row++) {
    const y = y0 + row * CELL;
    for (let col = 0; col < cols; col++) {
      const x = x0 + col * CELL;
      let d = 0;
      let nx = 0;
      let ny = 0;

      for (let i = 0; i < live.length; i++) {
        const b = live[i];
        const px = x - (b.l + b.r) / 2;
        const py = y - (b.t + b.b) / 2;
        const rad = radii[i][(py > 0 ? 2 : 0) + (px > 0 ? 1 : 0)];
        const qx = Math.abs(px) - (b.r - b.l) / 2 + rad;
        const qy = Math.abs(py) - (b.b - b.t) / 2 + rad;
        const ox = Math.max(qx, 0);
        const oy = Math.max(qy, 0);
        const len = Math.hypot(ox, oy);
        const e = len + Math.min(Math.max(qx, qy), 0) - rad;
        // Which way the nearest edge faces.
        let mx = len > 0 ? ox / len : qx > qy ? 1 : 0;
        let my = len > 0 ? oy / len : qx > qy ? 0 : 1;
        if (px < 0) mx = -mx;
        if (py < 0) my = -my;

        if (i === 0) {
          d = e;
          nx = mx;
          ny = my;
          continue;
        }
        const angle = clamp(1 - (nx * mx + ny * my), 0, 1);
        const k = RADIUS * angle * angle;
        const u = Math.max(k - d, 0);
        const v = Math.max(k - e, 0);
        const nearest = Math.min(d, e);
        // Inside either box there is nothing to round.
        if (nearest > 0 && u > 0 && v > 0) {
          const h = Math.hypot(u, v);
          nx = (nx * u + mx * v) / h;
          ny = (ny * u + my * v) / h;
          d = k - h;
        } else {
          if (e < d) {
            nx = mx;
            ny = my;
          }
          d = nearest;
        }
      }

      if (swell && swell.amount) {
        const sx = x - swell.x;
        const sy = y - swell.y;
        d -= swell.amount * Math.exp(-(sx * sx + sy * sy) / (2 * SWELL_REACH * SWELL_REACH));
      }
      // Never exactly on the line, so every crossing sits on one grid edge.
      field[row * cols + col] = d === 0 ? 1e-4 : d;
    }
  }

  return trace(field, cols, rows, x0, y0);
};

// Marching squares. Each crossing is keyed by the grid edge it sits on, and
// each cell links the crossing where the outline enters to where it leaves.
const trace = (f: Float32Array, cols: number, rows: number, x0: number, y0: number) => {
  const next = new Map<number, number>();
  const horizontal = (c: number, r: number) => (r * cols + c) * 2;
  const vertical = (c: number, r: number) => (r * cols + c) * 2 + 1;

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i = r * cols + c;
      const tl = f[i] < 0;
      const tr = f[i + 1] < 0;
      const bl = f[i + cols] < 0;
      const br = f[i + cols + 1] < 0;
      if (tl === tr && tl === bl && tl === br) continue;

      const top = horizontal(c, r);
      const bottom = horizontal(c, r + 1);
      const left = vertical(c, r);
      const right = vertical(c + 1, r);
      // Going round the cell clockwise, the outline leaves where inside turns
      // to outside and enters where outside turns to inside.
      const exits: number[] = [];
      const enters: number[] = [];
      const step = (a: boolean, b: boolean, edge: number) => {
        if (a && !b) exits.push(edge);
        else if (!a && b) enters.push(edge);
      };
      step(tl, tr, top);
      step(tr, br, right);
      step(br, bl, bottom);
      step(bl, tl, left);

      if (exits.length === 1) {
        next.set(exits[0], enters[0]);
      } else {
        // A saddle: join the inside corners if the middle is inside.
        const middle = f[i] + f[i + 1] + f[i + cols] + f[i + cols + 1] < 0;
        const pairs: [number, number][] = tl
          ? middle
            ? [[top, right], [bottom, left]]
            : [[top, left], [bottom, right]]
          : middle
            ? [[right, bottom], [left, top]]
            : [[right, top], [left, bottom]];
        pairs.forEach(([from, to]) => next.set(from, to));
      }
    }
  }

  const point = (key: number): [number, number] => {
    const i = key >> 1;
    const c = i % cols;
    const r = (i - c) / cols;
    const down = key & 1;
    const a = f[i];
    const t = a / (a - f[i + (down ? cols : 1)]);
    return [x0 + (c + (down ? 0 : t)) * CELL, y0 + (r + (down ? t : 0)) * CELL];
  };
  const n = (v: number) => v.toFixed(2);

  let path = "";
  while (next.size) {
    const start = next.keys().next().value as number;
    const loop: [number, number][] = [];
    for (let key: number | undefined = start; key !== undefined; ) {
      const to: number | undefined = next.get(key);
      if (to === undefined) break;
      next.delete(key);
      loop.push(point(key));
      key = to;
    }
    if (loop.length < 3) continue;
    // Curves through the midpoints smooth out the grid.
    const mid = (a: [number, number], b: [number, number]) =>
      `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
    path += `M${mid(loop[loop.length - 1], loop[0])}`;
    loop.forEach((p, i) => {
      path += `Q${n(p[0])} ${n(p[1])} ${mid(p, loop[(i + 1) % loop.length])}`;
    });
    path += "Z";
  }
  return path;
};
