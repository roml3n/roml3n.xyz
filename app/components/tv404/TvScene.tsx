"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, PerformanceMonitor, RoundedBox } from "@react-three/drei";
import {
  CustomBlending,
  OneFactor,
  SrcAlphaFactor,
  ZeroFactor,
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  CanvasTexture,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Plane,
  Ray,
  ShaderMaterial,
  Vector3,
} from "three";

import { createAcheneGeometry, createFilamentMaterial, createSeedGeometry } from "./seeds";
import {
  createGrassGeometry,
  createGrassMaterial,
  createSkyMaterial,
  displaceGround,
  HILL_HEIGHT,
  hillHeight,
  SKY_HORIZON,
  SUN_DIRECTION,
} from "./landscape";
import { createScreenMaterial } from "./screenMaterial";
import { paintOsd } from "./osd";
import { Birds, ShootingStars, Ufo } from "./SkyLife";
import { tubeOutline, tubeSdfGlsl } from "./tubeShape";
import {
  clampRod,
  dotsFor,
  rodCloseness,
  signalOf,
  type RodSide,
  snapCloseness,
} from "./signal";
import type { TvStore } from "./store";

/* ------------------------------------------------------------ dimensions */

const TV_W = 1.35;
const TV_H = 1.27;
/** Depth of the front shell; the tapered CRT hump continues behind it. */
const TV_D = 0.52;
const HUMP_DEPTH = 0.82;
/**
 * The TV's weight sinks it a little into the crown of the hill, so its
 * corners (where the hill falls away) still touch the ground.
 */
const TV_BASE = HILL_HEIGHT - 0.045;
const TV_CENTER_Y = TV_BASE + TV_H / 2;
const FRONT_Z = TV_D / 2;

/*
 * Front face, measured off Rome's reference (a 576 × 542 px front view):
 * a thin casing rim around a deep black screen frame, then two strips
 * below: the upper one with a slot (signal lights, power button) and a
 * small switch, the lower one with an inset jack panel on the right.
 */
const PX = TV_W / 576;
const REF_CENTER_Y = 459;
const REF_CENTER_X = 360;
const refY = (px: number) => TV_CENTER_Y + (REF_CENTER_Y - px) * PX;
const refX = (px: number) => (px - REF_CENTER_X) * PX;

/** Black screen frame set into the casing. */
const FRAME_W = 556 * PX;
const FRAME_H = 431 * PX;
const FRAME_Y = refY(411.5);

/** Glass. */
const SCREEN_W = 420 * PX;
const SCREEN_H = 305 * PX;
const SCREEN_Y = refY(407.5);

/** Opening of the sloped well in the frame. */
const WELL_OUTER_W = 512 * PX;
const WELL_OUTER_H = 383 * PX;
/** How far the glass edge sits back from the frame face. */
const WELL_DEPTH = 0.1;
const FRAME_Z = FRONT_Z - 0.008;
const GLASS_Z = FRAME_Z - WELL_DEPTH;
/** How far the middle of the glass domes out past its corners. */
const GLASS_BULGE = 0.12;

/** Casing plate thickness; the body box starts behind it. */
const PLATE_DEPTH = 0.17;

/** Upper strip (slot with the lights) and lower strip (jack panel). */
const UPPER_STRIP_Y = refY(652);
const UPPER_STRIP_H = 32 * PX;
const LOWER_STRIP_Y = refY(698);
const LOWER_STRIP_H = 44 * PX;
const SLOT_W = 180 * PX;
const SLOT_H = 28 * PX;

const ANTENNA_BASE = new Vector3(0, TV_BASE + TV_H + 0.05, FRONT_Z - 0.4);
const ROD_TILT = -0.14;

const LOOK_AT = new Vector3(0, TV_BASE + 1.0, 0);
const CAMERA_DISTANCE = 11;
/** Just above the hilltop, so the TV sits on the skyline. */
const CAMERA_Y = HILL_HEIGHT + 0.38;
const BASE_FOV = 20;
/** Half the width that must stay in frame at the TV: antennas fully out. */
const FRAME_HALF_WIDTH = 1.75;
/** On portrait phones, frame tighter so the TV and rods are bigger. */
const FRAME_HALF_WIDTH_PORTRAIT = 1.15;
/**
 * Portrait framing, in world units: from the highest tip a sweet spot can ask
 * for (rods up to 1.05 long, see rollTargets) down to the antenna base, then
 * from the base down to the bottom of the set.
 */
const TIP_REACH = 1.05;
/**
 * On desktop, clear the resting tips with some headroom rather than every
 * sweet spot: reaching all of them shrank the set badly on short laptop
 * screens, and a mouse can still find a tip that grazes the button.
 */
const TIP_REACH_DESKTOP = 0.8;
const BASE_ABOVE_LOOK = ANTENNA_BASE.y - LOOK_AT.y;
const TV_BOTTOM_BELOW_LOOK = LOOK_AT.y - TV_BASE;
/** Gap (px) kept between the button and the highest tip. */
const TIP_CLEARANCE = 18;
/** Share of the screen left for grass under the set. */
const GRASS_BELOW = 0.06;
const LOCK_HOLD_SECONDS = 0.5;
const HINT_AFTER_SECONDS = 30;

