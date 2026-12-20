"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { PerspectiveCamera, PlaneGeometry, Vector2, Vector3 } from "three";
import {
  HILL_HEIGHT,
  SUN_DIRECTION,
  createGrassGeometry,
  createGrassMaterial,
  displaceGround,
} from "../tv404/landscape";
import { HEADROOM } from "./hillFrame";
import { setRustle } from "@/app/components/sound/uiSound";

/*
 * The 404 page's hill, on its own: no sky, no TV, no visitors. Just the
 * crest of the grass swaying, which parts wherever the pointer brushes it.
 */

// A gentler hill than the 404 page's, so it reads as a long rise.
const FLATTEN = 0.4;
const CREST = HILL_HEIGHT * FLATTEN;
// The same long lens from down the slope, just over the crest.
const CAMERA = { y: CREST + 0.12, distance: 11 };
// How much of the hill fits across the strip, and where the eye rests.
const HALF_WIDTH = 5.6;
const LOOK_Y = CREST - 0.38;

type Touch = {
  target: Vector3;
  over: boolean;
};

function Hill({ still, touch, onOver }: { still: boolean; touch: Touch; onOver: (over: boolean) => void }) {
  const ground = useMemo(() => {
    const geometry = new PlaneGeometry(24, 16, 96, 64);
    geometry.rotateX(-Math.PI / 2);
    displaceGround(geometry, FLATTEN);
    return geometry;
  }, []);

  // What the pointer touches: an unseen skin at blade-tip height, so the
  // grass standing up past the crest still answers, not just the soil.
  const canopy = useMemo(() => {
    const geometry = ground.clone();
    geometry.translate(0, 0.26, 0);
    return geometry;
  }, [ground]);

  const coarse = useMemo(
    () => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768,
    [],
  );

  // The crest and the slope down toward the camera; the far side is hidden.
  const grass = useMemo(
    () =>
      createGrassGeometry({
        count: coarse ? 45000 : 100000,
        field: { minX: -8, maxX: 8, minZ: -2.6, maxZ: 7.5 },
        heightScale: FLATTEN,
      }),
    [coarse],
  );
  const material = useMemo(() => {
    const m = createGrassMaterial();
    m.uniforms.uContact.value = 0;
    // Blades sag downhill with the flatter slope.
    m.uniforms.uHill.value.x = CREST;
    return m;
  }, []);

  useEffect(
    () => () => {
      ground.dispose();
      canopy.dispose();
      grass.dispose();
      material.dispose();
    },
    [ground, canopy, grass, material],
  );

  const hand = useMemo(
    () => ({ at: new Vector3(0, -100, 0), last: new Vector3(), stir: new Vector2(), push: 0, placed: false }),
    [],
  );

  useFrame((state, delta) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uWind.value = still ? 0.2 : 1;
    u.uCamPos.value.copy(state.camera.position);

    const dt = Math.min(delta, 0.1);
    if (touch.over) {
      if (!hand.placed) {
        // Land where the pointer came in, not sliding over from the last spot.
        hand.at.copy(touch.target);
        hand.placed = true;
      }
      hand.last.copy(hand.at);
      hand.at.lerp(touch.target, 1 - Math.exp(-dt * 14));
      // Stroke direction, eased, so blades get swept along and settle back.
      const vx = (hand.at.x - hand.last.x) / Math.max(dt, 1e-3);
      const vz = (hand.at.z - hand.last.z) / Math.max(dt, 1e-3);
      hand.stir.lerp(new Vector2(vx, vz).clampLength(0, 1.8), 1 - Math.exp(-dt * 6));
    } else {
      hand.placed = false;
      hand.stir.multiplyScalar(Math.exp(-dt * 4));
    }
    // Press in quickly, let go slowly: grass springs back with a lag.
    const goal = touch.over ? 1 : 0;
    hand.push += (goal - hand.push) * (1 - Math.exp(-dt * (touch.over ? 8 : 2.5)));

    u.uPointer.value.copy(hand.at);
    u.uPush.value = hand.push;
    u.uStir.value.copy(hand.stir);

    // Rustle with the stroke: louder the faster the pointer moves through.
    const speed = touch.over ? hand.stir.length() / 1.2 : 0;
    setRustle(speed < 0.05 ? 0 : speed ** 1.4);
  });

  useEffect(() => () => setRustle(0), []);

  const move = (event: ThreeEvent<PointerEvent>) => {
    touch.target.copy(event.point);
    if (!touch.over) {
      touch.over = true;
      onOver(true);
    }
  };
  const leave = () => {
    touch.over = false;
    onOver(false);
  };

  return (
    <>
      <mesh geometry={ground} raycast={() => null}>
        <meshStandardMaterial color="#1d2a16" roughness={1} />
      </mesh>
      <mesh geometry={canopy} onPointerMove={move} onPointerOut={leave}>
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <mesh geometry={grass} material={material} frustumCulled={false} raycast={() => null} />
    </>
  );
}

/** Frames the same slice of hill whatever the strip's width. */
function Lens() {
  const { camera, size } = useThree();
  useEffect(() => {
    const perspective = camera as PerspectiveCamera;
    // The hill strip is the lower part of the canvas; the rest is headroom.
    const strip = Math.round(size.height / (1 + HEADROOM));
    const aspect = size.width / strip;
    perspective.fov = (2 * Math.atan(HALF_WIDTH / (CAMERA.distance * aspect)) * 180) / Math.PI;
    perspective.setViewOffset(size.width, strip, 0, strip - size.height, size.width, size.height);
    perspective.position.set(0, CAMERA.y, CAMERA.distance);
    perspective.lookAt(0, LOOK_Y, 0);
    perspective.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function HillCanvas({
  active,
  still,
  onOver,
}: {
  active: boolean;
  still: boolean;
  onOver: (over: boolean) => void;
}) {
  const touch = useRef<Touch>({ target: new Vector3(), over: false });

  return (
    <Canvas
      // Sleeps while the footer is off screen.
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" }}
      camera={{ fov: 10, near: 0.1, far: 60, position: [0, CAMERA.y, CAMERA.distance] }}
      // Let the page still scroll when a finger drags across the grass.
      style={{ touchAction: "pan-y" }}
    >
      <hemisphereLight args={["#bcd6ff", "#3a5220", 0.55]} />
      <directionalLight position={SUN_DIRECTION.clone().multiplyScalar(10)} color="#ffe1b0" intensity={2.4} />
      <Hill still={still} touch={touch.current} onOver={onOver} />
      <Lens />
    </Canvas>
  );
}
