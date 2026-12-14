"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  CustomBlending,
  DoubleSide,
  Euler,
  type Group,
  InstancedMesh,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  OneFactor,
  Quaternion,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  SrcAlphaFactor,
  Vector3,
  ZeroFactor,
} from "three";

import type { TvStore } from "./store";

/**
 * Life in the far sky: flocks of birds crossing now and then, and, rarely,
 * a UFO that darts in, hangs over the hill for a beat (scrambling the TV's
 * reception) and shoots off.
 */

interface SkyProps {
  store: TvStore;
  /** World y of the hilltop the scene is built around. */
  ground: number;
  /** Half the visible width at depth z. */
  span: (z: number) => number;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/* ---------------------------------------------------------------- birds */

const FLOCKS = 4;
const BIRDS_PER_FLOCK = 40;

interface Bird {
  dx: number;
  dy: number;
  dz: number;
  phase: number;
  rate: number;
  scale: number;
}

interface Flock {
  active: boolean;
  /** Seconds until this flock next sets off. */
  wait: number;
  x: number;
  y: number;
  z: number;
  dir: number;
  speed: number;
  count: number;
  drift: number;
  birds: Bird[];
}

/** One wing, shoulder at the origin, reaching out along +x: a gull's crook. */
function wingGeometry() {
  const shape = new Shape();
  shape.moveTo(0, 0.012);
  shape.quadraticCurveTo(0.05, 0.03, 0.075, 0.012);
  shape.quadraticCurveTo(0.11, 0.0, 0.135, -0.012);
  shape.quadraticCurveTo(0.09, -0.004, 0.06, -0.006);
  shape.quadraticCurveTo(0.03, -0.01, 0, -0.012);
  return new ShapeGeometry(shape, 4);
}

function launchFlock(flock: Flock, span: SkyProps["span"], ground: number) {
  flock.active = true;
  // Far off over the next hills: specks too small to tell apart, so they
  // read as real birds at this lens.
  flock.z = rand(-45, -32);
  flock.dir = Math.random() < 0.5 ? 1 : -1;
  flock.x = -flock.dir * (span(flock.z) + 1.5);
  // Depth from the camera, recovered from the span: keeps the flock in the
  // open sky between the headline and the TV, whatever its distance.
  const depth = (span(flock.z) - 0.6) / 0.3;
  flock.y = ground + 0.4 + depth * rand(0.07, 0.15);
  flock.speed = rand(2.2, 3.2);
  flock.drift = rand(-0.1, 0.1);
  flock.count = 18 + Math.floor(Math.random() * (BIRDS_PER_FLOCK - 17));
  // A loose, shifting cloud strung out along the flight line, a ragged V
  // at the front where the leaders are.
  flock.birds.forEach((bird, i) => {
    if (i < 9) {
      const rank = Math.ceil(i / 2);
      const side = i % 2 === 0 ? 1 : -1;
      bird.dx = -flock.dir * rank * rand(0.16, 0.26);
      bird.dy = side * rank * rand(0.05, 0.09) + rand(-0.04, 0.04);
    } else {
      const back = rand(0.4, 3.6);
      bird.dx = -flock.dir * back;
      bird.dy = (Math.random() + Math.random() - 1) * (0.25 + back * 0.18);
    }
    bird.dz = rand(-0.6, 0.6);
    bird.phase = Math.random() * Math.PI * 2;
    bird.rate = rand(7, 10);
    // Sized for their distance, so they stay specks rather than vanishing.
    bird.scale = rand(0.55, 0.8) * (depth / 36) * 0.78;
  });
}

export function Birds({ store, ground, span }: SkyProps) {
  // Every bird across every flock in three instanced draws: right wings,
  // left wings and bodies, posed per frame.
  const wing = useMemo(() => wingGeometry(), []);
  const leftWing = useMemo(() => wing.clone().scale(-1, 1, 1), [wing]);
  const body = useMemo(() => new SphereGeometry(1, 6, 4).scale(0.035, 0.011, 0.011).translate(0.004, -0.002, 0), []);
  const rights = useRef<InstancedMesh>(null);
  const lefts = useRef<InstancedMesh>(null);
  const bodies = useRef<InstancedMesh>(null);
  const pose = useMemo(
    () => ({ bird: new Matrix4(), flap: new Matrix4(), out: new Matrix4(), hidden: new Matrix4().makeScale(0, 0, 0), q: new Quaternion(), e: new Euler(), p: new Vector3(), sc: new Vector3() }),
    [],
  );
  const material = useMemo(
    () => // Past the fog's reach, so the haze is baked into the colour instead.
      new MeshBasicMaterial({ color: "#34435a", side: DoubleSide, fog: false }),
    [],
  );
  useEffect(
    () => () => {
      wing.dispose();
      leftWing.dispose();
      body.dispose();
      material.dispose();
    },
    [wing, leftWing, body, material],
  );

  const flocks = useMemo<Flock[]>(
    () =>
      Array.from({ length: FLOCKS }, (_, f) => ({
        active: false,
        // The first flock turns up soon after the page settles.
        wait: f === 0 ? rand(3, 6) : rand(10, 30),
        x: 0,
        y: 0,
        z: 0,
        dir: 1,
        speed: 1,
        count: 0,
        drift: 0,
        birds: Array.from({ length: BIRDS_PER_FLOCK }, () => ({
          dx: 0,
          dy: 0,
          dz: 0,
          phase: 0,
          rate: 8,
          scale: 1,
        })),
      })),
    [],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const time = state.clock.elapsedTime;
    const pace = store.reducedMotion ? 0.4 : 1;

    const right = rights.current;
    const left = lefts.current;
    const bodyMesh = bodies.current;
    if (!right || !left || !bodyMesh) return;

    let n = 0;
    for (const flock of flocks) {
      if (flock.active) {
        flock.x += flock.dir * flock.speed * delta * pace;
        flock.y += flock.drift * delta * pace;
        if (flock.dir * flock.x > span(flock.z) + 5) {
          flock.active = false;
          flock.wait = rand(10, 26);
        }
      } else {
        flock.wait -= delta;
        if (flock.wait <= 0) launchFlock(flock, span, ground);
      }

      flock.birds.forEach((bird, i) => {
        const index = n++;
        if (!flock.active || i >= flock.count) {
          right.setMatrixAt(index, pose.hidden);
          left.setMatrixAt(index, pose.hidden);
          bodyMesh.setMatrixAt(index, pose.hidden);
          return;
        }
        // Bursts of flapping, then a glide with wings held out.
        const burst = Math.sin(time * 0.6 + bird.phase) > -0.35 ? 1 : 0.12;
        const flap = Math.sin(time * bird.rate * pace + bird.phase) * 0.65 * burst + 0.12;
        const bob = Math.sin(time * 1.3 + bird.phase) * 0.04;
        pose.p.set(flock.x + bird.dx, flock.y + bird.dy + bob, flock.z + bird.dz);
        pose.q.setFromEuler(pose.e.set(0, 0, Math.sin(time * 0.9 + bird.phase) * 0.08));
        pose.sc.set(flock.dir * bird.scale, bird.scale, bird.scale);
        pose.bird.compose(pose.p, pose.q, pose.sc);
        bodyMesh.setMatrixAt(index, pose.bird);
        right.setMatrixAt(index, pose.out.multiplyMatrices(pose.bird, pose.flap.makeRotationZ(flap)));
        left.setMatrixAt(index, pose.out.multiplyMatrices(pose.bird, pose.flap.makeRotationZ(-flap)));
      });
    }
    right.instanceMatrix.needsUpdate = true;
    left.instanceMatrix.needsUpdate = true;
    bodyMesh.instanceMatrix.needsUpdate = true;
  });

