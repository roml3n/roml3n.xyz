"use client";

import { useEffect, useRef } from "react";

import type { TvStore } from "./store";

/**
 * Mchele you can hear: looping white noise through a band-pass, louder the
 * weaker the signal. Generated in the browser, so there's no audio file. Only
 * starts after the visitor has interacted with the page.
 */
export function useStaticHiss(store: TvStore, enabled: boolean) {
  const audio = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (audio.current) {
        const { ctx, gain } = audio.current;
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      }
      return;
    }

    if (!audio.current) {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return;

      const ctx = new Ctx();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 3200;
      filter.Q.value = 0.6;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      audio.current = { ctx, gain };
    }

    const { ctx, gain } = audio.current;
    void ctx.resume();

    let frame = 0;
    const tick = () => {
      const weak = 1 - Math.min(1, store.signal);
      gain.gain.setTargetAtTime(0.06 * Math.pow(weak, 1.5), ctx.currentTime, 0.05);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [enabled, store]);

  useEffect(
    () => () => {
      void audio.current?.ctx.close();
      audio.current = null;
    },
    [],
  );
}
