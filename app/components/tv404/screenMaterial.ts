import { CanvasTexture, NearestFilter, ShaderMaterial } from "three";

import { tubeSdfGlsl } from "./tubeShape";

/**
 * The CRT picture. One `uSignal` (0–1) drives everything:
 * - mchele: per-pixel static that thins out as the signal improves;
 * - kurukaruka: the picture rolling vertically, with the black blanking bar
 *   sliding through, slowing to a jitter near full signal;
 * - tearing and ghosting on the weak end.
 * The picture under the static is a black-and-white test card.
 * `uLock` fades the picture out and the glass to see-through: the video sits
 * behind the canvas, so the glass's reflections land on top of it and
 * anything flying in front of the TV stays in front.
 */
export function createScreenMaterial(aspect: number) {
  const a = aspect.toFixed(4);
  return new ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uSignal: { value: 0 },
      uLock: { value: 0 },
      uRoll: { value: 1 },
      uPower: { value: 0 },
      uOsd: { value: createOsdTexture() },
      uOsdAmount: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vViewPos = view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uSignal;
      uniform float uLock;
      uniform float uRoll;
      uniform float uPower;
      uniform sampler2D uOsd;
      uniform float uOsdAmount;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Black-and-white test card.
      float testCard(vec2 uv) {
        vec2 c = uv - 0.5;
        c.x *= ${a};
        float r = length(c);

        // Mid-grey field with a fine grid.
        vec2 g = abs(fract(uv * vec2(16.0, 12.0)) - 0.5);
        float grid = step(0.46, max(g.x, g.y));
        float v = mix(0.42, 0.85, grid);

        // Big circle with a darker disc inside.
        float ring = smoothstep(0.012, 0.0, abs(r - 0.36));
        v = mix(v, 0.18, step(r, 0.355) * 0.85);

        // Grey-step band through the middle.
        if (abs(c.y) < 0.11 && abs(c.x) < 0.33) {
          v = floor((c.x + 0.33) / 0.66 * 6.0) / 5.0;
        }

        // Cross hair and centre dot.
        float cross = step(abs(c.x), 0.004) + step(abs(c.y), 0.004);
        v = mix(v, 1.0, clamp(cross, 0.0, 1.0) * step(r, 0.36) * step(0.12, abs(c.y) + step(0.33, abs(c.x))));
        v = mix(v, 1.0, ring);
        v = mix(v, 1.0, smoothstep(0.03, 0.025, r));
        return v;
      }

      ${tubeSdfGlsl()}

      void main() {
        float s = clamp(uSignal, 0.0, 1.0);
        float weak = 1.0 - s;

        // Convex tube: the picture bows outward (barrel distortion), so it
        // reads as curved glass rather than a flat panel.
        vec2 e0 = vUv - 0.5;
        // Like a magnifying glass: the middle is enlarged, the edges squeezed.
        vec2 uv = 0.5 + e0 * 0.9 * (1.0 + 0.55 * dot(e0, e0));

        // Kurukaruka: vertical roll, fast when the signal is weak.
        float rollSpeed = pow(weak, 1.6) * 0.9 * uRoll;
        float roll = fract(uTime * rollSpeed);
        float jitter = (hash(vec2(floor(uTime * 24.0), 3.1)) - 0.5) * 0.006 * smoothstep(0.6, 1.0, s) * (1.0 - smoothstep(0.97, 1.0, s));
        float v = fract(uv.y + roll + jitter);

        // The blanking bar rolling through.
        float bar = smoothstep(0.0, 0.03, v) * smoothstep(1.0, 0.94, v);
        bar = mix(1.0, bar, step(0.002, rollSpeed));

        // Horizontal tearing on weak lines.
        float line = floor(v * 220.0);
        float tear = (hash(vec2(line, floor(uTime * 30.0))) - 0.5) * 0.06 * pow(weak, 2.0);
        float wave = sin(v * 18.0 + uTime * 6.0) * 0.012 * weak;
        vec2 p = vec2(uv.x + tear + wave, v);

        // Picture plus a ghost offset to the right.
        float pic = testCard(p);
        float ghost = testCard(p - vec2(0.035, 0.0));
        pic = mix(pic, pic * 0.75 + ghost * 0.35, weak);
        pic *= bar;

        // Mchele.
        float n = hash(floor(uv * vec2(320.0, 240.0)) + fract(uTime * 61.0) * 97.0);
        float snow = mix(n, n * n, 0.35);
        float picVisible = smoothstep(0.08, 0.9, s);
        float lum = mix(snow, pic, picVisible);
        lum += (n - 0.5) * 0.18 * weak * picVisible;

        // On-screen instructions in chunky pixels, until an aerial is touched.
        vec4 osd = texture2D(uOsd, clamp(uv, 0.0, 1.0));
        lum = mix(lum, osd.r, osd.a * uOsdAmount);

        // Scanlines follow the curved picture.
        float scan = 0.86 + 0.14 * sin(uv.y * 3.14159 * 240.0);

        // Tube outline: a 4:3 rectangle with tight corners whose sides bow
        // gently outward (see tubeShape.ts). tube < 0 inside, 0 on the
        // outline, in units of the half height.
        float tube = tubeSdf((vUv - 0.5) * 2.0 * vec2(${a}, 1.0), ${a});
        // Outside the tube outline the flat plane must not show at all.
        if (tube > 0.0) discard;

        // Vignette: a gentle overall falloff, then darkening as the glass
        // rolls away toward its outline, strongest in the corners.
        vec2 e = vUv - 0.5;
        float vignette = 1.0 - dot(e, e) * 0.6;
        vignette *= mix(0.42, 1.0, smoothstep(0.0, -0.2, tube));

        lum = lum * scan * vignette * 1.14;

        // Power-on: a bright line stretches across the middle, then the
        // picture opens up from it with a flash that settles.
        vec2 q = abs(vUv - 0.5) * 2.0;
        float wLine = smoothstep(0.0, 0.3, uPower) * 1.05;
        float hOpen = mix(0.012, 1.05, smoothstep(0.28, 0.75, uPower));
        float on = (1.0 - smoothstep(wLine - 0.04, wLine, q.x))
                 * (1.0 - smoothstep(hOpen - 0.02, hOpen, q.y));
        float flash = 1.0 - smoothstep(0.3, 1.0, uPower);
        lum = mix(lum, 1.6, flash * 0.85) * on;
        lum = mix(lum, 0.0, uLock);
        vec3 col = vec3(lum) * vec3(0.93, 0.97, 1.05);

        // Reflections off the domed glass, from its real curvature: the sky
        // mirrored in it (stronger toward the edges, where the glass turns
        // away), a soft haze, and a bright hotspot up and to the right that
        // slides across the dome as the view tilts.
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(-vViewPos);
        float facing = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - facing, 2.5);
        vec3 R = reflect(-V, N);
        vec3 sky = mix(vec3(0.66, 0.78, 0.94), vec3(0.36, 0.52, 0.85), clamp(R.y * 2.0, 0.0, 1.0));
        vec3 H = normalize(normalize(vec3(0.42, 0.5, 0.76)) + V);
        // Stretched vertically, like a window reflected in curved glass.
        vec3 Ns = normalize(vec3(N.x, N.y * 0.45 + H.y * 0.55, N.z));
        float hot = pow(max(dot(Ns, H), 0.0), 220.0) * 0.6;
        float haze = pow(max(dot(N, H), 0.0), 8.0) * 0.06;
        // A thin bright rim where the dome rolls into the frame, brighter
        // along the top where it catches the sky.
        float rim = smoothstep(-0.05, -0.012, tube) * (1.0 - smoothstep(-0.012, -0.002, tube));
        rim *= 0.25 + 0.75 * smoothstep(0.35, 0.95, vUv.y);
        rim *= 0.35;
        col += sky * (0.035 + fresnel * 0.5) + vec3(1.0) * (hot + haze) + sky * rim;

        col *= 1.0 - smoothstep(-0.006, 0.0, tube);
        // Premultiplied output: at full lock only the reflections remain,
        // added over the video showing through.
        gl_FragColor = vec4(col, 1.0 - uLock);
      }
    `,
  });
}

/**
 * The set's own on-screen display: "NO SIGNAL", how to fix it, and an empty
 * signal meter, drawn tiny and scaled up with nearest-neighbour filtering so
 * it reads as old chunky TV pixels.
 */
function createOsdTexture() {
  const texture = new CanvasTexture(
    typeof document === "undefined" ? undefined : document.createElement("canvas"),
  );
  const canvas = texture.image as HTMLCanvasElement | undefined;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  if (!canvas) return texture;

  const w = 132;
  const h = 96;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return texture;
  ctx.imageSmoothingEnabled = false;

  // Dark slab behind the text so it reads over the snow.
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.fillRect(14, 22, w - 28, 54);

  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 13px monospace";
  ctx.fillText("NO SIGNAL", w / 2, 33);
  ctx.font = "bold 8px monospace";
  ctx.fillText("MOVE THE ANTENNA", w / 2, 48);
  ctx.fillText("TO TUNE IN", w / 2, 57);

  // Signal meter: five empty bars of rising height.
  const barW = 6;
  const gap = 3;
  const left = w / 2 - (5 * barW + 4 * gap) / 2;
  for (let i = 0; i < 5; i += 1) {
    const bh = 3 + i * 2;
    const x = left + i * (barW + gap);
    ctx.fillRect(x, 72 - bh, barW, 1);
    ctx.fillRect(x, 71, barW, 1);
    ctx.fillRect(x, 72 - bh, 1, bh);
    ctx.fillRect(x + barW - 1, 72 - bh, 1, bh);
  }

  // Hard-threshold the antialiased text into crisp pixels.
  const image = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < image.data.length; i += 4) {
    const bright = image.data[i] > 140 && image.data[i + 3] > 140;
    if (bright) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 255;
      image.data[i + 3] = 255;
    } else if (image.data[i + 3] > 0) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 0;
      image.data[i + 3] = 184;
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.needsUpdate = true;
  return texture;
}
