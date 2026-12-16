/**
 * The CRT tube outline: a 4:3 rectangle with tight corners whose four sides
 * bow gently outward (fattest at the middle of each edge, none at the
 * corners), like an old phone or TV face. Shared by the glass shader, the
 * frame opening, the well, the glow and the video's clip-path so every layer
 * lines up.
 */

/** How far each side bulges at its middle, as a fraction of the half size. */
export const TUBE_BULGE_X = 0.045;
export const TUBE_BULGE_Y = 0.06;
/** Corner radius, as a fraction of the half height. */
export const TUBE_RADIUS = 0.12;

/**
 * Bows a point on the base rounded rectangle outward. (hw, hh) is the base
 * rectangle's half size.
 */
function bulge(x: number, y: number, hw: number, hh: number): [number, number] {
  const ty = Math.min(1, (y / hh) ** 2);
  const tx = Math.min(1, (x / hw) ** 2);
  return [x * (1 + TUBE_BULGE_X * (1 - ty)), y * (1 + TUBE_BULGE_Y * (1 - tx))];
}

/**
 * Points around the outline for a box of w × h (the bulges reach exactly to
 * its edges), counter-clockwise, centred on the origin.
 */
export function tubeOutline(w: number, h: number, perSide = 24) {
  const hw = w / 2 / (1 + TUBE_BULGE_X);
  const hh = h / 2 / (1 + TUBE_BULGE_Y);
  const r = TUBE_RADIUS * (h / 2);
  const base: [number, number][] = [];
  const arc = 8;
  const corners: [number, number, number][] = [
    [hw - r, hh - r, 0],
    [-(hw - r), hh - r, Math.PI / 2],
    [-(hw - r), -(hh - r), Math.PI],
    [hw - r, -(hh - r), (3 * Math.PI) / 2],
  ];

  corners.forEach(([cx, cy, start], i) => {
    // Straight run into this corner (subdivided so the bulge can bend it).
    const [px, py] = i === 0 ? [hw, -(hh - r)] : [corners[i - 1][0], corners[i - 1][1]];
    const from: [number, number] =
      i === 0 ? [px, py] : [px + r * Math.cos(start), py + r * Math.sin(start)];
    const to: [number, number] = [cx + r * Math.cos(start), cy + r * Math.sin(start)];
    for (let s = 0; s < perSide; s += 1) {
      const t = s / perSide;
      base.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
    }
    for (let s = 0; s < arc; s += 1) {
      const a = start + (s / arc) * (Math.PI / 2);
      base.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  });

  return base.map(([x, y]) => bulge(x, y, hw, hh));
}

/** The outline as a CSS `path()` for a w × h px box (origin top-left). */
export function tubeClipPath(w: number, h: number) {
  const points = tubeOutline(w, h).map(
    ([x, y]) => `${(x + w / 2).toFixed(1)} ${(h / 2 - y).toFixed(1)}`,
  );
  return `path('M ${points.join(" L ")} Z')`;
}

/**
 * GLSL: signed distance to the outline, in units of the half height
 * (negative inside). `p` is the point with the half height = 1 and
 * x in [-aspect, aspect].
 */
export function tubeSdfGlsl() {
  const f = (n: number) => n.toFixed(4);
  return /* glsl */ `
    float tubeSdf(vec2 p, float aspect) {
      float hw = aspect / (1.0 + ${f(TUBE_BULGE_X)});
      float hh = 1.0 / (1.0 + ${f(TUBE_BULGE_Y)});
      // Undo the bulge (two fixed-point steps are plenty for a few %).
      vec2 q = p;
      for (int i = 0; i < 2; i++) {
        float ty = min(1.0, (q.y / hh) * (q.y / hh));
        float tx = min(1.0, (q.x / hw) * (q.x / hw));
        q = vec2(
          p.x / (1.0 + ${f(TUBE_BULGE_X)} * (1.0 - ty)),
          p.y / (1.0 + ${f(TUBE_BULGE_Y)} * (1.0 - tx))
        );
      }
      float r = ${f(TUBE_RADIUS)};
      vec2 d = abs(q) - vec2(hw, hh) + r;
      return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
    }
  `;
}
