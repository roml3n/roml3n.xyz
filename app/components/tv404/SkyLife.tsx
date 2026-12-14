"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  type Group,
  type Mesh,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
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

const FLOCKS = 2;
const BIRDS_PER_FLOCK = 9;

interface Bird {
  dx: number;
  dy: number;
  dz: number;
  phase: number;
  rate: number;
  scale: number;
  group: Group | null;
  left: Mesh | null;
  right: Mesh | null;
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
  flock.z = rand(-13, -7);
  flock.dir = Math.random() < 0.5 ? 1 : -1;
  flock.x = -flock.dir * (span(flock.z) + 1.2);
  flock.y = ground + rand(1.9, 3.6);
  flock.speed = rand(0.9, 1.4);
  flock.drift = rand(-0.08, 0.08);
  flock.count = 3 + Math.floor(Math.random() * (BIRDS_PER_FLOCK - 2));
  // A loose, ragged V: each bird trails its neighbour a little behind and
  // to one side, never quite in formation.
  flock.birds.forEach((bird, i) => {
    const rank = Math.ceil(i / 2);
    const side = i % 2 === 0 ? 1 : -1;
    bird.dx = -flock.dir * rank * rand(0.18, 0.3);
    bird.dy = side * rank * rand(0.06, 0.12) + rand(-0.05, 0.05);
    bird.dz = side * rank * rand(0.05, 0.15);
    bird.phase = Math.random() * Math.PI * 2;
    bird.rate = rand(7, 9.5);
    bird.scale = rand(0.75, 1.1);
  });
}

