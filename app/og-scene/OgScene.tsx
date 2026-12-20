"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, type PerspectiveCamera, PlaneGeometry, ShaderMaterial } from "three";
import {
  Television,
  createSignalLights,
  CAMERA_DISTANCE,
  CAMERA_Y,
  FRONT_Z,
  LOOK_AT,
  TV_D,
  TV_W,
} from "@/app/components/tv404/TvScene";
import {
  SUN_DIRECTION,
  createGrassGeometry,
  createGrassMaterial,
  createSkyMaterial,
  displaceGround,
} from "@/app/components/tv404/landscape";
import { createTvStore } from "@/app/components/tv404/store";

export const OG_W = 1200;
export const OG_H = 630;

/** One loop, in seconds. The capture crossfades its tail into its head. */
export const LOOP = 6;
const ON_AT = 1.1;
const OFF_AT = 4.3;
const OFF_TIME = 0.32;

const FRAMING = { halfWidth: 3.15, rise: 0.14, lookUp: 0.21 };

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** Screen power 0–1: the CRT's own warm-up, then a quick collapse. */
function powerAt(t: number) {
  if (t < ON_AT) return 0;
  if (t < OFF_AT) return Math.min(1, (t - ON_AT) / 1.1);
  // Power-off runs the warm-up backwards, fast: the picture squeezes to a
  // line, then the line to nothing.
  return Math.max(0, 1 - (t - OFF_AT) / OFF_TIME);
}

/** Snow, then the logo rolls up through it, then snow again before off. */
function signalAt(t: number) {
  return 0.3 + 0.48 * smooth((Math.sin((t - 2.4) * 2.4) + 0.2) / 1.2) * smooth((t - 2.2) / 0.5);
}

/** White wordmark on black, for the picture under the static. */
function logoTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 372;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  const img = new Image();
  img.onload = () => {
    const w = 300;
    const h = (w * 24) / 74;
    // Tint the grey SVG white on its own canvas, then place it on black.
    const mark = document.createElement("canvas");
    mark.width = w;
    mark.height = h;
    const m = mark.getContext("2d")!;
    m.drawImage(img, 0, 0, w, h);
    m.globalCompositeOperation = "source-in";
    m.fillStyle = "#fff";
    m.fillRect(0, 0, w, h);
    ctx.drawImage(mark, (canvas.width - w) / 2, (canvas.height - h) / 2);
    texture.needsUpdate = true;
    (window as unknown as { __ogLogo?: boolean }).__ogLogo = true;
  };
  img.src = "/images/roml3n-logo.svg";
  return texture;
}

/** The 404's hill, with grass out to the frame's wider edges. */
function WideHill() {
  const ground = useMemo(() => {
    // Only under the grass: with no sky or fog to hide it, any flat ground
    // past the hill shows as a dark band.
    const geometry = new PlaneGeometry(28, 14, 200, 100);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, 2.5);
    displaceGround(geometry);
    return geometry;
  }, []);
  const grass = useMemo(
    () =>
      createGrassGeometry({
        count: 260000,
        footprint: { halfX: TV_W / 2, minZ: -TV_D / 2 - 0.7, maxZ: FRONT_Z },
        field: { minX: -14, maxX: 14, minZ: -4.5, maxZ: 9.5 },
      }),
    [],
  );
  const material = useMemo(() => createGrassMaterial(), []);
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uWind.value = 1;
    material.uniforms.uCamPos.value.copy(state.camera.position);
  });
  return (
    <>
      <mesh geometry={ground}>
        <meshStandardMaterial color="#1d2a16" roughness={1} />
      </mesh>
      <mesh geometry={grass} material={material} frustumCulled={false} />
    </>
  );
}

function Director() {
  const { scene, camera, size, advance } = useThree();
  const logo = useMemo(() => logoTexture(), []);
  const found = useRef<{ screen?: ShaderMaterial; glow?: ShaderMaterial; grass?: ShaderMaterial }>({});

  // Framing: the TV on the crest, low in the frame, headline room above.
  const frame = useMemo(
    () => (halfWidth: number, rise: number, lookUp: number) => {
      const cam = camera as PerspectiveCamera;
      const aspect = size.width / size.height;
      cam.fov = (2 * Math.atan(halfWidth / aspect / CAMERA_DISTANCE) * 180) / Math.PI;
      cam.position.set(0, CAMERA_Y + rise, CAMERA_DISTANCE);
      cam.lookAt(LOOK_AT.x, LOOK_AT.y + lookUp, LOOK_AT.z);
      cam.updateProjectionMatrix();
    },
    [camera, size],
  );
  useEffect(() => frame(FRAMING.halfWidth, FRAMING.rise, FRAMING.lookUp), [frame]);

  useEffect(() => {
    (window as unknown as { __og: unknown }).__og = {
      loop: LOOP,
      render: (t: number) => advance(t),
      frame,
      scene,
    };
  }, [advance, frame, scene]);

  useFrame((state) => {
    const f = found.current;
    if (!f.screen) {
      scene.traverse((o) => {
        const m = (o as { material?: unknown }).material;
        if (!(m instanceof ShaderMaterial)) return;
        if (m.uniforms.uPower) f.screen = m;
        else if (m.uniforms.uGlow) f.grass = m;
        else if (m.uniforms.uAmount) f.glow = m;
      });
      // TS can't see the traverse callback's writes.
      const screen = f.screen as ShaderMaterial | undefined;
      if (screen) {
        screen.uniforms.uPic = { value: logo };
        screen.fragmentShader = screen.fragmentShader
          .replace("uniform float uPower;", "uniform float uPower;\n      uniform sampler2D uPic;")
          .replace("float pic = testCard(p);", "float pic = texture2D(uPic, p).r;")
          .replace("float ghost = testCard(p - vec2(0.035, 0.0));", "float ghost = texture2D(uPic, p - vec2(0.035, 0.0)).r;");
        screen.needsUpdate = true;
      }
    }
    const t = state.clock.elapsedTime % LOOP;
    const power = powerAt(t);
    if (f.screen) {
      const u = f.screen.uniforms;
      u.uPower.value = power;
      u.uSignal.value = signalAt(t);
      u.uOsdAmount.value = 0;
      u.uLock.value = 0;
      u.uRoll.value = 1;
    }
    if (f.glow) f.glow.uniforms.uAmount.value = power * 0.6;
    if (f.grass) f.grass.uniforms.uGlow.value = power * 0.6;
  });

  return null;
}

export default function OgScene() {
  const store = useMemo(() => createTvStore(false), []);
  const lights = useMemo(() => createSignalLights(), []);
  const sky = useMemo(() => createSkyMaterial(), []);

  return (
    <div
      className="fixed left-0 top-0 z-[2147483647] overflow-hidden bg-[#EFEFEF]"
      style={{ width: OG_W, height: OG_H, cursor: "none" }}
    >
      <Canvas
        frameloop="never"
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ fov: 20, near: 0.1, far: 200 }}
        style={{ position: "absolute", inset: 0 }}
      >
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
        <directionalLight position={SUN_DIRECTION.clone().multiplyScalar(10)} color="#ffe1b0" intensity={2.4} />
        <WideHill />
        <Television store={store} lights={lights} />
        <Director />
      </Canvas>
      <h1 className="absolute inset-x-0 top-[38px] text-center font-season text-[56px] font-normal leading-[1.08] tracking-[-0.01em] text-fullgrey">
        Roman is a designer
        <br />
        who builds
      </h1>
    </div>
  );
}