function smoothstep01(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

/**
 * Additive light (glows, halos) that leaves the canvas alpha alone, so it
 * never turns the see-through glass opaque again over the video.
 */
const LIGHT_ONLY = {
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;

const DOT_OFF = new Color("#1d1d1d");
const DOT_RED = new Color("#ff3b30");
const DOT_AMBER = new Color("#ffb020");
const DOT_GREEN = new Color("#3ddc68");

/* ------------------------------------------------------------ geometry */

/**
 * A box whose back face shrinks toward the centre: the CRT's tapered hump.
 * Front face at z = 0, back face at z = -depth.
 */
function taperedBox(
  frontW: number,
  frontH: number,
  backW: number,
  backH: number,
  depth: number,
  backYOffset: number,
) {
  const geometry = new BoxGeometry(1, 1, 1, 1, 1, 1);
  const position = geometry.getAttribute("position");

  for (let i = 0; i < position.count; i += 1) {
    const isFront = position.getZ(i) > 0;
    const x = position.getX(i);
    const y = position.getY(i);
    position.setXYZ(
      i,
      x * (isFront ? frontW : backW),
      y * (isFront ? frontH : backH) + (isFront ? 0 : backYOffset),
      isFront ? 0 : -depth,
    );
  }

  geometry.computeVertexNormals();
  return geometry;
}

function roundedRectPath(
  path: Shape | Path,
  w: number,
  h: number,
  r: number,
) {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

/**
 * The front face of the TV: a rounded plate with the screen opening cut out,
 * extruded `depth` toward the back (front face at z = 0).
 */
function bezelPlate(
  w: number,
  h: number,
  holeW: number,
  holeH: number,
  holeY: number,
  depth: number,
  outerRadius: number,
  tubeHole = false,
) {
  const shape = roundedRectPath(new Shape(), w, h, outerRadius) as Shape;
  const hole = new Path();
  if (tubeHole) {
    // Bowed tube opening; holes wind clockwise.
    const pts = tubeOutline(holeW, holeH).reverse();
    hole.moveTo(pts[0][0], pts[0][1] + holeY);
    for (const [x, y] of pts.slice(1)) hole.lineTo(x, y + holeY);
    hole.closePath();
  } else {
    const hx = -holeW / 2;
    const hy = holeY - holeH / 2;
    const r = 0.035;
    hole.moveTo(hx + r, hy);
    hole.quadraticCurveTo(hx, hy, hx, hy + r);
    hole.lineTo(hx, hy + holeH - r);
    hole.quadraticCurveTo(hx, hy + holeH, hx + r, hy + holeH);
    hole.lineTo(hx + holeW - r, hy + holeH);
    hole.quadraticCurveTo(hx + holeW, hy + holeH, hx + holeW, hy + holeH - r);
    hole.lineTo(hx + holeW, hy + r);
    hole.quadraticCurveTo(hx + holeW, hy, hx + holeW - r, hy);
    hole.lineTo(hx + r, hy);
  }
  shape.holes.push(hole);

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth);
  return geometry;
}

/**
 * The sloped well between the bezel opening and the glass: a ring of quads
 * from the outer tube outline (at z = 0) to the glass outline (z = -depth).
 */
function wellGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
) {
  const outer = tubeOutline(outerW, outerH);
  const inner = tubeOutline(innerW, innerH);
  const positions: number[] = [];

  for (let i = 0; i < outer.length; i += 1) {
    const j = (i + 1) % outer.length;
    const a = [outer[i][0], outer[i][1], 0];
    const b = [outer[j][0], outer[j][1], 0];
    const c = [inner[j][0], inner[j][1], -depth];
    const d = [inner[i][0], inner[i][1], -depth];
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------ sky */

function Sky() {
  const material = useMemo(() => createSkyMaterial(), []);
  return (
    <mesh material={material} renderOrder={-1}>
      <sphereGeometry args={[80, 32, 16]} />
    </mesh>
  );
}

/* ------------------------------------------------------- hill and grass */

function Hill({ store }: { store: TvStore }) {
  const ground = useMemo(() => {
    const geometry = new PlaneGeometry(60, 60, 140, 140);
    geometry.rotateX(-Math.PI / 2);
    displaceGround(geometry);
    return geometry;
  }, []);

  const coarse = useMemo(
    () =>
      window.matchMedia("(pointer: coarse)").matches ||
      window.innerWidth < 768,
    [],
  );

  const grassGeometry = useMemo(
    () =>
      createGrassGeometry({
        count: coarse ? 55000 : 120000,
        // Shell plus the CRT hump behind it.
        footprint: { halfX: TV_W / 2, minZ: -TV_D / 2 - 0.7, maxZ: FRONT_Z },
      }),
    [coarse],
  );
  const grassMaterial = useMemo(() => createGrassMaterial(), []);

  useEffect(
    () => () => {
      ground.dispose();
      grassGeometry.dispose();
      grassMaterial.dispose();
    },
    [ground, grassGeometry, grassMaterial],
  );

  useFrame((state) => {
    grassMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    grassMaterial.uniforms.uWind.value = store.reducedMotion ? 0.2 : 1;
    grassMaterial.uniforms.uCamPos.value.copy(state.camera.position);
    grassMaterial.uniforms.uGlow.value = screenGlow(
      store,
      state.clock.elapsedTime,
    );
  });

  return (
    <>
      <mesh geometry={ground}>
        <meshStandardMaterial color="#1d2a16" roughness={1} />
      </mesh>
      <mesh geometry={grassGeometry} material={grassMaterial} frustumCulled={false} />
    </>
  );
}

/** Brightness of the screen's glow on its surroundings. */
function screenGlow(store: TvStore, time: number) {
  if (store.locked) {
    // Rick at ~113 BPM: let the light breathe on the beat.
    const beat = Math.abs(Math.sin(time * Math.PI * (113 / 60)));
    return 0.75 + beat * 0.25;
  }

  const flicker = 0.85 + Math.sin(time * 47) * 0.05 + Math.sin(time * 13) * 0.06;
  return (0.55 + store.signal * 0.35) * flicker;
}

/* ------------------------------------------------------------------- TV */


/** One signal light: a domed LED lens plus its halation on the panel. */
interface SignalLight {
  lens: MeshPhysicalMaterial;
  halo: MeshBasicMaterial;
}

function haloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.18, "rgba(255,255,255,0.55)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.14)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

function createSignalLights(): SignalLight[] {
  const texture = haloTexture();

  return Array.from({ length: 5 }, () => ({
    lens: new MeshPhysicalMaterial({
      color: DOT_OFF,
      emissive: new Color("#000000"),
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.2,
    }),
    halo: new MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      ...LIGHT_ONLY,
      toneMapped: false,
    }),
  }));
}

const casing = {
  ...{
    // Light grey, a touch warm, like the reference.
    color: "#bdb9b3",
    envMapIntensity: 0.55,
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  },
};

const frameBlack = {
  color: "#0a0a0b",
  envMapIntensity: 0.6,
  roughness: 0.3,
  clearcoat: 0.6,
  clearcoatRoughness: 0.25,
};

function Jack({ x }: { x: number }) {
  return (
    <group position={[x, refY(692), FRONT_Z + 0.024]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.021, 0.023, 0.022, 28]} />
        <meshStandardMaterial color="#cfcfcf" metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.0115, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.002, 20]} />
        <meshBasicMaterial color="#050505" />
      </mesh>
    </group>
  );
}

