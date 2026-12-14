"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Html, RoundedBox } from "@react-three/drei";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Plane,
  ShaderMaterial,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";

import {
  createGrassGeometry,
  createGrassMaterial,
  createSkyMaterial,
  displaceGround,
  HILL_HEIGHT,
  hillHeight,
  SUN_DIRECTION,
} from "./landscape";
import { createScreenMaterial } from "./screenMaterial";
import {
  clampRod,
  dotsFor,
  rodCloseness,
  signalOf,
  SNAP_CLOSENESS,
  type RodSide,
} from "./signal";
import type { TvStore } from "./store";

/* ------------------------------------------------------------ dimensions */

const TV_W = 1.35;
const TV_H = 1.18;
/** Depth of the front shell; the tapered CRT hump continues behind it. */
const TV_D = 0.52;
const HUMP_DEPTH = 0.82;
/** The TV sinks a little into the grass. */
const TV_BASE = HILL_HEIGHT - 0.04;
const FRONT_Z = TV_D / 2;

const SCREEN_W = 0.92;
const SCREEN_H = 0.69;
const SCREEN_Y = TV_BASE + TV_H - 0.12 - SCREEN_H / 2;
/** How far the glass edge sits back from the bezel face. */
const WELL_DEPTH = 0.075;
/** Thickness of the front plate; the body box starts behind it. */
const PLATE_DEPTH = 0.1;
const WELL_OUTER_W = SCREEN_W + 0.2;
const WELL_OUTER_H = SCREEN_H + 0.17;

const STRIP_Y = TV_BASE + 0.15;
/** The control ledge sticks out a little from the face. */
const STRIP_Z = FRONT_Z + 0.028;

const ANTENNA_BASE = new Vector3(0, TV_BASE + TV_H + 0.05, FRONT_Z - 0.4);
const ROD_TILT = -0.14;

const LOOK_AT = new Vector3(0, TV_BASE + 1.0, 0);
const CAMERA_DISTANCE = 11;
/** Just above the hilltop, so the TV sits on the skyline. */
const CAMERA_Y = HILL_HEIGHT + 0.38;
const BASE_FOV = 20;
/** Half the width that must stay in frame at the TV: antennas fully out. */
const FRAME_HALF_WIDTH = 1.75;
const LOCK_HOLD_SECONDS = 0.5;
const HINT_AFTER_SECONDS = 30;

const DOT_OFF = new Color("#3a3a3a");
const DOT_RED = new Color("#ff3b30");
const DOT_AMBER = new Color("#ffb020");
const DOT_GREEN = new Color("#3ddc68");

/* ------------------------------------------------------------- textures */

function badgeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 20, 0, 80);
  gradient.addColorStop(0, "#f4f4f4");
  gradient.addColorStop(0.5, "#a9a9a9");
  gradient.addColorStop(1, "#e6e6e6");
  ctx.fillStyle = gradient;
  ctx.font = "italic 700 62px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("National Star", 256, 50);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function seedTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineCap = "round";
  // Stalk.
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(32, 30);
  ctx.lineTo(33, 58);
  ctx.stroke();
  // Pappus fluff.
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 14; i += 1) {
    const a = Math.PI * (1.05 + (i / 13) * 0.9);
    ctx.beginPath();
    ctx.moveTo(32, 30);
    ctx.lineTo(32 + Math.cos(a) * 22, 30 + Math.sin(a) * 18);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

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
) {
  const shape = roundedRectPath(new Shape(), w, h, 0.06) as Shape;
  const hole = new Path();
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
 * The sloped well between the bezel opening and the glass: four quads from
 * an outer rectangle (at z = 0) to an inner one (at z = -depth).
 */
function wellGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
) {
  const ox = outerW / 2;
  const oy = outerH / 2;
  const ix = innerW / 2;
  const iy = innerH / 2;
  const outer = [
    [-ox, -oy],
    [ox, -oy],
    [ox, oy],
    [-ox, oy],
  ];
  const inner = [
    [-ix, -iy],
    [ix, -iy],
    [ix, iy],
    [-ix, iy],
  ];
  const positions: number[] = [];

  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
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
        count: coarse ? 38000 : 90000,
        clearX: TV_W / 2 - 0.03,
        clearZ: TV_D / 2 - 0.03,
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
        <meshStandardMaterial color="#34511d" roughness={1} />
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

const plastic = {
  color: "#0e0e0f",
  envMapIntensity: 0.45,
  roughness: 0.36,
  clearcoat: 0.55,
  clearcoatRoughness: 0.32,
};

function Knob({ x, radius }: { x: number; radius: number }) {
  return (
    <group position={[x, STRIP_Y, STRIP_Z + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[radius, radius * 1.06, 0.045, 28]} />
        <meshPhysicalMaterial color="#1b1b1c" roughness={0.42} clearcoat={0.4} />
      </mesh>
      {/* Pointer line on the knob face. */}
      <mesh position={[0, 0.0235, -radius * 0.45]}>
        <boxGeometry args={[radius * 0.14, 0.002, radius * 0.8]} />
        <meshBasicMaterial color="#9a9a9a" />
      </mesh>
    </group>
  );
}

function Television({
  store,
  dotMaterials,
  children,
}: {
  store: TvStore;
  dotMaterials: MeshBasicMaterial[];
  children?: ReactNode;
}) {
  const screenMaterial = useMemo(() => createScreenMaterial(), []);
  const badge = useMemo(() => badgeTexture(), []);
  const lockFade = useRef(0);

  const glowMaterial = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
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
          void main() {
            vec2 p = (vUv - 0.5) * vec2(1.62, 1.6);
            vec2 inner = vec2(0.46, 0.35) * 1.02;
            float d = length(max(abs(p * 1.0) - inner, 0.0));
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
    const geometry = new PlaneGeometry(SCREEN_W, SCREEN_H, 24, 18);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 1) {
      const u = position.getX(i) / (SCREEN_W / 2);
      const v = position.getY(i) / (SCREEN_H / 2);
      position.setZ(i, 0.04 * (1 - u * u * 0.6) * (1 - v * v * 0.6));
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  const humpGeometry = useMemo(
    () => taperedBox(TV_W * 0.94, TV_H * 0.9, TV_W * 0.52, TV_H * 0.5, HUMP_DEPTH, -0.06),
    [],
  );
  const plateGeometry = useMemo(
    () =>
      bezelPlate(
        TV_W - 0.024,
        TV_H - 0.024,
        WELL_OUTER_W,
        WELL_OUTER_H,
        SCREEN_Y - (TV_BASE + TV_H / 2),
        PLATE_DEPTH - 0.024,
      ),
    [],
  );
  const wellGeometry_ = useMemo(
    () =>
      wellGeometry(WELL_OUTER_W, WELL_OUTER_H, SCREEN_W + 0.01, SCREEN_H + 0.01, WELL_DEPTH),
    [],
  );

  useEffect(
    () => () => {
      humpGeometry.dispose();
      plateGeometry.dispose();
      wellGeometry_.dispose();
      screenMaterial.dispose();
      badge.dispose();
      glowMaterial.dispose();
      screenGeometry.dispose();
    },
    [screenMaterial, badge, glowMaterial, screenGeometry],
  );

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    lockFade.current = Math.min(
      1,
      lockFade.current + (store.locked ? delta / 0.25 : -1),
    );
    lockFade.current = Math.max(0, lockFade.current);

    screenMaterial.uniforms.uTime.value = time;
    screenMaterial.uniforms.uSignal.value = store.signal;
    screenMaterial.uniforms.uLock.value = lockFade.current;
    screenMaterial.uniforms.uRoll.value = store.reducedMotion ? 0.3 : 1;
    glowMaterial.uniforms.uAmount.value = screenGlow(store, time);
  });

  return (
    <group>
      {/* Front shell: the body box stops behind the front plate, whose
          opening shows the glass. */}
      <RoundedBox
        args={[TV_W, TV_H, TV_D - PLATE_DEPTH + 0.02]}
        radius={0.06}
        smoothness={5}
        position={[0, TV_BASE + TV_H / 2, -PLATE_DEPTH / 2 + 0.01 - 0.0]}
      >
        <meshPhysicalMaterial {...plastic} />
      </RoundedBox>
      <mesh geometry={plateGeometry} position={[0, TV_BASE + TV_H / 2, FRONT_Z - 0.012]}>
        <meshPhysicalMaterial {...plastic} />
      </mesh>
      {/* Back wall of the opening, behind the glass */}
      <mesh position={[0, SCREEN_Y, FRONT_Z - PLATE_DEPTH - 0.005]}>
        <planeGeometry args={[WELL_OUTER_W, WELL_OUTER_H]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* Tapered CRT hump behind it */}
      <mesh
        geometry={humpGeometry}
        position={[0, TV_BASE + TV_H * 0.5, -TV_D / 2 + 0.02]}
      >
        <meshPhysicalMaterial {...plastic} roughness={0.5} clearcoat={0.2} />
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
      <mesh geometry={wellGeometry_} position={[0, SCREEN_Y, FRONT_Z + 0.001]}>
        <meshPhysicalMaterial color="#121213" roughness={0.45} clearcoat={0.5} side={2} />
      </mesh>

      {/* Glass */}
      <mesh
        geometry={screenGeometry}
        material={screenMaterial}
        position={[0, SCREEN_Y, FRONT_Z - WELL_DEPTH]}
      />
      {/* Light spilling past the bezel */}
      <mesh position={[0, SCREEN_Y, FRONT_Z + 0.06]} renderOrder={2}>
        <planeGeometry args={[SCREEN_W * 1.62, SCREEN_H * 1.62]} />
        <primitive object={glowMaterial} attach="material" />
      </mesh>

      {/* Control strip under the screen */}
      <RoundedBox
        args={[TV_W - 0.12, 0.2, 0.06]}
        radius={0.015}
        smoothness={3}
        position={[0, STRIP_Y, STRIP_Z - 0.03]}
      >
        <meshPhysicalMaterial color="#19191a" roughness={0.42} clearcoat={0.5} />
      </RoundedBox>
      {/* Speaker grille */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[-0.5 + i * 0.04, STRIP_Y, STRIP_Z + 0.002]}>
          <planeGeometry args={[0.014, 0.13]} />
          <meshBasicMaterial color="#030303" />
        </mesh>
      ))}
      {/* Badge */}
      <mesh position={[-0.04, STRIP_Y + 0.035, STRIP_Z + 0.002]}>
        <planeGeometry args={[0.34, 0.064]} />
        <meshBasicMaterial map={badge} transparent toneMapped={false} />
      </mesh>
      {/* Signal dots */}
      {dotMaterials.map((material, i) => (
        <mesh
          key={i}
          material={material}
          position={[-0.13 + i * 0.045, STRIP_Y - 0.045, STRIP_Z + 0.003]}
        >
          <circleGeometry args={[0.0115, 20]} />
        </mesh>
      ))}
      <Knob x={0.22} radius={0.038} />
      <Knob x={0.32} radius={0.038} />
      <Knob x={0.46} radius={0.06} />

      <Antenna store={store} />
      {children}
    </group>
  );
}

