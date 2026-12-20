"use client";

/*
 * Tiny UI sound player for the CC0 cues from UI SFX (uisfx.com, "minimal"
 * pack), stored in public/sounds.
 *
 * - Web Audio, so short cues can overlap and fire with no delay. Each file is
 *   fetched and decoded once, on first use.
 * - Browsers keep audio locked until the first click or key press, so
 *   anything before that stays silent.
 * - Hover cues are for a mouse only; callers check the pointer type.
 * - Repeats of the same cue closer than `gap` are dropped, so running the
 *   pointer down a list ticks instead of rattling.
 */

// detune: random pitch spread per play, so fast repeats don't sound looped.
const CUES = {
  hover: { src: "/sounds/hover.mp3", volume: 0.12, gap: 70, detune: 0 },
  // UI SFX "typing": a tiny key contact, used as a click-wheel tick.
  tick: { src: "/sounds/tick.mp3", volume: 0.09, gap: 32, detune: 0.05 },
  open: { src: "/sounds/open.mp3", volume: 0.18, gap: 150, detune: 0 },
  close: { src: "/sounds/close.mp3", volume: 0.17, gap: 150, detune: 0 },
} as const;

export type UiSound = keyof typeof CUES;

let context: AudioContext | null = null;
const buffers = new Map<UiSound, Promise<AudioBuffer | null>>();
const lastPlayed = new Map<UiSound, number>();

const getContext = () => {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    context = new Ctx();
  }
  return context;
};

const load = (name: UiSound) => {
  let pending = buffers.get(name);
  if (!pending) {
    const ctx = getContext();
    pending = ctx
      ? fetch(CUES[name].src)
          .then((res) => res.arrayBuffer())
          .then((data) => ctx.decodeAudioData(data))
          .catch(() => null)
      : Promise.resolve(null);
    buffers.set(name, pending);
  }
  return pending;
};

/** Fetch and decode cues ahead of time, e.g. when a page with sounds mounts. */
export const preloadSounds = (...names: UiSound[]) => {
  names.forEach((name) => void load(name));
};

export const playSound = (name: UiSound) => {
  const ctx = getContext();
  if (!ctx) return;

  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < CUES[name].gap) return;
  lastPlayed.set(name, now);

  // Still locked until the visitor has interacted with the page.
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);

  void load(name).then((buffer) => {
    if (!buffer || ctx.state !== "running") return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = CUES[name].volume;
    source.buffer = buffer;
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * CUES[name].detune;
    source.connect(gain).connect(ctx.destination);
    source.start();
  });
};

/*
 * Grass rustle: no sample, just shaped noise made once and looped, filtered to
 * a soft, airy band. Its level follows how fast the pointer moves through the
 * grass, so a slow brush whispers, a quick sweep swishes, and it falls silent
 * when the pointer is still or gone.
 */
const RUSTLE_MAX = 0.04;
let rustleGain: GainNode | null = null;
let rustleLevel = 0;

const startRustle = (ctx: AudioContext) => {
  const seconds = 3;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Noise in uneven little grains, like many blades brushing at once,
  // instead of a steady hiss.
  let grain = 0;
  for (let i = 0; i < data.length; i++) {
    if (Math.random() < 0.0016) grain = 0.35 + Math.random() * 0.65;
    grain *= 0.9993;
    data[i] = (Math.random() * 2 - 1) * (0.25 + grain);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 2000;
  band.Q.value = 0.6;

  const soften = ctx.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 4200;

  rustleGain = ctx.createGain();
  rustleGain.gain.value = 0;

  source.connect(band).connect(soften).connect(rustleGain).connect(ctx.destination);
  source.start();
};

/** Set the grass rustle from 0 (silent) to 1 (a brisk sweep). Call per frame. */
export const setRustle = (level: number) => {
  const next = Math.min(1, Math.max(0, level));
  if (Math.abs(next - rustleLevel) < 0.01) return;
  rustleLevel = next;

  const ctx = getContext();
  if (!ctx) return;
  if (next > 0 && ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  if (ctx.state !== "running") return;
  if (!rustleGain) {
    if (next === 0) return;
    startRustle(ctx);
  }
  // Eased, so the sound swells and fades with the stroke rather than stepping.
  rustleGain!.gain.setTargetAtTime(next * RUSTLE_MAX, ctx.currentTime, 0.09);
};