export function Birds({ store, ground, span }: SkyProps) {
  const wing = useMemo(() => wingGeometry(), []);
  const material = useMemo(
    () => new MeshBasicMaterial({ color: "#1f2733", side: DoubleSide, fog: true }),
    [],
  );
  useEffect(
    () => () => {
      wing.dispose();
      material.dispose();
    },
    [wing, material],
  );

  const flocks = useMemo<Flock[]>(
    () =>
      Array.from({ length: FLOCKS }, (_, f) => ({
        active: false,
        // The first flock turns up soon after the page settles.
        wait: f === 0 ? rand(3, 6) : rand(14, 24),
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
          group: null,
          left: null,
          right: null,
        })),
      })),
    [],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const time = state.clock.elapsedTime;
    const pace = store.reducedMotion ? 0.4 : 1;

    for (const flock of flocks) {
      if (!flock.active) {
        flock.wait -= delta;
        if (flock.wait <= 0) launchFlock(flock, span, ground);
        for (const bird of flock.birds) if (bird.group) bird.group.visible = false;
        continue;
      }

      flock.x += flock.dir * flock.speed * delta * pace;
      flock.y += flock.drift * delta * pace;
      if (flock.dir * flock.x > span(flock.z) + 3) {
        flock.active = false;
        flock.wait = rand(10, 26);
        continue;
      }

      flock.birds.forEach((bird, i) => {
        const group = bird.group;
        if (!group) return;
        group.visible = i < flock.count;
        if (!group.visible) return;
        // Bursts of flapping, then a glide with wings held out.
        const burst = Math.sin(time * 0.6 + bird.phase) > -0.35 ? 1 : 0.12;
        const flap = Math.sin(time * bird.rate * pace + bird.phase) * 0.65 * burst + 0.12;
        const bob = Math.sin(time * 1.3 + bird.phase) * 0.04;
        group.position.set(flock.x + bird.dx, flock.y + bird.dy + bob, flock.z + bird.dz);
        group.scale.set(flock.dir * bird.scale, bird.scale, bird.scale);
        group.rotation.z = Math.sin(time * 0.9 + bird.phase) * 0.08;
        if (bird.right) bird.right.rotation.z = flap;
        if (bird.left) bird.left.rotation.z = -flap;
      });
    }
  });

  return (
    <>
      {flocks.flatMap((flock, f) =>
        flock.birds.map((bird, b) => (
          <group key={`${f}-${b}`} ref={(g) => void (bird.group = g)} visible={false}>
            <mesh
              ref={(m) => void (bird.right = m)}
              geometry={wing}
              material={material}
            />
            <mesh
              ref={(m) => void (bird.left = m)}
              geometry={wing}
              material={material}
              scale={[-1, 1, 1]}
            />
            {/* Body */}
            <mesh material={material} scale={[0.035, 0.011, 0.011]} position={[0.004, -0.002, 0]}>
              <sphereGeometry args={[1, 8, 6]} />
            </mesh>
          </group>
        )),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ ufo */

const UFO_LIGHTS = 8;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;

export function Ufo({ store, ground, span }: SkyProps) {
  const group = useRef<Group>(null);
  const lights = useRef<(Mesh | null)[]>([]);
  const lightMaterials = useMemo(
    () =>
      Array.from(
        { length: UFO_LIGHTS },
        (_, i) =>
          new MeshBasicMaterial({
            color: i % 2 === 0 ? "#ffe27a" : "#7af0ff",
            toneMapped: false,
            fog: false,
          }),
      ),
    [],
  );
  useEffect(() => () => lightMaterials.forEach((m) => m.dispose()), [lightMaterials]);

  const flight = useRef({
    // Rare: first visit well after the page settles, then every so often.
    wait: rand(22, 36),
    t: -1,
    dir: 1,
    z: -6,
    y: 0,
    hoverX: 0,
    edge: 0,
  });

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const time = state.clock.elapsedTime;
    const ufo = group.current;
    const f = flight.current;
    if (!ufo) return;

    // No zooming saucers for people who asked for less motion.
    if (store.reducedMotion) {
      ufo.visible = false;
      store.interference = 0;
      return;
    }

    if (f.t < 0) {
      ufo.visible = false;
      store.interference = Math.max(0, store.interference - delta * 2);
      f.wait -= delta;
      if (f.wait <= 0) {
        f.t = 0;
        f.dir = Math.random() < 0.5 ? 1 : -1;
        f.z = rand(-8, -4);
        f.y = ground + rand(1.7, 2.6);
        f.edge = span(f.z) + 1.5;
        // Hang off to one side of the antenna, in open sky.
        f.hoverX = (Math.random() < 0.5 ? -1 : 1) * rand(0.3, 0.55) * span(f.z);
      }
      return;
    }

    // Zoom in, hang there wobbling, then dart off the other way.
    const enter = 0.9;
    const hover = 1.6;
    const leave = 0.45;
    f.t += delta;
    let x: number;
    let wobble = 0;
    let lean: number;
    if (f.t < enter) {
      const k = easeOut(f.t / enter);
      x = -f.dir * f.edge + (f.hoverX + f.dir * f.edge) * k;
      lean = (1 - k) * 0.35;
    } else if (f.t < enter + hover) {
      x = f.hoverX + Math.sin((f.t - enter) * 3) * 0.08;
      wobble = Math.sin((f.t - enter) * 9) * 0.05;
      lean = Math.sin((f.t - enter) * 4) * 0.08;
    } else if (f.t < enter + hover + leave) {
      const k = easeIn((f.t - enter - hover) / leave);
      x = f.hoverX + (f.dir * (f.edge + 3) - f.hoverX) * k;
      lean = k * 0.4;
    } else {
      f.t = -1;
      f.wait = rand(45, 80);
      ufo.visible = false;
      return;
    }

    ufo.visible = true;
    ufo.position.set(x, f.y + wobble + Math.sin(f.t * 2) * 0.05, f.z);
    ufo.rotation.set(0.18, time * 2.5, -f.dir * lean);

    // Lights chase around the rim.
    lights.current.forEach((light, i) => {
      if (light) light.visible = (Math.floor(time * 10) + i) % 4 !== 0;
    });

    // Close to the TV, the saucer scrambles its reception.
    const near = 1 - Math.min(1, Math.abs(x) / (span(f.z) * 0.9));
    const target = f.t > enter * 0.5 && f.t < enter + hover + leave * 0.5 ? 0.35 + near * 0.65 : 0;
    store.interference += (target - store.interference) * Math.min(1, delta * 5);
  });

  return (
    <group ref={group} visible={false} scale={1.25}>
      {/* Saucer */}
      <mesh scale={[0.36, 0.075, 0.36]}>
        <sphereGeometry args={[1, 32, 12]} />
        <meshStandardMaterial color="#b9c0c9" metalness={0.9} roughness={0.25} />
      </mesh>
      {/* Rim band */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.33, 0.018, 8, 40]} />
        <meshStandardMaterial color="#6f7884" metalness={0.9} roughness={0.35} />
      </mesh>
      {/* Dome */}
      <mesh position={[0, 0.04, 0]} scale={[0.15, 0.13, 0.15]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#9fe8ff"
          emissive="#5fd2ff"
          emissiveIntensity={0.6}
          metalness={0.2}
          roughness={0.1}
          transparent
          opacity={0.85}
        />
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
  );
}