/* -------------------------------------------------------------- antenna */

const dragPlane = new Plane(new Vector3(0, 0, 1), -ANTENNA_BASE.z);
const dragPoint = new Vector3();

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
    delete store.snapping[side];
    (event.target as unknown as Element).setPointerCapture?.(event.pointerId);
  };

  const onMove = (event: ThreeEvent<PointerEvent>) => {
    if (store.dragging !== side) return;
    if (!event.ray.intersectPlane(dragPlane, dragPoint)) return;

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

    if (rodCloseness(store.rods[side], store.targets[side]) > SNAP_CLOSENESS) {
      store.snapping[side] = { ...store.targets[side] };
    }
  };

  const radii = [0.013, 0.0095, 0.0068];
  // Bigger grab area for thumbs.
  const hitRadius = useMemo(
    () => (window.matchMedia("(pointer: coarse)").matches ? 0.26 : 0.16),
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
        <meshPhysicalMaterial {...plastic} />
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

const SEED_COUNT = 16;

function Seeds({ store }: { store: TvStore }) {
  const texture = useMemo(() => seedTexture(), []);
  const material = useMemo(
    () => new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }),
    [texture],
  );
  const sprites = useRef<(Sprite | null)[]>([]);
  const seeds = useMemo(
    () =>
      Array.from({ length: SEED_COUNT }, () => ({
        x: (Math.random() - 0.5) * 12,
        y: TV_BASE - 0.3 + Math.random() * 3.2,
        z: -1.5 + Math.random() * 4,
        speed: 0.12 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        size: 0.08 + Math.random() * 0.07,
      })),
    [],
  );

  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
    },
    [texture, material],
  );

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const pace = store.reducedMotion ? 0.3 : 1;

    seeds.forEach((seed, i) => {
      seed.x += seed.speed * delta * pace;
      if (seed.x > 6.5) seed.x = -6.5;
      const sprite = sprites.current[i];
      if (!sprite) return;
      sprite.position.set(
        seed.x,
        seed.y + Math.sin(time * 0.7 + seed.phase) * 0.18,
        seed.z,
      );
      sprite.material.rotation = Math.sin(time * 0.9 + seed.phase) * 0.5;
    });
  });

  return (
    <>
      {seeds.map((seed, i) => (
        <sprite
          key={i}
          ref={(sprite) => void (sprites.current[i] = sprite)}
          material={material}
          scale={[seed.size, seed.size, 1]}
        />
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
    const fov = Math.max(
      BASE_FOV,
      (2 * Math.atan(FRAME_HALF_WIDTH / (CAMERA_DISTANCE * aspect)) * 180) / Math.PI,
    );

    if (Math.abs(perspective.fov - fov) > 0.01) {
      perspective.fov = fov;
      perspective.updateProjectionMatrix();
    }

    // A few degrees of look-around, never more. Frozen while dragging.
    if (!store.dragging && !store.reducedMotion) {
      target.current.yaw = pointer.x * 0.1;
      target.current.pitch = pointer.y * 0.045;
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
  dotMaterials,
  onDots,
  onLock,
}: {
  store: TvStore;
  dotMaterials: MeshBasicMaterial[];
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

    dotMaterials.forEach((material, i) => {
      if (i < lit) {
        material.color.copy(color);
      } else if (hinting && i === lit && blinkOn) {
        material.color.copy(lit + 1 >= 5 ? DOT_GREEN : lit + 1 >= 3 ? DOT_AMBER : DOT_RED);
      } else {
        material.color.copy(DOT_OFF);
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
  screenContent?: ReactNode;
}

/** Pixels of HTML per world unit for content placed on the screen. */
export const SCREEN_HTML_WIDTH = 640;

export default function TvScene({ store, onDots, onLock, screenContent }: TvSceneProps) {
  const dotMaterials = useMemo(
    () =>
      Array.from(
        { length: 5 },
        () => new MeshBasicMaterial({ color: DOT_OFF, toneMapped: false }),
      ),
    [],
  );

  const sky = useMemo(() => createSkyMaterial(), []);
  const htmlScale = SCREEN_W / (SCREEN_HTML_WIDTH / 40);

  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: BASE_FOV, near: 0.1, far: 200, position: [0, 1, CAMERA_DISTANCE] }}
      style={{ touchAction: "none" }}
    >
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
      <Television store={store} dotMaterials={dotMaterials}>
        {screenContent ? (
          <Html
            transform
            position={[0, SCREEN_Y, FRONT_Z - 0.03]}
            scale={htmlScale}
            pointerEvents="none"
            zIndexRange={[10, 0]}
          >
            {screenContent}
          </Html>
        ) : null}
      </Television>
      <Seeds store={store} />
      <CameraRig store={store} />
      <SignalLoop store={store} dotMaterials={dotMaterials} onDots={onDots} onLock={onLock} />
    </Canvas>
  );
}

export const SCREEN_ASPECT = SCREEN_W / SCREEN_H;
