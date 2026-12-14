import {
  BackSide,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
  Vector3,
} from "three";

/** Hill height: a broad dome with the TV on its flat top. */
export const HILL_HEIGHT = 2.5;
const HILL_RADIUS = 5.5;

export function hillHeight(x: number, z: number) {
  return HILL_HEIGHT * Math.exp(-(x * x + z * z) / (HILL_RADIUS * HILL_RADIUS));
}

/** Low warm sun from the left, slightly in front. */
export const SUN_DIRECTION = new Vector3(-0.72, 0.42, 0.55).normalize();

export const SKY_TOP = new Color("#2a63c4");
export const SKY_HORIZON = new Color("#a6c6ea");

/* ------------------------------------------------------------------ sky */

export function createSkyMaterial() {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: SKY_TOP },
      uHorizon: { value: SKY_HORIZON },
      uSun: { value: SUN_DIRECTION },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uSun;
      void main() {
        // The long lens only sees the lowest ~20° of sky, so the gradient is
        // packed into that band.
        float h = smoothstep(-0.02, 0.3, vDir.y);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.8));
        // Warm haze toward the sun.
        float sun = max(dot(normalize(vDir), uSun), 0.0);
        col += vec3(1.0, 0.82, 0.55) * pow(sun, 6.0) * 0.22;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/* --------------------------------------------------------------- ground */

