import {
  BackSide,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
  Vector2,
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
export function displaceGround(geometry: BufferGeometry, heightScale = 1) {
  const position = geometry.getAttribute("position");

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    position.setY(i, hillHeight(x, z) * heightScale - 0.02);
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
  /** Where the TV stands: blades under it are crushed flat outward. */
  footprint?: { halfX: number; minZ: number; maxZ: number };
  /** The patch of ground to cover. Defaults to what the 404 camera sees. */
  field?: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Squash the hill (1 is the 404 page's). */
  heightScale?: number;
}

// Nothing stands on the hill: a footprint no blade can be near.
const NO_FOOTPRINT = { halfX: -1000, minZ: 1000, maxZ: -1000 };

/** Cheap deterministic hash, so the field looks the same every visit. */
function hash(n: number, salt: number) {
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Blades on a jittered grid: one per cell, so coverage is even with no bald
 * gaps, which means far fewer blades are needed than with random scatter.
 * Each region of the field is combed in its own direction (clumps), with a
 * few tangled strays crossing it.
 */
export function createGrassGeometry({
  count,
  footprint = NO_FOOTPRINT,
  field = { minX: -8, maxX: 8, minZ: -4.5, maxZ: 7.5 },
  heightScale = 1,
}: GrassOptions) {
  const geometry = bladeGeometry();
  const standing = footprint !== NO_FOOTPRINT;
  // The visible field: the ridge and the slope down toward the camera.
  const { minX, maxX, minZ, maxZ } = field;
  // Cells outside the camera's view are skipped, so size the grid for that.
  const visibleFraction = 0.82;
  const cell = Math.sqrt(((maxX - minX) * (maxZ - minZ) * visibleFraction) / count);
  const columns = Math.ceil((maxX - minX) / cell);
  const rows = Math.ceil((maxZ - minZ) / cell);

  const offsets = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const motion = new Float32Array(count * 4);
  let placed = 0;

  for (let row = 0; row < rows && placed < count; row += 1) {
    for (let column = 0; column < columns && placed < count; column += 1) {
      const n = row * columns + column;
      const x = minX + (column + 0.1 + hash(n, 1) * 0.8) * cell;
      const z = minZ + (row + 0.1 + hash(n, 2) * 0.8) * cell;

      // The lens narrows toward the camera.
      if (Math.abs(x) > maxX - Math.max(0, z - 2) * 0.75) continue;
      // Signed distance to the TV's footprint (negative underneath it).
      const outX = Math.abs(x) - footprint.halfX;
      const outFront = z - footprint.maxZ;
      const outBack = footprint.minZ - z;
      const inside = Math.max(outX, outFront, outBack);
      if (inside < -0.05) continue; // fully under the set: never seen
      const toTv =
        inside < 0
          ? 0
          : Math.hypot(Math.max(outX, 0), Math.max(outFront, 0), Math.max(outBack, 0));
      // Blades pinned under the edge or brushing it get pressed down and
      // splayed outward, away from the weight.
      const pressed = 1 - smoothstep(0, 0.2, toTv);
      const outward =
        inside < 0
          ? outX >= Math.max(outFront, outBack)
            ? Math.atan2(0, Math.sign(x))
            : Math.atan2(outFront > outBack ? 1 : -1, 0)
          : Math.atan2(
              Math.max(outFront, 0) - Math.max(outBack, 0),
              Math.sign(x) * Math.max(outX, 0),
            );

      // Combed regions: a smooth direction field plus per-region turn.
      const region = Math.floor((x + 8) / 0.9) * 31 + Math.floor((z + 5) / 0.8);
      const field =
        hash(region, 3) * Math.PI * 2 +
        Math.sin(x * 0.7 + z * 0.3) * 0.5 +
        Math.cos(z * 0.6 - x * 0.2) * 0.35;
      const tangled = hash(n, 4) < 0.18 ? 1 : 0;
      const combed =
        field + (hash(n, 5) - 0.5) * 0.7 + tangled * (hash(n, 6) - 0.5) * 1.8;
      const direction =
        pressed > 0.25 ? outward + (hash(n, 5) - 0.5) * (1.4 - pressed) : combed;

      // Trampled patch around the TV: years of people standing there
      // fiddling with the antenna. Also keeps the controls in view.
      const fromTv = Math.hypot(x, Math.max(0, z - 0.2) * 1.15);
      const trampled = standing ? 0.5 + 0.5 * smoothstep(0.85, 2.6, fromTv) : 1;
      const stray = hash(n, 7) > 0.94 ? 1.2 : hash(n, 7) < 0.15 ? 0.75 : 1;
      const height = (0.17 + hash(n, 8) * 0.17) * trampled * stray * (1 - pressed * 0.3);

      offsets[placed * 3] = x;
      offsets[placed * 3 + 1] = hillHeight(x, z) * heightScale;
      offsets[placed * 3 + 2] = z;

      params[placed * 4] = height;
      params[placed * 4 + 1] = 0.0055 + hash(n, 9) * 0.004; // width
      params[placed * 4 + 2] = direction;
      params[placed * 4 + 3] = hash(n, 10); // colour family

      motion[placed * 4] = hash(n, 11) * Math.PI * 2; // flutter phase
      motion[placed * 4 + 1] = 0.25 + hash(n, 12) * 0.5 + tangled * 0.1 + pressed * 0.75; // lean
      motion[placed * 4 + 2] = hash(region, 13) * Math.PI * 2; // clump phase
      motion[placed * 4 + 3] = direction + Math.PI / 2 + (hash(n, 14) - 0.5) * 0.6; // blade face
      placed += 1;
    }
  }

  geometry.setAttribute("aOffset", new InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute("aParams", new InstancedBufferAttribute(params, 4));
  geometry.setAttribute("aMotion", new InstancedBufferAttribute(motion, 4));
  geometry.instanceCount = placed;
  return geometry;
}

/**
 * Blade shading: each blade gets a real normal from its bent tangent, so it
 * takes direct sun, glows when backlit, flashes a narrow specular, and picks
 * up a silver sheen at grazing angles. Wind arrives as gust fronts rolling
 * across the field, with clumps breathing and tips fluttering.
 */
export function createGrassMaterial() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: 1 },
      uSun: { value: SUN_DIRECTION.clone().normalize() },
      uGlow: { value: 0 },
      uGlowPos: { value: new Vector3(0, HILL_HEIGHT + 0.6, 0.7) },
      uContact: { value: 1 },
      // A hand brushing through: where it is, how firmly, which way it moves.
      uPointer: { value: new Vector3(0, -100, 0) },
      uPush: { value: 0 },
      uStir: { value: new Vector2() },
      uHorizon: { value: SKY_HORIZON },
      uCamPos: { value: new Vector3() },
      uHill: { value: new Vector2(HILL_HEIGHT, HILL_RADIUS * HILL_RADIUS) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec4 aParams;
      attribute vec4 aMotion;
      uniform float uTime;
      uniform float uWind;
      uniform vec2 uHill;
      uniform vec3 uPointer;
      uniform float uPush;
      uniform vec2 uStir;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vT;
      varying float vShade;
      varying float vGust;

      void main() {
        float t = position.y;
        float side = position.x;
        float height = aParams.x;
        float width = aParams.y;
        vec2 rest = vec2(cos(aParams.z), sin(aParams.z));
        float lean = aMotion.y;
        float clump = aMotion.z;
        // A slight twist along the blade, each one its own way.
        float twist = aMotion.w + (aParams.w - 0.5) * 1.1 * t;
        vec2 face = vec2(cos(twist), sin(twist));

        // Slope of the hill under the blade: grass sags downhill.
        float ground = uHill.x * exp(-dot(aOffset.xz, aOffset.xz) / uHill.y);
        vec2 downhill = aOffset.xz * (2.0 * ground / uHill.y);
        rest = normalize(rest + downhill * 0.9);

        // Gust fronts: soft bands rolling across the field downwind, a
        // second, weaker set crossing them, and clumps breathing.
        vec2 windDir = normalize(vec2(1.0, 0.32));
        vec2 across = vec2(-windDir.y, windDir.x);
        // Each clump catches the front a beat late, so the field ripples.
        float lag = sin(clump) * 0.4 + cos(clump * 1.7) * 0.25;
        float front = fract((dot(aOffset.xz, windDir) - uTime * 1.1 + lag) / 7.0);
        float gust = 1.0 - smoothstep(0.5, 2.2, min(front, 1.0 - front) * 7.0);
        gust *= 0.3 + 0.7 * pow(sin(dot(aOffset.xz, across) * 0.4 - uTime * 0.2 + clump * 0.1) * 0.5 + 0.5, 1.6);
        float front2 = fract((dot(aOffset.xz, vec2(-0.6, 0.8)) - uTime * 0.7) / 9.0);
        gust = clamp(gust + (1.0 - smoothstep(0.4, 1.8, min(front2, 1.0 - front2) * 9.0)) * 0.3, 0.0, 1.0);
        float breath = sin(uTime * 0.9 + clump) * 0.5 + 0.5;
        float wind = (0.1 + gust * 0.5 + breath * 0.1) * uWind;

        // Blade profile: arches over, tapers to a point.
        float arch = pow(t, 1.45);
        float tipT = pow(t, 2.3);
        float taper = pow(max(1.0 - t, 0.0), 0.6);
        vec2 bend = normalize(rest * (1.2 - wind * 0.3) + windDir * (0.05 + wind * 0.5));
        float reach = height * (0.05 * t + lean * 0.65 * arch);
        float push = height * wind * (0.12 + gust * 0.28) * t * t;
        float lift = max(0.03, 1.0 - lean * 0.6 * arch - wind * 0.2 * tipT - gust * gust * 0.35 * tipT);

        vec3 world = aOffset;
        // Hair-thin blades go sub-pixel in the distance and shimmer, so far
        // ones widen a touch on screen; up close they stay fine.
        width *= clamp(distance(aOffset, cameraPosition) / 7.0, 1.0, 1.8);
        world.xz += bend * reach + windDir * push;
        world.y += height * t * lift;
        // Brushed by the pointer: blades part around it, flatten a little,
        // get dragged along with the stroke, and shiver.
        vec2 away = aOffset.xz - uPointer.xz;
        float reachSq = dot(away, away);
        float touch = uPush * exp(-reachSq / 0.35);
        vec2 awayDir = away * inversesqrt(max(reachSq, 1e-6));
        world.xz += (awayDir * 1.0 + uStir * 0.8) * touch * height * arch;
        world.y -= touch * height * 0.45 * arch;
        float flutter = sin(aMotion.x + uTime * 5.4 + t * 3.2) + 0.45 * sin(aMotion.x * 0.8 - uTime * 7.1 + t * 5.0);
        world.xz += across * flutter * height * (0.006 + gust * 0.02 + touch * 0.12) * tipT;
        world.xz += face * side * width * taper;

        vec2 slope = (bend * (lean * 1.0 + 0.08) + windDir * (wind * 0.4 + gust * 0.4)) * arch;
        vec3 tangent = normalize(vec3(slope.x, lift, slope.y));
        vNormal = normalize(cross(vec3(face.x, 0.0, face.y), tangent));
        vWorld = world;
        vT = t;
        vShade = aParams.w;
        vGust = gust;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform float uGlow;
      uniform vec3 uGlowPos;
      uniform vec3 uHorizon;
      uniform vec3 uCamPos;
      uniform float uContact;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying float vT;
      varying float vShade;
      varying float vGust;

      void main() {
        vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
        vec3 view = normalize(uCamPos - vWorld);
        vec3 h = normalize(uSun + view);
        float direct = max(dot(n, uSun), 0.0);
        float backlit = pow(max(dot(-n, uSun), 0.0), 1.2);
        float spec = pow(max(dot(n, h), 0.0), 32.0);
        float sheen = pow(1.0 - abs(dot(n, view)), 6.0);

        // Colour families (display values): sage, meadow, fresh, olive,
        // weathered grey-green and straw.
        float s = vShade;
        vec3 col = s < 0.16 ? vec3(0.24, 0.31, 0.22)
          : s < 0.38 ? vec3(0.4, 0.5, 0.25)
          : s < 0.58 ? vec3(0.5, 0.6, 0.25)
          : s < 0.74 ? vec3(0.45, 0.52, 0.26)
          : s < 0.9 ? vec3(0.6, 0.66, 0.46)
          : vec3(0.7, 0.68, 0.48);
        col *= 0.85 + 0.25 * fract(s * 7.31);
        // Dark, cool roots.
        col = mix(vec3(0.11, 0.17, 0.1), col, smoothstep(0.04, 0.45, vT));

        // Sun washes the upper blade pale; light through it glows warm.
        vec3 pale = vec3(0.84, 0.88, 0.7);
        col = mix(col, pale, smoothstep(0.5, 0.95, direct) * smoothstep(0.45, 1.0, vT) * 0.22);
        col *= 0.66 + direct * 0.62 + backlit * 0.22 + vGust * 0.03;
        col += vec3(0.75, 0.7, 0.35) * backlit * vT * 0.12;
        // Silver sheen at grazing angles, glints off single strands.
        col += pale * sheen * (0.06 + vT * 0.16);
        float strand = smoothstep(0.75, 0.97, fract(s * 29.73));
        col += vec3(0.95, 0.97, 0.9) * (strand * direct * 0.3 + spec * 0.8) * smoothstep(0.2, 1.0, vT);

        // Contact shadow: blades hugging the TV sit in its shade.
        vec2 rel = vWorld.xz - vec2(0.08, -0.45);
        float box = length(max(abs(rel) - vec2(0.68, 0.72), 0.0));
        col *= mix(mix(1.0, 0.5, uContact), 1.0, smoothstep(0.0, 0.7, box));

        // TV glow on the grass in front of the screen.
        float d = distance(vWorld, uGlowPos);
        col += vec3(0.75, 0.85, 1.0) * uGlow * exp(-d * d * 2.2) * 0.3 * (0.4 + vT);

        col = pow(clamp(col, 0.0, 1.0), vec3(2.2));
        // Haze toward the far ridge, and distance softening into a sward.
        float dist = distance(vWorld, uCamPos);
        col = mix(col, uHorizon * 0.9, smoothstep(12.0, 20.0, dist) * 0.35);
        float soft = smoothstep(9.0, 15.0, dist);
        col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1))) * vec3(0.85, 1.04, 0.7), soft * 0.2);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
