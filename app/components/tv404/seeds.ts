import {
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

/**
 * Real 3D dandelion seeds. The pappus is a bowl of hair-thin filaments (GL
 * lines) fanning up and out from the apex, tips drooping; a thin beak hangs
 * below it to a small ridged achene. Each filament catches the sun on its
 * own, like hair: it only glints when its direction sits square to the
 * light, so a turning seed sparkles strand by strand.
 */

const FILAMENTS = 90;
const SEGMENTS = 4;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/** Template geometry in metres-ish units: apex at the origin, ~0.15 tall. */
export function createSeedGeometry() {
  const positions: number[] = [];
  const tangents: number[] = [];
  const along: number[] = [];
  const randoms: number[] = [];

  const push = (a: Vector3, b: Vector3, ta: number, tb: number, r: number) => {
    const t = b.clone().sub(a).normalize();
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    tangents.push(t.x, t.y, t.z, t.x, t.y, t.z);
    along.push(ta, tb);
    randoms.push(r, r);
  };

  for (let i = 0; i < FILAMENTS; i += 1) {
    const phi = rand(0, Math.PI * 2);
    // Angle from straight up: a shallow bowl, mostly 45–80°.
    const theta = rand(0.75, 1.4);
    const length = rand(0.05, 0.068);
    const droop = rand(0.004, 0.012);
    const dir = new Vector3(
      Math.sin(theta) * Math.cos(phi),
      Math.cos(theta),
      Math.sin(theta) * Math.sin(phi),
    );
    const r = Math.random();
    let prev = new Vector3();
    for (let s = 1; s <= SEGMENTS; s += 1) {
      const u = s / SEGMENTS;
      const point = dir
        .clone()
        .multiplyScalar(length * u)
        .add(new Vector3(0, -droop * u * u, 0));
      push(prev, point, (s - 1) / SEGMENTS, u, r);
      prev = point;
    }
  }

  // Beak: the long thin stalk down to the seed (marked with t < 0).
  const beakTop = new Vector3(0, 0, 0);
  const beakMid = new Vector3(0.002, -0.035, 0);
  const beakEnd = new Vector3(0, -0.07, 0);
  push(beakTop, beakMid, -1, -1, 0);
  push(beakMid, beakEnd, -1, -1, 0);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aTangent", new Float32BufferAttribute(tangents, 3));
  geometry.setAttribute("aT", new Float32BufferAttribute(along, 1));
  geometry.setAttribute("aRand", new Float32BufferAttribute(randoms, 1));
  return geometry;
}

/** The achene: a slim spindle, hung from the beak's end. */
export function createAcheneGeometry() {
  const points: Vector2[] = [];
  const length = 0.024;
  for (let i = 0; i <= 12; i += 1) {
    const u = i / 12;
    // Fat in the upper middle, pointed at both ends, with fine ridges.
    const r = 0.0028 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 + 0.08 * Math.sin(u * 40));
    points.push(new Vector2(r, -u * length));
  }
  const geometry = new LatheGeometry(points, 10);
  geometry.translate(0, -0.07, 0);
  return geometry;
}

export function createFilamentMaterial(sun: Vector3) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSun: { value: sun.clone().normalize() },
      uOpacity: { value: 1 },
      uTime: { value: 0 },
      uPhase: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aTangent;
      attribute float aT;
      attribute float aRand;
      uniform float uTime;
      uniform float uPhase;
      varying vec3 vTangent;
      varying vec3 vView;
      varying float vT;
      void main() {
        // Soft hairs: the tuft breathes open and shut as air passes, and
        // each filament flexes and flutters on its own, most at the tip.
        float t = max(aT, 0.0);
        float flex = t * t;
        vec3 p = position;
        float breath = sin(uTime * 1.3 + uPhase) * 0.5 + sin(uTime * 2.1 + uPhase * 1.7) * 0.3;
        p.xz *= 1.0 + breath * 0.07 * t;
        p.y -= (0.5 + breath) * 0.004 * flex;
        float w = uTime * (3.0 + aRand * 4.0) + aRand * 40.0 + uPhase;
        vec3 flutter = vec3(sin(w), sin(w * 1.37 + 1.1) * 0.6, cos(w * 0.83 + 2.3));
        p += flutter * (0.0035 + 0.003 * aRand) * flex;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vTangent = normalize(mat3(modelMatrix) * aTangent);
        vView = normalize(cameraPosition - world.xyz);
        vT = aT;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform float uOpacity;
      varying vec3 vTangent;
      varying vec3 vView;
      varying float vT;
      void main() {
        if (vT < 0.0) {
          // Beak: a fine pale-brown stalk.
          gl_FragColor = vec4(vec3(0.42, 0.34, 0.24), 0.85 * uOpacity);
          #include <colorspace_fragment>
          return;
        }
        vec3 T = normalize(vTangent);
        vec3 H = normalize(uSun + vView);
        // Hair shading: diffuse from how square the strand is to the sun,
        // and a narrow glint when it's square to the half vector.
        float tl = dot(T, uSun);
        float th = dot(T, H);
        float diffuse = sqrt(max(0.0, 1.0 - tl * tl));
        float glint = pow(sqrt(max(0.0, 1.0 - th * th)), 90.0);
        vec3 base = vec3(0.78, 0.8, 0.84) * (0.5 + 0.4 * diffuse);
        vec3 col = base + vec3(1.0, 0.94, 0.82) * glint * 1.1;
        // Strands thin out toward their tips.
        float alpha = mix(0.8, 0.3, vT) + glint * 0.5;
        gl_FragColor = vec4(col, min(alpha, 1.0) * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
}
