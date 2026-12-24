"use client";

import React, { useEffect, useRef } from "react";

/*
 * A brushed-metal sheen for a coloured panel. The mouse tilts the light, as if
 * turning a metal card in your hand: bands of reflection slide across the
 * surface, broken up by fine brush lines, with tiny flakes glinting in them.
 *
 * Put it inside a positioned element, behind the text. It listens to that
 * element, draws light only (clear everywhere else), and stops drawing as soon
 * as the light comes to rest. Touch screens and reduced motion get nothing.
 */

/** How bright the sheen gets. Higher starts to wash out white text. */
const STRENGTH = 0.24;
/** How the light trails the mouse, and how it fades in and out. */
const FOLLOW = { stiffness: 70, damping: 15 };
const FADE = { stiffness: 22, damping: 9 };
/** Sharp enough for the brush lines without drawing every retina pixel. */
const MAX_DENSITY = 1.5;

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uSize;     // in CSS pixels
uniform float uDensity;
uniform vec2 uLight;    // in CSS pixels, from the top left
uniform float uAmount;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDensity - gl_FragCoord.y) / uDensity;
  vec2 away = p - uLight;
  vec2 tilt = uLight / uSize - 0.5;

  // Brush lines: long along the grain, a pixel or two across it.
  float brush = noise(vec2(p.x * 0.008, p.y * 0.85)) * 0.65
              + noise(vec2(p.x * 0.03 + 40.0, p.y * 0.4)) * 0.35 - 0.5;
  // The sheet is never quite flat, so reflections bend a little.
  float bend = noise(p * 0.0035 + 7.0) - 0.5;

  // Distance across the bands, which lean from top left to bottom right. They
  // slide in on entry and on out on leaving.
  float across = dot(away, vec2(0.88, -0.475)) / 300.0;
  across += brush * 0.26 + bend * 0.55 + (1.0 - uAmount) * 1.6;

  float band = exp(-across * across * 3.2);
  float core = exp(-across * across * 26.0);
  float side = pow(0.5 + 0.5 * cos(across * 3.6 + tilt.x * 5.0 + 2.4), 6.0);
  float reach = exp(-dot(away, away) / (2.0 * 430.0 * 430.0));
  float sheen = (band * 0.7 + core * 0.45 + side * 0.4) * reach;
  sheen *= 0.78 + brush * 0.95;

  // Flakes: each catches the light at its own angle.
  vec2 cell = floor(p / 1.6);
  float angle = hash(cell) * 6.2832 + dot(uLight, vec2(0.021, 0.017)) * (0.6 + hash(cell + 9.0));
  float flake = pow(max(sin(angle), 0.0), 36.0) * step(0.72, hash(cell + 3.0));
  sheen += flake * reach * (0.15 + band * 0.75);

  // Cold steel, with a hint of cyan and violet at the edges of the bands.
  vec3 steel = vec3(0.74, 0.87, 1.0);
  vec3 tint = 0.5 + 0.5 * cos(across * 2.2 + tilt.y * 2.0 + vec3(3.4, 0.6, 0.0));
  vec3 light = mix(steel, tint, 0.38) * max(sheen, 0.0) * uAmount * ${STRENGTH.toFixed(2)};

  float alpha = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0);
  gl_FragColor = vec4(min(light, alpha), alpha);
}
`;

type Spring = { stiffness: number; damping: number };

const start = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  // One triangle that covers the canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  return { gl, size: at("uSize"), density: at("uDensity"), light: at("uLight"), amount: at("uAmount") };
};

const MetalShimmer = () => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const panel = host?.parentElement;
    if (!host || !panel) return;

    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const x = { at: 0, to: 0, speed: 0 };
    const y = { at: 0, to: 0, speed: 0 };
    const amount = { at: 0, to: 0, speed: 0 };
    let canvas: HTMLCanvasElement | null = null;
    let view: ReturnType<typeof start> = null;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const advance = (v: typeof x, { stiffness, damping }: Spring, dt: number, close: number) => {
      v.speed += ((v.to - v.at) * stiffness - v.speed * damping) * dt;
      v.at += v.speed * dt;
      if (Math.abs(v.to - v.at) > close || Math.abs(v.speed) > close * 10) return true;
      v.at = v.to;
      v.speed = 0;
      return false;
    };

    const draw = () => {
      if (!view) return;
      const { gl } = view;
      gl.uniform2f(view.light, x.at, y.at);
      gl.uniform1f(view.amount, Math.min(Math.max(amount.at, 0), 1));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      const elapsed = Math.min(Math.max((now - last) / 1000, 0), 0.1);
      last = now;
      const steps = Math.max(1, Math.ceil(elapsed * 120));
      let moving = false;
      for (let s = 0; s < steps; s++) {
        const dt = elapsed / steps;
        const a = advance(x, FOLLOW, dt, 0.1);
        const b = advance(y, FOLLOW, dt, 0.1);
        const c = advance(amount, FADE, dt, 0.002);
        moving = a || b || c;
      }
      draw();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !view) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const fit = () => {
      width = panel.clientWidth;
      height = panel.clientHeight;
      if (!canvas || !view) return;
      const density = Math.min(window.devicePixelRatio || 1, MAX_DENSITY);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      view.gl.viewport(0, 0, canvas.width, canvas.height);
      view.gl.uniform2f(view.size, width, height);
      view.gl.uniform1f(view.density, density);
      draw();
    };

    // Built only when the panel comes near, and only where it can be used.
    const build = () => {
      if (canvas || !canHover.matches || still.matches) return;
      canvas = document.createElement("canvas");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      view = start(canvas);
      if (!view) return;
      canvas.addEventListener("webglcontextlost", () => {
        cancelAnimationFrame(frame);
        frame = 0;
        view = null;
        canvas?.remove();
      });
      host.append(canvas);
      fit();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still.matches) return;
      build();
      const box = panel.getBoundingClientRect();
      x.to = e.clientX - box.left;
      y.to = e.clientY - box.top;
      // Fresh in: the light starts where the mouse is.
      if (amount.at < 0.02) {
        x.at = x.to;
        y.at = y.to;
      }
      amount.to = 1;
      wake();
    };
    const onLeave = () => {
      amount.to = 0;
      wake();
    };
    const onStill = () => {
      if (still.matches) onLeave();
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        build();
        near.disconnect();
      },
      { rootMargin: "300px" },
    );
    near.observe(panel);
    const resize = new ResizeObserver(fit);
    resize.observe(panel);
    panel.addEventListener("pointermove", onMove);
    panel.addEventListener("pointerleave", onLeave);
    still.addEventListener("change", onStill);

    return () => {
      cancelAnimationFrame(frame);
      near.disconnect();
      resize.disconnect();
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerleave", onLeave);
      still.removeEventListener("change", onStill);
      canvas?.remove();
      view?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10" />;
};

export default MetalShimmer;