/** Dark soil-green surface under the grass, so gaps never show the sky. */
export function displaceGround(geometry: BufferGeometry) {
  const position = geometry.getAttribute("position");

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    position.setY(i, hillHeight(x, z) - 0.02);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/* ---------------------------------------------------------------- grass */

const BLADE_SEGMENTS = 5;

function bladeGeometry() {
  // A strip along +y from 0 to 1; x in [-0.5, 0.5]. The shader tapers it.
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= BLADE_SEGMENTS; i += 1) {
    const t = i / BLADE_SEGMENTS;
    positions.push(-0.5, t, 0, 0.5, t, 0);
  }

  for (let i = 0; i < BLADE_SEGMENTS; i += 1) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  return geometry;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface GrassOptions {
  count: number;
  /** Footprint to keep clear (the TV), half sizes around the origin. */
  clearX: number;
  clearZ: number;
}

export function createGrassGeometry({ count, clearX, clearZ }: GrassOptions) {
  const geometry = bladeGeometry();
  const offsets = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);

  // Three zones: dense around the TV and the ridge, the front slope down to
  // the camera, and a wide, sparser band along the skyline.
  let placed = 0;

  while (placed < count) {
    const zone = Math.random();
    let x: number;
    let z: number;

    if (zone < 0.42) {
      x = (Math.random() - 0.5) * 8;
      z = -2.5 + Math.random() * 5;
    } else if (zone < 0.78) {
      z = 2.5 + Math.random() * 5.5;
      x = (Math.random() - 0.5) * (8 + (z - 2.5) * 0.9);
    } else {
      x = (Math.random() - 0.5) * 16;
      z = -4 + Math.random() * 7;
    }

    if (Math.abs(x) < clearX && Math.abs(z) < clearZ) {
      continue;
    }

    offsets[placed * 3] = x;
    offsets[placed * 3 + 1] = hillHeight(x, z);
    offsets[placed * 3 + 2] = z;

    params[placed * 4] = Math.random() * Math.PI * 2; // facing
    // Trampled patch around the TV: years of people standing there
    // fiddling with the antenna. Also keeps the controls in view.
    const fromTv = Math.hypot(x, Math.max(0, z - 0.2) * 1.15);
    const trampled = 0.3 + 0.7 * smoothstep(0.85, 2.6, fromTv);
    params[placed * 4 + 1] = (0.16 + Math.random() * 0.2) * trampled; // height
    params[placed * 4 + 2] = Math.random(); // colour variation
    params[placed * 4 + 3] = (Math.random() - 0.5) * 0.5; // lean
    placed += 1;
  }

  geometry.setAttribute("aOffset", new InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute("aParams", new InstancedBufferAttribute(params, 4));
  geometry.instanceCount = count;
  return geometry;
}

export function createGrassMaterial() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 1 },
      uSun: { value: SUN_DIRECTION },
      uGlow: { value: 0 },
      uGlowPos: { value: new Vector3(0, HILL_HEIGHT + 0.6, 0.7) },
      uHorizon: { value: SKY_HORIZON },
      uCamPos: { value: new Vector3() },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec4 aParams;
      uniform float uTime;
      uniform float uWind;
      varying float vT;
      varying float vVar;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vSide;

      void main() {
        float t = position.y;
        vSide = position.x;
        float facing = aParams.x;
        float height = aParams.y;
        float lean = aParams.w;

        // Slender blades that taper to a fine point.
        float width = 0.017 * (1.0 - pow(t, 1.4) * 0.94);
        vec3 p = vec3(position.x * width, t * height, 0.0);

        // Natural curve plus wind sway, stronger toward the tip.
        float gust = sin(uTime * 1.3 + aOffset.x * 0.45 + aOffset.z * 0.3)
                   + 0.5 * sin(uTime * 2.7 + aOffset.x * 1.7 - aOffset.z * 1.1);
        // A natural arc (every blade droops a little) plus the wind.
        float bend = (lean + 0.22 + gust * 0.16 * uWind) * t * t;
        p.z += bend * height;

        float c = cos(facing);
        float s = sin(facing);
        p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);

        // Push the wind along one world direction too, so the field moves together.
        p.x += gust * 0.05 * uWind * t * t * height;

        vec4 world = vec4(aOffset + p, 1.0);
        vWorld = world.xyz;
        vT = t;
        vVar = aParams.z;
        vNormal = normalize(vec3(s, 0.6, c));
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform float uGlow;
      uniform vec3 uGlowPos;
      uniform vec3 uHorizon;
      uniform vec3 uCamPos;
      varying float vT;
      varying float vVar;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vSide;

      void main() {
        // Softer, more natural greens; a few dry straw blades mixed in.
        vec3 root = vec3(0.14, 0.24, 0.07);
        vec3 mid = mix(vec3(0.29, 0.44, 0.13), vec3(0.36, 0.48, 0.15), vVar);
        vec3 tip = mix(vec3(0.56, 0.64, 0.3), vec3(0.66, 0.68, 0.36), vVar);
        vec3 col = mix(root, mid, smoothstep(0.0, 0.5, vT));
        col = mix(col, tip, smoothstep(0.5, 1.0, vT) * 0.7);
        float dry = smoothstep(0.9, 0.97, vVar);
        col = mix(col, mix(vec3(0.5, 0.46, 0.28), vec3(0.74, 0.68, 0.46), vT), dry * 0.8);

        // Patches across the field: slightly lusher and drier areas.
        float patches = sin(vWorld.x * 0.85 + 1.3) * sin(vWorld.z * 1.15 + 0.4);
        col *= 0.94 + 0.1 * patches;

        // Rounded blade: light falls off toward its edges, a soft sheen
        // down the spine.
        float spine = cos(vSide * 2.6);
        col *= 0.86 + 0.14 * spine;

        // Sun: wide wrap diffuse plus warm light glowing through the tips.
        float diffuse = 0.72 + 0.28 * abs(dot(vNormal, uSun));
        vec3 viewDir = normalize(vWorld - uCamPos);
        float through = pow(max(dot(viewDir, -uSun), 0.0), 2.5) * vT;
        col *= diffuse * vec3(1.04, 0.99, 0.88);
        col += vec3(0.85, 0.78, 0.4) * through * 0.3;
        col += vec3(0.9, 0.95, 0.8) * pow(spine, 8.0) * vT * 0.035;

        // Gentle occlusion at the roots.
        col *= mix(0.62, 1.0, smoothstep(0.0, 0.45, vT));

        // Contact shadow: blades hugging the TV (front shell and hump) sit in
        // its shade, a little more on the side away from the sun.
        vec2 rel = vWorld.xz - vec2(0.08, -0.45);
        float box = length(max(abs(rel) - vec2(0.68, 0.72), 0.0));
        col *= mix(0.5, 1.0, smoothstep(0.0, 0.7, box));

        // TV glow on the grass in front of the screen.
        float d = distance(vWorld, uGlowPos);
        col += vec3(0.75, 0.85, 1.0) * uGlow * exp(-d * d * 2.2) * 0.35 * (0.4 + vT);

        // Haze toward the far ridge.
        float far = smoothstep(12.0, 20.0, distance(vWorld, uCamPos));
        // Colours above are authored as display (sRGB) values.
        col = pow(col, vec3(2.2));
        col = mix(col, uHorizon * 0.9, far * 0.35);
        // Distance softens the blades into an even sward instead of
        // shimmering detail.
        float soft = smoothstep(9.0, 15.0, distance(vWorld, uCamPos));
        col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1))) * vec3(0.8, 1.05, 0.6), soft * 0.25);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