function Television({
  store,
  lights,
}: {
  store: TvStore;
  lights: SignalLight[];
}) {
  const screenMaterial = useMemo(() => createScreenMaterial(SCREEN_ASPECT), []);
  const lockFade = useRef(0);
  const osdShown = useRef(0);
  const osdLevel = useRef(0);

  const glowMaterial = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        ...LIGHT_ONLY,
        uniforms: { uAmount: { value: 0.5 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uAmount;
          ${tubeSdfGlsl()}
          void main() {
            vec2 p = (vUv - 0.5) * vec2(1.62, 1.6);
            vec2 inner = vec2(0.46, 0.35) * 1.02;
            // Distance past the bowed tube outline (same shape as the glass).
            float aspect = inner.x / inner.y;
            float d = max(tubeSdf(p / inner.y, aspect), 0.0) * inner.y;
            // Only outside the glass: the light spilling over the bezel.
            float glow = exp(-d * 10.0) * smoothstep(0.0, 0.03, d);
            gl_FragColor = vec4(vec3(0.72, 0.8, 1.0) * glow * uAmount * 0.3, 1.0);
          }
        `,
      }),
    [],
  );

  // The screen bulges out of the bezel like CRT glass.
  const screenGeometry = useMemo(() => {
    // A spherical cap, like a magnifying glass: corners on the rim, the
    // middle domed GLASS_BULGE out toward the viewer.
    const geometry = new PlaneGeometry(SCREEN_W, SCREEN_H, 48, 36);
    const position = geometry.getAttribute("position");
    const cornerSq = (SCREEN_W / 2) ** 2 + (SCREEN_H / 2) ** 2;
    const radius = (cornerSq + GLASS_BULGE ** 2) / (2 * GLASS_BULGE);
    const base = Math.sqrt(radius ** 2 - cornerSq);
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const y = position.getY(i);
      position.setZ(i, Math.sqrt(radius ** 2 - x * x - y * y) - base);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  const humpGeometry = useMemo(
    () => taperedBox(TV_W * 0.94, TV_H * 0.9, TV_W * 0.52, TV_H * 0.5, HUMP_DEPTH, -0.06),
    [],
  );
  // Casing plate with the frame-sized opening cut out.
  const plateGeometry = useMemo(
    () =>
      bezelPlate(
        TV_W - 0.024,
        TV_H - 0.024,
        FRAME_W + 0.006,
        FRAME_H + 0.006,
        FRAME_Y - TV_CENTER_Y,
        PLATE_DEPTH - 0.024,
        0.06,
      ),
    [],
  );
  // The black screen frame, with the well opening cut out.
  const frameGeometry = useMemo(
    () =>
      bezelPlate(
        FRAME_W - 0.02,
        FRAME_H - 0.02,
        WELL_OUTER_W,
        WELL_OUTER_H,
        SCREEN_Y - FRAME_Y,
        0.05,
        0.02,
        true,
      ),
    [],
  );
  const wellGeometry_ = useMemo(
    () =>
      wellGeometry(WELL_OUTER_W, WELL_OUTER_H, SCREEN_W + 0.01, SCREEN_H + 0.01, WELL_DEPTH + 0.002),
    [],
  );

  useEffect(
    () => () => {
      humpGeometry.dispose();
      plateGeometry.dispose();
      frameGeometry.dispose();
      wellGeometry_.dispose();
      screenMaterial.dispose();
      glowMaterial.dispose();
      screenGeometry.dispose();
    },
    [screenMaterial, glowMaterial, screenGeometry],
  );

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    lockFade.current = Math.min(
      1,
      lockFade.current + (store.locked ? delta / 0.25 : -1),
    );
    lockFade.current = Math.max(0, lockFade.current);

    screenMaterial.uniforms.uTime.value = time;
    // A passing UFO knocks the picture back toward snow, with a stutter.
    const scramble = store.locked
      ? 0
      : store.interference * (0.55 + 0.45 * Math.abs(Math.sin(time * 23)));
    screenMaterial.uniforms.uSignal.value = store.signal * (1 - scramble);
    screenMaterial.uniforms.uLock.value = lockFade.current;
    screenMaterial.uniforms.uRoll.value = store.reducedMotion ? 0.3 : 1;

    // CRT power-on, then the instructions until an aerial is touched.
    const power =
      store.powerOnAt === null
        ? 0
        : store.reducedMotion
          ? 1
          : Math.min(1, Math.max(0, (time - store.powerOnAt) / 1.1));
    screenMaterial.uniforms.uPower.value = power;
    // The set's own display: instructions, then how close the signal is.
    const osdKey = store.touched ? store.dots + 1 : 0;
    if (osdKey !== osdShown.current) {
      osdShown.current = osdKey;
      paintOsd(screenMaterial.uniforms.uOsd.value, {
        touched: store.touched,
        dots: store.dots,
      });
    }
    const osdTarget = store.locked ? 0 : smoothstep01((power - 0.85) / 0.15);
    osdLevel.current += (osdTarget - osdLevel.current) * Math.min(1, delta * 6);
    // The UFO's interference breaks the display up too.
    screenMaterial.uniforms.uOsdAmount.value = osdLevel.current * (1 - scramble * 0.8);
    glowMaterial.uniforms.uAmount.value = screenGlow(store, time);
  });

  return (
    <group>
      {/* Body box, starting behind the casing plate */}
      <RoundedBox
        args={[TV_W, TV_H, TV_D - PLATE_DEPTH + 0.04]}
        radius={0.06}
        smoothness={5}
        position={[0, TV_CENTER_Y, -PLATE_DEPTH / 2 + 0.02]}
      >
        <meshPhysicalMaterial {...casing} />
      </RoundedBox>
      <mesh geometry={plateGeometry} position={[0, TV_CENTER_Y, FRONT_Z - 0.012]}>
        <meshPhysicalMaterial {...casing} />
      </mesh>
      {/* Black screen frame */}
      <mesh geometry={frameGeometry} position={[0, FRAME_Y, FRAME_Z - 0.012]}>
        <meshPhysicalMaterial {...frameBlack} />
      </mesh>
      {/* Back wall of the opening, behind the glass */}
      <mesh position={[0, SCREEN_Y, GLASS_Z - 0.01]}>
        <planeGeometry args={[WELL_OUTER_W, WELL_OUTER_H]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* Tapered CRT hump behind it */}
      <mesh
        geometry={humpGeometry}
        position={[0, TV_BASE + TV_H * 0.5, -TV_D / 2 + 0.02]}
      >
        <meshPhysicalMaterial {...casing} roughness={0.5} clearcoat={0.2} />
      </mesh>
      {/* Vent slots along the hump's flanks */}
      {[-1, 1].map((side) =>
        Array.from({ length: 9 }, (_, i) => (
          <mesh
            key={`${side}-${i}`}
            position={[
              side * (TV_W * 0.47 - i * 0.026),
              TV_BASE + TV_H * 0.48,
              -TV_D / 2 - 0.08 - i * 0.07,
            ]}
            rotation={[0, side * (Math.PI / 2 - 0.36), 0]}
          >
            <planeGeometry args={[0.02, TV_H * 0.5 - i * 0.025]} />
            <meshBasicMaterial color="#020202" side={2} />
          </mesh>
        )),
      )}
      {/* Carry-handle grooves on the sides */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (TV_W / 2 + 0.001), TV_BASE + TV_H - 0.2, -0.02]}
          rotation={[0, side * (Math.PI / 2), 0]}
        >
          <planeGeometry args={[0.32, 0.07]} />
          <meshBasicMaterial color="#030303" />
        </mesh>
      ))}

      {/* The sloped well around the glass */}
      <mesh geometry={wellGeometry_} position={[0, SCREEN_Y, FRAME_Z + 0.001]}>
        <meshPhysicalMaterial {...frameBlack} roughness={0.45} envMapIntensity={0.25} side={2} />
      </mesh>

      {/* Glass */}
      <mesh
        geometry={screenGeometry}
        material={screenMaterial}
        position={[0, SCREEN_Y, GLASS_Z]}
      />
      {/* Light spilling past the bezel */}
      <mesh position={[0, SCREEN_Y, FRONT_Z + 0.06]} renderOrder={2}>
        <planeGeometry args={[SCREEN_W * 1.62, SCREEN_H * 1.62]} />
        <primitive object={glowMaterial} attach="material" />
      </mesh>

      {/* Upper strip: a shallow channel across the face */}
      <mesh position={[0, UPPER_STRIP_Y, FRONT_Z + 0.001]}>
        <planeGeometry args={[TV_W - 0.05, UPPER_STRIP_H]} />
        <meshPhysicalMaterial {...casing} color="#a9a59f" />
      </mesh>
      {[UPPER_STRIP_Y + UPPER_STRIP_H / 2, UPPER_STRIP_Y - UPPER_STRIP_H / 2].map((y) => (
        <mesh key={y} position={[0, y, FRONT_Z + 0.0015]}>
          <planeGeometry args={[TV_W - 0.05, 0.004]} />
          <meshBasicMaterial color="#6f6b65" />
        </mesh>
      ))}
      {/* Slot holding the signal lights and the power button */}
      <mesh position={[0, UPPER_STRIP_Y, FRONT_Z + 0.002]}>
        <planeGeometry args={[SLOT_W, SLOT_H]} />
        <meshPhysicalMaterial color="#0b0b0c" roughness={0.55} />
      </mesh>
      {lights.map((light, i) => (
        <group key={i} position={[(i - 2) * 0.034, UPPER_STRIP_Y, FRONT_Z + 0.003]}>
          {/* Domed lens */}
          <mesh material={light.lens} scale={[1, 1, 0.55]}>
            <sphereGeometry args={[0.0105, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          {/* Halation spilling onto the slot */}
          <mesh material={light.halo} position={[0, 0, 0.006]} renderOrder={3}>
            <planeGeometry args={[0.11, 0.11]} />
          </mesh>
        </group>
      ))}
      <RoundedBox
        args={[34 * PX, 22 * PX, 0.016]}
        radius={0.006}
        smoothness={2}
        position={[refX(430), UPPER_STRIP_Y, FRONT_Z + 0.006]}
      >
        <meshPhysicalMaterial color="#121213" roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      {/* Small switch on the right */}
      <RoundedBox
        args={[25 * PX, 15 * PX, 0.02]}
        radius={0.005}
        smoothness={2}
        position={[refX(617), refY(652.5), FRONT_Z + 0.008]}
      >
        <meshPhysicalMaterial color="#8f8a83" roughness={0.45} clearcoat={0.3} />
      </RoundedBox>

      {/* Lower strip, standing slightly proud of the face */}
      <RoundedBox
        args={[TV_W - 0.03, LOWER_STRIP_H, 0.03]}
        radius={0.008}
        smoothness={3}
        position={[0, LOWER_STRIP_Y, FRONT_Z + 0.005]}
      >
        <meshPhysicalMaterial {...casing} />
      </RoundedBox>
      {/* Groove between the strips */}
      <mesh position={[0, refY(672), FRONT_Z + 0.0015]}>
        <planeGeometry args={[TV_W - 0.05, 0.008]} />
        <meshBasicMaterial color="#5a5650" />
      </mesh>
      {/* Inset jack panel */}
      <mesh position={[refX(598.5), refY(697), FRONT_Z + 0.0205]}>
        <planeGeometry args={[91 * PX, 40 * PX]} />
        <meshPhysicalMaterial color="#b1ada7" roughness={0.5} />
      </mesh>
      <Jack x={refX(572)} />
      <Jack x={refX(600)} />

      <Antenna store={store} />
    </group>
  );
}

/* -------------------------------------------------------------- antenna */

const dragPlane = new Plane(new Vector3(0, 0, 1), -ANTENNA_BASE.z);
const dragPoint = new Vector3();
const localRay = new Ray();
const toLocal = new Matrix4();

function Rod({ side, store }: { side: RodSide; store: TvStore }) {
  const group = useRef<Group>(null);
  const tubes = useRef<(Mesh | null)[]>([]);
  const tip = useRef<Mesh>(null);
  const hit = useRef<Mesh>(null);
  const focusRing = useRef<Mesh>(null);

  useFrame(() => {
    const rod = store.rods[side];
    if (!group.current) return;

    group.current.rotation.set(ROD_TILT, 0, -rod.angle);

    // Three telescoping tubes, thick to thin; each covers the next.
    const spans = [Math.min(rod.length, 0.42), Math.min(rod.length, 0.86), rod.length];
    spans.forEach((span, i) => {
      const tube = tubes.current[i];
      if (!tube) return;
      tube.scale.set(1, span, 1);
      tube.position.y = span / 2;
    });

    tip.current?.position.set(0, rod.length, 0);
    hit.current?.position.set(0, rod.length, 0);

    if (focusRing.current) {
      focusRing.current.position.set(0, rod.length, 0);
      focusRing.current.visible = store.focusedRod === side;
    }
  });

  const onDown = (event: ThreeEvent<PointerEvent>) => {
    if (store.dragging) return;
    event.stopPropagation();
    store.dragging = side;
    store.touched = true;
    delete store.snapping[side];
    (event.target as unknown as Element).setPointerCapture?.(event.pointerId);
  };

  const onMove = (event: ThreeEvent<PointerEvent>) => {
    if (store.dragging !== side) return;
    // The TV (and its antenna) can be tilted: work in its own space.
    const antenna = group.current?.parent;
    if (!antenna) return;
    toLocal.copy(antenna.matrixWorld).invert();
    localRay.copy(event.ray).applyMatrix4(toLocal);
    if (!localRay.intersectPlane(dragPlane, dragPoint)) return;

    const dx = dragPoint.x - ANTENNA_BASE.x;
    const dy = dragPoint.y - ANTENNA_BASE.y;
    store.rods[side] = clampRod(side, {
      angle: Math.atan2(dx, Math.max(dy, -0.2)),
      length: Math.hypot(dx, dy),
    });
  };

  const onUp = (event: ThreeEvent<PointerEvent>) => {
    if (store.dragging !== side) return;
    store.dragging = null;
    (event.target as unknown as Element).releasePointerCapture?.(event.pointerId);

    if (rodCloseness(store.rods[side], store.targets[side]) > snapCloseness()) {
      store.snapping[side] = { ...store.targets[side] };
    }
  };

  const radii = [0.013, 0.0095, 0.0068];
  // Bigger grab area for thumbs.
  const hitRadius = useMemo(
    () => (window.matchMedia("(pointer: coarse)").matches ? 0.32 : 0.16),
    [],
  );

  return (
    <group ref={group} position={ANTENNA_BASE}>
      {radii.map((radius, i) => (
        <mesh key={i} ref={(mesh) => void (tubes.current[i] = mesh)}>
          <cylinderGeometry args={[radius, radius, 1, 12]} />
          <meshStandardMaterial color="#d9d9d9" metalness={1} roughness={0.22} />
        </mesh>
      ))}
      <mesh ref={tip}>
        <sphereGeometry args={[0.03, 20, 14]} />
        <meshStandardMaterial color="#e2e2e2" metalness={1} roughness={0.18} />
      </mesh>
      <mesh ref={focusRing} visible={false}>
        <torusGeometry args={[0.075, 0.008, 8, 32]} />
        <meshBasicMaterial color="#1a8cff" toneMapped={false} />
      </mesh>
      {/* Generous invisible handle, easy to grab with a thumb. */}
      <mesh
        ref={hit}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerOver={() => (document.body.style.cursor = "grab")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <sphereGeometry args={[hitRadius, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Antenna({ store }: { store: TvStore }) {
  return (
    <group>
      {/* Hub the rods hinge from */}
      <mesh position={[ANTENNA_BASE.x, ANTENNA_BASE.y - 0.03, ANTENNA_BASE.z]}>
        <cylinderGeometry args={[0.075, 0.09, 0.05, 28]} />
        <meshPhysicalMaterial {...casing} />
      </mesh>
      <mesh position={ANTENNA_BASE}>
        <sphereGeometry args={[0.032, 20, 14]} />
        <meshStandardMaterial color="#c8c8c8" metalness={1} roughness={0.25} />
      </mesh>
      <Rod side="left" store={store} />
      <Rod side="right" store={store} />
    </group>
  );
}

/* ---------------------------------------------------------------- seeds */

const SEED_COUNT = 18;

interface Seed {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  scale: number;
  phase: number;
  spin: number;
  spinSpeed: number;
  tumble: number;
  life: number;
  group: Group | null;
  material: ShaderMaterial;
}

/** Half the visible width at depth z, with a margin. */
function seedSpan(z: number) {
  return (CAMERA_DISTANCE - z) * 0.3 + 0.6;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function respawnSeed(seed: Seed, anywhere: boolean) {
  // Mostly around the TV's depth, a few drifting close past the lens.
  seed.z = Math.random() < 0.22 ? rand(3.5, 6.5) : rand(-2.5, 2.5);
  const span = seedSpan(seed.z);
  seed.x = anywhere ? rand(-span, span) : -span;
  seed.y = TV_BASE - 0.2 + Math.random() * 3.4;
  seed.vx = rand(0.14, 0.3);
  seed.vy = rand(0.02, 0.09);
  seed.scale = rand(0.85, 1.25);
  seed.phase = Math.random() * Math.PI * 2;
  seed.spin = Math.random() * Math.PI * 2;
  seed.spinSpeed = rand(0.4, 1.2) * (Math.random() < 0.5 ? -1 : 1);
  seed.tumble = rand(0.25, 0.6);
  seed.life = anywhere ? 1 : 0;
}

function Seeds({ store }: { store: TvStore }) {
  const geometry = useMemo(() => createSeedGeometry(), []);
  const achene = useMemo(() => createAcheneGeometry(), []);
  const seeds = useMemo<Seed[]>(
    () =>
      Array.from({ length: SEED_COUNT }, () => {
        const seed = {
          group: null,
          material: createFilamentMaterial(SUN_DIRECTION),
        } as unknown as Seed;
        respawnSeed(seed, true);
        return seed;
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      achene.dispose();
      seeds.forEach((seed) => seed.material.dispose());
    },
    [geometry, achene, seeds],
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const time = state.clock.elapsedTime;
    const pace = store.reducedMotion ? 0.3 : 1;

    for (const seed of seeds) {
      seed.x += seed.vx * delta * pace;
      seed.y += seed.vy * delta * pace;
      seed.spin += seed.spinSpeed * delta * pace;
      seed.life = Math.min(1, seed.life + delta * 0.6);
      if (seed.x > seedSpan(seed.z) || seed.y > TV_BASE + 4.6) respawnSeed(seed, false);

      const group = seed.group;
      if (!group) continue;
      const bob = Math.sin(time * 0.8 + seed.phase) * 0.12;
      group.position.set(seed.x, seed.y + bob, seed.z);
      // Spinning slowly about its stalk while the breeze rocks it.
      // Two drifting harmonics, so the rocking never settles into a beat.
      const rockX =
        Math.sin(time * 0.7 + seed.phase) * 0.7 + Math.sin(time * 1.9 + seed.phase * 2.3) * 0.3;
      const rockZ =
        Math.sin(time * 0.55 + seed.phase * 1.7) * 0.7 + Math.sin(time * 1.6 + seed.phase) * 0.3;
      group.rotation.set(rockX * seed.tumble, seed.spin, rockZ * seed.tumble - 0.25);
      group.scale.setScalar(seed.scale);
      seed.material.uniforms.uTime.value = time * pace;
      seed.material.uniforms.uPhase.value = seed.phase;
      seed.material.uniforms.uOpacity.value =
        seed.life * Math.min(1, (seedSpan(seed.z) - seed.x) * 2);
    }
  });

  return (
    <>
      {seeds.map((seed, i) => (
        <group key={i} ref={(g) => void (seed.group = g)}>
          <lineSegments geometry={geometry} material={seed.material} />
          <mesh geometry={achene}>
            <meshStandardMaterial color="#8a6a44" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* --------------------------------------------------------- camera rig */

function CameraRig({ store }: { store: TvStore }) {
  const { camera, size, pointer } = useThree();
  const tilt = useRef({ yaw: 0, pitch: 0 });
  const target = useRef({ yaw: 0, pitch: 0 });
  const eye = useMemo(() => new Vector3(), []);

  useFrame((_, delta) => {
    const perspective = camera as PerspectiveCamera;
    const aspect = size.width / size.height;

    // A long lens from far down the slope, like the reference: it flattens
    // the hill and keeps foreground grass small. Narrow screens widen the
    // lens just enough to keep both antenna tips in frame.
    const portrait = aspect < 0.8;
    const halfWidth = portrait ? FRAME_HALF_WIDTH_PORTRAIT : FRAME_HALF_WIDTH;
    let fov = Math.max(
      BASE_FOV,
      (2 * Math.atan(halfWidth / (CAMERA_DISTANCE * aspect)) * 180) / Math.PI,
    );

    // Slide the frame up so the TV sits low, leaving open sky above it for
    // the caption and buttons.
    let lift = Math.round(size.height * (portrait ? -0.11 : -0.19));

    // The caption and button take a fixed height while the scene scales with
    // the screen, so on shorter screens the antennas ended up behind the
    // button. Keep the tips below it: lower the set if there's room, and if
    // not, also pull back a little so the whole set still fits above the
    // bottom edge.
    if (store.clearTop > 0) {
      const reach = portrait ? TIP_REACH : TIP_REACH_DESKTOP;
      const top = store.clearTop + TIP_CLEARANCE;
      const room = size.height * (1 - GRASS_BELOW) - top;
      const span = reach + BASE_ABOVE_LOOK + TV_BOTTOM_BELOW_LOOK;
      const toRadians = Math.PI / 180;
      // Pixels per world unit at the TV.
      let scale = size.height / (2 * CAMERA_DISTANCE * Math.tan((fov / 2) * toRadians));
      if (scale > room / span) {
        scale = room / span;
        fov = (2 * Math.atan(size.height / (2 * CAMERA_DISTANCE * scale))) / toRadians;
      }
      const lookY = top + (reach + BASE_ABOVE_LOOK) * scale;
      lift = Math.min(lift, Math.round(size.height / 2 - lookY));
    }

    const view = perspective.view;
    const currentLift = view && view.enabled ? view.offsetY : 0;
    if (
      Math.abs(perspective.fov - fov) > 0.01 ||
      currentLift !== lift ||
      (view && view.enabled && (view.fullWidth !== size.width || view.fullHeight !== size.height))
    ) {
      perspective.fov = fov;
      if (lift) {
        perspective.setViewOffset(size.width, size.height, 0, lift, size.width, size.height);
      } else {
        perspective.clearViewOffset();
      }
      perspective.updateProjectionMatrix();
    }

    // A few degrees of look-around, never more. Frozen while dragging.
    if (!store.dragging && !store.reducedMotion) {
      // The whole scene turns together: enough swing to see the TV's
      // sides, and rising high enough at the top to look onto its lid.
      target.current.yaw = pointer.x * 0.24;
      target.current.pitch = 0.015 + pointer.y * 0.11;
    }

    const ease = 1 - Math.exp(-delta * 3.5);
    tilt.current.yaw += (target.current.yaw - tilt.current.yaw) * ease;
    tilt.current.pitch += (target.current.pitch - tilt.current.pitch) * ease;

    eye.set(0, CAMERA_Y - LOOK_AT.y, CAMERA_DISTANCE);
    eye.applyAxisAngle(new Vector3(1, 0, 0), -tilt.current.pitch);
    eye.applyAxisAngle(new Vector3(0, 1, 0), tilt.current.yaw);
    camera.position.copy(LOOK_AT).add(eye);
    camera.lookAt(LOOK_AT);
  });

  return null;
}

/* ---------------------------------------------------------- signal loop */

function SignalLoop({
  store,
  lights,
  onDots,
  onLock,
}: {
  store: TvStore;
  lights: SignalLight[];
  onDots: (dots: number) => void;
  onLock: () => void;
}) {
  const hold = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);

    // Near-miss releases glide onto the sweet spot.
    (Object.keys(store.snapping) as RodSide[]).forEach((side) => {
      const goal = store.snapping[side]!;
      const rod = store.rods[side];
      const k = 1 - Math.exp(-dt * 9);
      rod.angle += (goal.angle - rod.angle) * k;
      rod.length += (goal.length - rod.length) * k;
      if (
        Math.abs(goal.angle - rod.angle) < 0.002 &&
        Math.abs(goal.length - rod.length) < 0.002
      ) {
        store.rods[side] = { ...goal };
        delete store.snapping[side];
      }
    });

    const raw = store.locked ? 1 : signalOf(store.rods, store.targets);
    store.signal += (raw - store.signal) * (1 - Math.exp(-dt * 7));

    const dots = store.locked ? 5 : dotsFor(raw);
    if (dots !== store.dots) {
      store.dots = dots;
      onDots(dots);
    }

    if (!store.locked) {
      hold.current = dots === 5 ? hold.current + dt : 0;
      if (hold.current >= LOCK_HOLD_SECONDS) {
        store.locked = true;
        onLock();
      }
    }

    // Dots: red, then amber, then green as the signal climbs.
    const lit = store.dots;
    const color = lit >= 5 ? DOT_GREEN : lit >= 3 ? DOT_AMBER : DOT_RED;
    const elapsed = (performance.now() - store.startedAt) / 1000;
    const hinting = !store.locked && elapsed > HINT_AFTER_SECONDS && lit < 5;
    const blinkOn = Math.sin(state.clock.elapsedTime * 6) > 0;

    const flicker = 0.92 + Math.sin(state.clock.elapsedTime * 31) * 0.04;

    lights.forEach((light, i) => {
      let on: Color | null = null;
      if (i < lit) {
        on = color;
      } else if (hinting && i === lit && blinkOn) {
        on = lit + 1 >= 5 ? DOT_GREEN : lit + 1 >= 3 ? DOT_AMBER : DOT_RED;
      }

      if (on) {
        light.lens.color.copy(on).multiplyScalar(0.6);
        light.lens.emissive.copy(on);
        light.lens.emissiveIntensity = 2.4;
        light.halo.color.copy(on);
        light.halo.opacity = 0.7 * flicker;
      } else {
        light.lens.color.copy(DOT_OFF);
        light.lens.emissive.setRGB(0, 0, 0);
        light.halo.opacity = 0;
      }
    });
  });

  return null;
}

/* ---------------------------------------------------------------- scene */

export interface TvSceneProps {
  store: TvStore;
  onDots: (dots: number) => void;
  onLock: () => void;
  /** HTML laid onto the screen glass (the video). */
  /** DOM element to pin onto the glass (see ScreenOverlay). */
  screenOverlay?: RefObject<HTMLDivElement | null>;
  /** Called once the first frames have rendered (shaders compiled). */
  onReady?: () => void;
}

/** Pixels of HTML per world unit for content placed on the screen. */
export const SCREEN_HTML_WIDTH = 640;
export const SCREEN_HTML_HEIGHT = 465;

/**
 * Pins a plain DOM element (SCREEN_HTML_WIDTH × SCREEN_HTML_HEIGHT px, origin
 * top-left, absolutely positioned over the canvas) onto the glass by
 * projecting the glass corners every frame. A 2D transform, not CSS 3D:
 * mobile Safari misplaces CSS-3D matrices, and the camera barely tilts.
 */
function ScreenOverlay({
  target,
  rig,
}: {
  target: RefObject<HTMLDivElement | null>;
  rig: RefObject<Group | null>;
}) {
  const { camera, size } = useThree();
  const corner = useMemo(() => new Vector3(), []);
  // Glass corners in the TV's space, in DOM order: top-left, top-right,
  // bottom-right, bottom-left.
  const corners = useMemo(
    () =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(
        ([sx, sy]) =>
          new Vector3((sx * SCREEN_W) / 2, SCREEN_Y + (sy * SCREEN_H) / 2, GLASS_Z + 0.02),
      ),
    [],
  );
  const px = useMemo(() => new Float64Array(8), []);

  useFrame(() => {
    const el = target.current;
    if (!el) return;
    camera.updateMatrixWorld();
    rig.current?.updateWorldMatrix(true, false);
    corners.forEach((c, i) => {
      corner.copy(c);
      if (rig.current) corner.applyMatrix4(rig.current.matrixWorld);
      corner.project(camera);
      px[i * 2] = ((corner.x + 1) / 2) * size.width;
      px[i * 2 + 1] = ((1 - corner.y) / 2) * size.height;
    });
    el.style.transform = quadTransform(px, SCREEN_HTML_WIDTH, SCREEN_HTML_HEIGHT);
  });

  return null;
}

/**
 * CSS matrix3d mapping a w × h box (origin top-left) onto the quad
 * p = [x0,y0 (top-left), x1,y1 (top-right), x2,y2 (bottom-right),
 * x3,y3 (bottom-left)]: a flat 2D projective warp, so the picture keeps
 * the glass's perspective when the TV turns, with no CSS 3D context.
 */
function quadTransform(p: Float64Array, w: number, h: number) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = p;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;
  let g = 0;
  let k = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const det = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / det;
    k = (dx1 * dy3 - dx3 * dy1) / det;
  }
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + k * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => v.toFixed(6)).join(",")})`;
}

/** Wraps the TV so the video overlay can follow its world transform. */
function TvTilt({ rig, children }: { rig: RefObject<Group | null>; children: ReactNode }) {
  return <group ref={rig}>{children}</group>;
}

/** Reports once a few frames are on screen (shaders compiled, sky drawn). */
function ReadySignal({ onReady, store }: { onReady: () => void; store: TvStore }) {
  const frames = useRef(0);
  useFrame((state) => {
    frames.current += 1;
    if (frames.current === 3) {
      onReady();
      // Switch the set on once the scene has faded in.
      store.powerOnAt = state.clock.elapsedTime + 0.45;
    }
  });
  return null;
}


export default function TvScene({ store, onDots, onLock, screenOverlay, onReady }: TvSceneProps) {
  const rig = useRef<Group>(null);
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.5]);
  const lights = useMemo(() => createSignalLights(), []);

  const sky = useMemo(() => createSkyMaterial(), []);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" }}
      camera={{ fov: BASE_FOV, near: 0.1, far: 200, position: [0, CAMERA_Y, CAMERA_DISTANCE] }}
      style={{ touchAction: "none" }}
    >
      {/* Drop resolution if the device can't keep up. */}
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      {/* The flat ground past the hill melts into the horizon, so no dark
          band shows at the frame edges. (Custom shaders ignore fog.) */}
      <fog attach="fog" args={[SKY_HORIZON, 15, 30]} />
      <Sky />
      <Environment resolution={64} frames={1}>
        <mesh material={sky}>
          <sphereGeometry args={[50, 32, 16]} />
        </mesh>
        <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[60, 32]} />
          <meshBasicMaterial color="#3d5a22" />
        </mesh>
      </Environment>

      <hemisphereLight args={["#bcd6ff", "#3a5220", 0.55]} />
      <directionalLight
        position={SUN_DIRECTION.clone().multiplyScalar(10)}
        color="#ffe1b0"
        intensity={2.4}
      />

      <Hill store={store} />
      <TvTilt rig={rig}>
        <Television store={store} lights={lights} />
      </TvTilt>
      <Seeds store={store} />
      <Birds store={store} ground={TV_BASE} span={seedSpan} />
      <Ufo store={store} ground={TV_BASE} span={seedSpan} />
      <ShootingStars store={store} ground={TV_BASE} span={seedSpan} />
      <CameraRig store={store} />
      {screenOverlay ? <ScreenOverlay target={screenOverlay} rig={rig} /> : null}
      <SignalLoop store={store} lights={lights} onDots={onDots} onLock={onLock} />
      {onReady ? <ReadySignal onReady={onReady} store={store} /> : null}
    </Canvas>
  );
}

export const SCREEN_ASPECT = SCREEN_W / SCREEN_H;

/** Pieces the OG image capture page (app/og-scene) reuses. */
export { Television, createSignalLights, LOOK_AT, CAMERA_DISTANCE, CAMERA_Y, TV_W, TV_D, FRONT_Z };