  const total = FLOCKS * BIRDS_PER_FLOCK;
  return (
    <>
      <instancedMesh ref={rights} args={[wing, material, total]} frustumCulled={false} />
      <instancedMesh ref={lefts} args={[leftWing, material, total]} frustumCulled={false} />
      <instancedMesh ref={bodies} args={[body, material, total]} frustumCulled={false} />
    </>
  );
}

/* ------------------------------------------------------------------ ufo */

const UFO_LIGHTS = 8;
const UFO_SCALE = 1.25;
const BEAM_LENGTH = 2.6;

/** Adds light without touching the canvas alpha (the video sits behind it). */
const LIGHT_ONLY = {
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Phase = "idle" | "enter" | "scan" | "beam" | "leave" | "flee";

const ENTER = 2.0;
const SCAN = 2.8;
const BEAM = 4.6;
const LEAVE = 1.3;
const FLEE = 1.4;

function createBeamMaterial() {
  return new ShaderMaterial({
    ...LIGHT_ONLY,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAmount;
      varying vec2 vUv;
      void main() {
        // Rays fanning down the cone, slowly turning, with rings of light
        // travelling up it.
        float a = vUv.x * 6.2832;
        float rays = 0.55 + 0.3 * sin(a * 9.0 + uTime * 1.5) + 0.15 * sin(a * 23.0 - uTime * 2.3);
        float rings = 0.75 + 0.25 * sin(vUv.y * 40.0 - uTime * 9.0);
        float fade = smoothstep(0.0, 0.55, vUv.y) * (0.6 + 0.4 * vUv.y);
        float alpha = rays * rings * fade * uAmount * 0.55;
        gl_FragColor = vec4(vec3(0.72, 1.0, 0.78), alpha);
      }
    `,
  });
}

/** Holstein splotches, painted once onto a canvas wrapped round the body. */
function cowHideTexture() {
  const canvas = typeof document === "undefined" ? undefined : document.createElement("canvas");
  const texture = new CanvasTexture(canvas as HTMLCanvasElement);
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return texture;
  canvas.width = 256;
  canvas.height = 128;
  ctx.fillStyle = "#f1ede4";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#1b1917";
  // Irregular blobs: clusters of overlapping ellipses read as organic patches.
  for (let b = 0; b < 7; b += 1) {
    const cx = rand(10, 246);
    const cy = rand(20, 108);
    for (let k = 0; k < 6; k += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + rand(-16, 16), cy + rand(-10, 10), rand(8, 20), rand(6, 14), rand(0, Math.PI), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** A limb hanging from its joint: a capsule offset so it rotates at the top. */
function Limb({
  r,
  length,
  color,
  end,
  endColor,
}: {
  r: number;
  length: number;
  color: string;
  end?: [number, number, number];
  endColor?: string;
}) {
  return (
    <>
      <mesh position={[0, -length / 2 - r, 0]}>
        <capsuleGeometry args={[r, length, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {end && (
        <mesh position={[0, -length - r * 2, 0]} scale={end}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={endColor} roughness={0.7} />
        </mesh>
      )}
    </>
  );
}

/**
 * A little someone to beam up: a person or a cow, rounded and roughly in
 * proportion, limbs on joints so they can kick and flail on the way up.
 */
function Abductee({
  kind,
  root,
  limbs,
}: {
  kind: "person" | "cow";
  root: (g: Group | null) => void;
  limbs: (Group | null)[];
}) {
  const limb = (i: number) => (g: Group | null) => void (limbs[i] = g);
  const hide = useMemo(() => (kind === "cow" ? cowHideTexture() : null), [kind]);
  useEffect(() => () => hide?.dispose(), [hide]);

  if (kind === "person") {
    const skin = "#a8714e";
    return (
      <group ref={root} visible={false}>
        {/* Torso, a little narrower front to back */}
        <mesh position={[0, 0.076, 0]} scale={[1, 1, 0.72]}>
          <capsuleGeometry args={[0.016, 0.026, 4, 12]} />
          <meshStandardMaterial color="#c9473c" roughness={0.85} />
        </mesh>
        {/* Hips */}
        <mesh position={[0, 0.054, 0]} scale={[1.05, 0.6, 0.75]}>
          <sphereGeometry args={[0.016, 12, 8]} />
          <meshStandardMaterial color="#34507f" roughness={0.85} />
        </mesh>
        {/* Neck and head, with hair */}
        <mesh position={[0, 0.106, 0]}>
          <cylinderGeometry args={[0.005, 0.006, 0.008, 8]} />
          <meshStandardMaterial color={skin} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.122, 0]} scale={[1, 1.12, 1]}>
          <sphereGeometry args={[0.0125, 16, 12]} />
          <meshStandardMaterial color={skin} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.125, -0.001]} scale={[1.06, 1.05, 1.08]}>
          <sphereGeometry args={[0.0125, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#2a1c14" roughness={0.9} />
        </mesh>
        {/* Arms from the shoulders, legs from the hips */}
        {[-1, 1].map((side, i) => (
          <group key={`a${side}`} ref={limb(i)} position={[side * 0.021, 0.094, 0]}>
            <Limb r={0.0048} length={0.036} color="#c9473c" end={[0.0058, 0.0062, 0.0058]} endColor={skin} />
          </group>
        ))}
        {[-1, 1].map((side, i) => (
          <group key={`l${side}`} ref={limb(i + 2)} position={[side * 0.009, 0.052, 0]}>
            <Limb r={0.0068} length={0.04} color="#34507f" end={[0.0075, 0.005, 0.011]} endColor="#1e1b19" />
          </group>
        ))}
      </group>
    );
  }

  const cream = "#f1ede4";
  return (
    <group ref={root} visible={false}>
      {/* Barrel of a body, deeper at the belly */}
      <mesh scale={[0.082, 0.04, 0.037]} rotation={[0, Math.PI / 2, 0]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial map={hide} roughness={0.9} />
      </mesh>
      {/* Neck into a long, sloping head, pink muzzle */}
      <mesh position={[0.07, 0.018, 0]} rotation={[0, 0, -0.5]} scale={[0.026, 0.022, 0.02]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={cream} roughness={0.9} />
      </mesh>
      <group position={[0.1, 0.022, 0]} rotation={[0, 0, -0.55]}>
        <mesh scale={[0.026, 0.017, 0.016]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#1b1917" roughness={0.85} />
        </mesh>
        <mesh position={[0.022, -0.002, 0]} scale={[0.012, 0.012, 0.014]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#d99a95" roughness={0.6} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            {/* Ear */}
            <mesh position={[-0.01, 0.006, side * 0.017]} rotation={[side * 0.6, 0, 0.2]} scale={[0.008, 0.003, 0.012]}>
              <sphereGeometry args={[1, 10, 6]} />
              <meshStandardMaterial color="#1b1917" roughness={0.85} />
            </mesh>
            {/* Horn */}
            <mesh position={[-0.012, 0.016, side * 0.009]} rotation={[side * 0.7, 0, 0]}>
              <coneGeometry args={[0.0028, 0.012, 8]} />
              <meshStandardMaterial color="#d9cfb8" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
      {/* Udder */}
      <mesh position={[-0.03, -0.036, 0]} scale={[0.016, 0.011, 0.014]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#e3a7a2" roughness={0.6} />
      </mesh>
      {/* Tail with its tuft */}
      <group position={[-0.08, 0.02, 0]} rotation={[0, 0, -0.35]}>
        <mesh position={[0, -0.028, 0]}>
          <cylinderGeometry args={[0.0018, 0.0022, 0.056, 6]} />
          <meshStandardMaterial color={cream} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.06, 0]} scale={[0.005, 0.009, 0.005]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#1b1917" roughness={0.95} />
        </mesh>
      </group>
      {/* Legs with hooves */}
      {[
        [0.05, 0.02],
        [0.05, -0.02],
        [-0.052, 0.02],
        [-0.052, -0.02],
      ].map(([x, z], i) => (
        <group key={i} ref={limb(i)} position={[x, -0.022, z]}>
          <Limb r={0.0075} length={0.044} color={cream} end={[0.0082, 0.005, 0.0082]} endColor="#2a2522" />
        </group>
      ))}
    </group>
  );
}

export function Ufo({ store, ground, span }: SkyProps) {
  const ufo = useRef<Group>(null);
  const saucer = useRef<Group>(null);
  const alien = useRef<Group>(null);
  const beam = useRef<Group>(null);
  const lights = useRef<(Mesh | null)[]>([]);
  const person = useRef<Group | null>(null);
  const cow = useRef<Group | null>(null);
  const personLimbs = useRef<(Group | null)[]>([]);
  const cowLimbs = useRef<(Group | null)[]>([]);

  const beamMaterial = useMemo(() => createBeamMaterial(), []);
  const lightMaterials = useMemo(
    () =>
      Array.from(
        { length: UFO_LIGHTS },
        (_, i) =>
          new MeshBasicMaterial({
            color: i % 2 === 0 ? "#ffe27a" : "#7af0ff",
            toneMapped: false,
          }),
      ),
    [],
  );
  useEffect(
    () => () => {
      beamMaterial.dispose();
      lightMaterials.forEach((m) => m.dispose());
    },
    [beamMaterial, lightMaterials],
  );

  const f = useRef({
    phase: "idle" as Phase,
    // Rare: first visit well after the page settles, then every so often.
    wait: rand(14, 22),
    t: 0,
    visits: 0,
    dir: 1,
    z: -6,
    y: 0,
    x: 0,
    hoverX: 0,
    edge: 0,
    fromX: 0,
    fromY: 0,
    abduct: false,
    kind: "person" as "person" | "cow",
    /** The abductee: height above the beam's foot, and fall speed if dropped. */
    lift: 0,
    falling: false,
    fallV: 0,
    fallY: 0,
  }).current;

  const startFlee = () => {
    if (f.phase !== "enter" && f.phase !== "scan" && f.phase !== "beam") return;
    // Spooked: anyone mid-beam drops back down to safety.
    if (f.phase === "beam" && f.abduct && f.lift > 0.02 && f.lift < 0.98) {
      f.falling = true;
      f.fallV = 0;
      f.fallY = f.y - 0.1 - BEAM_LENGTH * (1 - f.lift) * 0.9;
    }
    f.phase = "flee";
    f.t = 0;
    f.fromX = f.x;
    f.fromY = f.y;
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const time = state.clock.elapsedTime;
    const group = ufo.current;
    if (!group || !saucer.current) return;

    const who = f.kind === "cow" ? cow.current : person.current;
    const other = f.kind === "cow" ? person.current : cow.current;
    if (other) other.visible = false;

    // No zooming saucers for people who asked for less motion.
    if (store.reducedMotion) {
      group.visible = false;
      if (beam.current) beam.current.visible = false;
      if (who) who.visible = false;
      store.interference = 0;
      return;
    }

    f.t += delta;
    let tiltX = 0.18;
    let tiltZ = 0;
    let beamAmount = 0;
    let spin = 1.4;

    switch (f.phase) {
      case "idle": {
        f.wait -= delta;
        if (f.wait <= 0) {
          f.phase = "enter";
          f.t = 0;
          f.visits += 1;
          f.dir = Math.random() < 0.5 ? 1 : -1;
          f.z = rand(-8, -4);
          f.y = ground + rand(1.7, 2.6);
          f.edge = span(f.z) + 1.5;
          // Hang off to one side of the antenna, in open sky.
          f.hoverX = (Math.random() < 0.5 ? -1 : 1) * rand(0.3, 0.55) * span(f.z);
          // The first visit always shows off; later ones, now and then.
          f.abduct = f.visits === 1 || Math.random() < 0.6;
          f.kind = Math.random() < 0.5 ? "cow" : "person";
          f.lift = 0;
        }
        break;
      }
      case "enter": {
        const k = easeOut(Math.min(1, f.t / ENTER));
        f.x = -f.dir * f.edge + (f.hoverX + f.dir * f.edge) * k;
        tiltZ = -f.dir * (1 - k) * 0.35;
        if (f.t >= ENTER) {
          f.phase = "scan";
          f.t = 0;
        }
        break;
      }
      case "scan":
      case "beam": {
        // Tipping this way and that, peering down at the hill.
        const s = f.phase === "scan" ? f.t : f.t + SCAN;
        f.x = f.hoverX + Math.sin(s * 1.4) * 0.1;
        tiltX = 0.18 + Math.sin(s * 1.7) * 0.14;
        tiltZ = Math.sin(s * 1.1 + 0.6) * 0.16;
        spin = 1.0;
        if (f.phase === "scan" && f.t >= SCAN) {
          f.phase = f.abduct ? "beam" : "leave";
          f.t = 0;
          f.fromX = f.x;
          f.fromY = f.y;
        }
        if (f.phase === "beam") {
          // Steady over the target while the beam does its work.
          tiltX = 0.12 + Math.sin(s * 1.7) * 0.04;
          tiltZ = Math.sin(s * 1.1) * 0.04;
          beamAmount = Math.min(1, f.t / 0.4) * Math.min(1, (BEAM - f.t) / 0.4);
          f.lift = easeInOut(Math.min(1, Math.max(0, (f.t - 0.4) / (BEAM - 1.0))));
          if (f.t >= BEAM) {
            f.phase = "leave";
            f.t = 0;
            f.fromX = f.x;
            f.fromY = f.y;
          }
        }
        break;
      }
      case "leave": {
        const k = easeIn(Math.min(1, f.t / LEAVE));
        f.x = f.fromX + (f.dir * (f.edge + 3) - f.fromX) * k;
        tiltZ = -f.dir * k * 0.4;
        if (f.t >= LEAVE) {
          f.phase = "idle";
          f.wait = rand(28, 50);
        }
        break;
      }
      case "flee": {
        // A startled spin on the spot, then gone, up and away.
        spin = 10;
        const k = easeIn(Math.max(0, Math.min(1, (f.t - 0.4) / (FLEE - 0.4))));
        f.x = f.fromX + f.dir * (f.edge + 4) * k;
        f.y = f.fromY + k * 2.5 + Math.sin(f.t * 40) * 0.02 * (1 - k);
        tiltZ = -f.dir * k * 0.5;
        if (f.t >= FLEE) {
          f.phase = "idle";
          f.wait = rand(25, 45);
        }
        break;
      }
    }

    const active = f.phase !== "idle";
    group.visible = active;
    group.position.set(f.x, f.y + Math.sin(time * 2) * 0.04, f.z);
    saucer.current.rotation.set(tiltX, 0, tiltZ);
    const spinGroup = saucer.current.children[0];
    if (spinGroup) spinGroup.rotation.y += spin * delta;
    // The pilot ignores the spin: it keeps facing out, looking about.
    if (alien.current) {
      alien.current.rotation.y = Math.sin(time * 1.3) * 0.7;
      alien.current.rotation.x = f.phase === "scan" || f.phase === "beam" ? 0.35 : 0;
    }

    // Lights chase around the rim; panicking, they all flash.
    lights.current.forEach((light, i) => {
      if (!light) return;
      light.visible =
        f.phase === "flee" ? Math.floor(time * 20) % 2 === 0 : (Math.floor(time * 10) + i) % 4 !== 0;
    });

    // The beam, and whoever's caught in it.
    beamMaterial.uniforms.uTime.value = time;
    beamMaterial.uniforms.uAmount.value = beamAmount;
    if (beam.current) {
      beam.current.visible = beamAmount > 0.001;
      beam.current.position.set(f.x, f.y - 0.1 * UFO_SCALE - BEAM_LENGTH / 2, f.z);
    }
    if (who) {
      const caught = f.phase === "beam" && f.abduct && f.lift < 0.995;
      if (caught) {
        const foot = f.y - 0.1 - BEAM_LENGTH * 0.9;
        who.visible = true;
        who.position.set(f.x, foot + (f.y - 0.12 - foot) * f.lift, f.z + 0.05);
        // Slowly turning and tumbling on the way up, shrinking into the hatch.
        who.rotation.set(Math.sin(time * 2.1) * 0.35, time * 1.4, Math.sin(time * 1.7) * 0.4);
        who.scale.setScalar(1.7 * (1 - Math.pow(f.lift, 6) * 0.7));
      } else if (f.falling) {
        f.fallV += 7 * delta;
        f.fallY -= f.fallV * delta;
        who.position.y = f.fallY;
        who.rotation.z += delta * 4;
        who.visible = f.fallY > ground - 1.5;
        if (!who.visible) f.falling = false;
      } else {
        who.visible = false;
      }
      // Limbs flail the whole time they're off the ground.
      const limbs = f.kind === "cow" ? cowLimbs.current : personLimbs.current;
      limbs.forEach((limb, i) => {
        if (!limb) return;
        const w = time * (f.kind === "cow" ? 13 : 15) + i * 1.9;
        if (f.kind === "person") {
          // Arms windmill overhead, legs kick.
          limb.rotation.z = i < 2 ? (i === 0 ? -1 : 1) * (2.2 + Math.sin(w) * 0.9) : Math.sin(w) * 0.5;
          limb.rotation.x = i < 2 ? Math.cos(w * 0.8) * 0.4 : Math.cos(w) * 0.7;
        } else {
          limb.rotation.z = Math.sin(w) * 0.8;
          limb.rotation.x = Math.cos(w * 1.2) * 0.5;
        }
      });
    }

    // Close to the TV, the saucer scrambles its reception.
    const near = 1 - Math.min(1, Math.abs(f.x) / (span(f.z) * 0.9));
    const onStage =
      f.phase === "scan" ||
      f.phase === "beam" ||
      (f.phase === "enter" && f.t > ENTER * 0.5) ||
      (f.phase === "leave" && f.t < LEAVE * 0.5);
    const target = onStage ? 0.35 + near * 0.4 + beamAmount * 0.25 : 0;
    store.interference += (target - store.interference) * Math.min(1, delta * 5);
  });

  return (
    <>
      <group ref={ufo} visible={false} scale={UFO_SCALE}>
        <group ref={saucer}>
          {/* Spinning hull */}
          <group>
            <mesh scale={[0.36, 0.075, 0.36]}>
              <sphereGeometry args={[1, 32, 12]} />
              <meshStandardMaterial color="#b9c0c9" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.33, 0.018, 8, 40]} />
              <meshStandardMaterial color="#6f7884" metalness={0.9} roughness={0.35} />
            </mesh>
            {/* Hatch glow underneath */}
            <mesh position={[0, -0.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.08, 24]} />
              <meshBasicMaterial color="#c8ffd4" toneMapped={false} side={DoubleSide} />
            </mesh>
            {lightMaterials.map((material, i) => {
              const a = (i / UFO_LIGHTS) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  ref={(m) => void (lights.current[i] = m)}
                  material={material}
                  position={[Math.cos(a) * 0.33, -0.012, Math.sin(a) * 0.33]}
                >
                  <sphereGeometry args={[0.022, 8, 6]} />
                </mesh>
              );
            })}
          </group>
          {/* The pilot: a little green alien with big black eyes. */}
          <group ref={alien} position={[0, 0.05, 0]}>
            <mesh position={[0, 0.02, 0]} scale={[0.03, 0.035, 0.025]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#5fc95a" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.072, 0]} scale={[0.048, 0.042, 0.042]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color="#7ee070" emissive="#2a6b24" emissiveIntensity={0.4} roughness={0.45} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.019, 0.07, 0.034]}
                rotation={[0, 0, side * -0.45]}
                scale={[0.012, 0.02, 0.008]}
              >
                <sphereGeometry args={[1, 10, 8]} />
                <meshStandardMaterial color="#050505" roughness={0.1} metalness={0.3} />
              </mesh>
            ))}
            {/* Antennae */}
            {[-1, 1].map((side) => (
              <mesh key={`t${side}`} position={[side * 0.02, 0.122, 0]} rotation={[0, 0, side * -0.4]}>
                <cylinderGeometry args={[0.0025, 0.0025, 0.03, 6]} />
                <meshStandardMaterial color="#5fc95a" />
              </mesh>
            ))}
          </group>
          {/* Dome, see-through so the pilot shows */}
          <mesh position={[0, 0.04, 0]} scale={[0.15, 0.14, 0.15]}>
            <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#bff1ff"
              emissive="#5fd2ff"
              emissiveIntensity={0.15}
              metalness={0.1}
              roughness={0.05}
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
        </group>
        {/* Generous, invisible click target, so it's catchable on a phone. */}
        <mesh
          onClick={(event) => {
            event.stopPropagation();
            startFlee();
          }}
          onPointerOver={() => {
            if (f.phase !== "idle") document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <sphereGeometry args={[0.55, 12, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      <group ref={beam} visible={false}>
        <mesh material={beamMaterial}>
          <cylinderGeometry args={[0.1, 0.75, BEAM_LENGTH, 32, 1, true]} />
        </mesh>
      </group>

      <Abductee kind="person" root={(g) => void (person.current = g)} limbs={personLimbs.current} />
      <Abductee kind="cow" root={(g) => void (cow.current = g)} limbs={cowLimbs.current} />
    </>
  );
}

/* -------------------------------------------------------- shooting stars */

function createStreakMaterial() {
  return new ShaderMaterial({
    ...LIGHT_ONLY,
    transparent: true,
    depthWrite: false,
    uniforms: { uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying vec2 vUv;
      void main() {
        // Bright head at u = 1, thinning to nothing down the tail.
        float width = mix(0.08, 1.0, pow(vUv.x, 1.5));
        float across = abs(vUv.y - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, width, across);
        float alpha = core * pow(vUv.x, 2.2) * uAmount;
        vec3 col = mix(vec3(1.0, 0.92, 0.78), vec3(1.0), vUv.x);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function createGlintMaterial() {
  return new ShaderMaterial({
    ...LIGHT_ONLY,
    transparent: true,
    depthWrite: false,
    uniforms: { uAmount: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float glow = exp(-d * d * 9.0) + exp(-d * 3.0) * 0.25;
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.9), glow * uAmount);
      }
    `,
  });
}

/** A meteor now and then, streaking across the high sky. */
export function ShootingStars({ store, ground, span }: SkyProps) {
  const streak = useRef<Mesh>(null);
  const glint = useRef<Mesh>(null);
  const streakMaterial = useMemo(() => createStreakMaterial(), []);
  const glintMaterial = useMemo(() => createGlintMaterial(), []);
  useEffect(
    () => () => {
      streakMaterial.dispose();
      glintMaterial.dispose();
    },
    [streakMaterial, glintMaterial],
  );

  const s = useRef({
    wait: rand(9, 16),
    t: -1,
    life: 0.9,
    x: 0,
    y: 0,
    z: -30,
    vx: 0,
    vy: 0,
    length: 3,
  }).current;

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const line = streak.current;
    const head = glint.current;
    if (!line || !head) return;

    if (store.reducedMotion || s.t < 0) {
      line.visible = false;
      head.visible = false;
      if (store.reducedMotion) return;
      s.wait -= delta;
      if (s.wait <= 0) {
        s.t = 0;
        s.z = rand(-34, -26);
        const reach = span(s.z);
        const depth = (reach - 0.6) / 0.3;
        const dir = Math.random() < 0.5 ? 1 : -1;
        s.x = rand(-0.8, 0.2) * dir * reach;
        // High sky, above the TV and around the headline.
        s.y = ground + 0.4 + depth * rand(0.17, 0.26);
        const speed = rand(22, 30);
        const angle = rand(0.25, 0.55);
        s.vx = dir * Math.cos(angle) * speed;
        s.vy = -Math.sin(angle) * speed;
        s.life = rand(0.6, 0.95);
        s.length = rand(3, 5);
      }
      return;
    }

    s.t += delta;
    if (s.t >= s.life) {
      s.t = -1;
      s.wait = rand(12, 30);
      return;
    }
    s.x += s.vx * delta;
    s.y += s.vy * delta;
    // Flares up quickly, burns out at the end.
    const k = s.t / s.life;
    const amount = Math.min(1, k * 6) * (1 - Math.pow(k, 3));
    const angle = Math.atan2(s.vy, s.vx);
    // Tail grows in as the meteor gets going.
    const length = s.length * Math.min(1, k * 3 + 0.2);
    line.visible = true;
    head.visible = true;
    line.position.set(
      s.x - (Math.cos(angle) * length) / 2,
      s.y - (Math.sin(angle) * length) / 2,
      s.z,
    );
    line.rotation.set(0, 0, angle);
    line.scale.set(length, 0.07, 1);
    head.position.set(s.x, s.y, s.z);
    head.scale.setScalar(0.5 + 0.2 * Math.sin(s.t * 60));
    streakMaterial.uniforms.uAmount.value = amount;
    glintMaterial.uniforms.uAmount.value = amount;
  });

  return (
    <>
      <mesh ref={streak} material={streakMaterial} visible={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh ref={glint} material={glintMaterial} visible={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </>
  );
}
