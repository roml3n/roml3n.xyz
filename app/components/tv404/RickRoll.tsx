"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { tubeClipPath } from "./tubeShape";

const VIDEO_ID = "dQw4w9WgXcQ";
const EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/** Size of the HTML laid onto the TV glass, in CSS px (the glass's aspect). */
export const SCREEN_PX_W = 640;
export const SCREEN_PX_H = 465;

type Glitch = "jitter" | "slip" | "tear" | "flicker";
const GLITCHES: Glitch[] = ["jitter", "jitter", "tear", "flicker", "slip"];

interface PlayerInfo {
  playerState?: number;
  muted?: boolean;
}

/**
 * The payoff. Mounted (hidden, paused) once the signal is getting close so the
 * player is warm, then started the instant the signal locks. Driven through
 * the YouTube embed's postMessage API, so no extra script is loaded.
 *
 * Browsers allow muted autoplay everywhere. Sound needs prior interaction with
 * the page, which dragging the antenna provides; where a browser still holds
 * the sound back (iOS Safari can), the video plays muted and a TV-style
 * "tap for sound" bar appears.
 */
export function RickRoll({
  playing,
  onNeedsTap,
}: {
  playing: boolean;
  onNeedsTap: (needsTap: boolean) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const info = useRef<PlayerInfo>({});
  const [loaded, setLoaded] = useState(false);

  const command = useCallback((func: string, args: unknown[] = []) => {
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      EMBED_ORIGIN,
    );
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== EMBED_ORIGIN || typeof event.data !== "string") {
        return;
      }
      try {
        const data = JSON.parse(event.data);
        if (data.event === "infoDelivery" && data.info) {
          Object.assign(info.current, data.info);
        }
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Pre-roll: the player is mounted as soon as the antenna is touched and
  // starts playing, muted and hidden behind the static. By the time the
  // signal locks, YouTube's play bezel is long gone and the picture is
  // already moving, so it cuts straight in.
  const playingRef = useRef(playing);
  playingRef.current = playing;
  useEffect(() => {
    if (!loaded || playingRef.current) return;
    command("mute");
    command("playVideo");
    command("unloadModule", ["captions"]);
    command("unloadModule", ["cc"]);
  }, [loaded, command]);

  // Phones only allow sound that a touch turned on. Every touch on the
  // antenna (relayed as "rickroll:prime") flips sound on and straight back
  // off inside that gesture, which unlocks sound for this player, so the
  // lock can unmute it with no extra tap.
  useEffect(() => {
    const prime = () => {
      if (playingRef.current) return;
      command("unMute");
      command("mute");
    };
    window.addEventListener("rickroll:prime", prime);
    return () => window.removeEventListener("rickroll:prime", prime);
  }, [command]);

  useEffect(() => {
    if (!playing || !loaded) return;

    command("seekTo", [0, true]);
    command("playVideo");
    command("unMute");
    command("setVolume", [100]);
    // No captions, whatever the viewer's YouTube settings say.
    command("unloadModule", ["captions"]);
    command("unloadModule", ["cc"]);

    // If sound was still refused the player either stalls or reports
    // muted: fall back to muted playback and offer a tap.
    const check = window.setTimeout(() => {
      const { playerState, muted } = info.current;
      if (playerState !== 1) {
        command("mute");
        command("playVideo");
        onNeedsTap(true);
      } else if (muted) {
        onNeedsTap(true);
      }
    }, 1400);

    return () => window.clearTimeout(check);
  }, [playing, loaded, command, onNeedsTap]);

  useEffect(() => {
    const unmute = () => {
      command("unMute");
      command("setVolume", [100]);
      command("playVideo");
      onNeedsTap(false);
    };
    window.addEventListener("rickroll:unmute", unmute);
    return () => window.removeEventListener("rickroll:unmute", unmute);
  }, [command, onNeedsTap]);

  // CRT-era glitches: every few seconds the picture jitters sideways, slips
  // up a few lines, tears (a skew with a bright line) or flickers bright.
  // Brief and small; reduced motion keeps only the flicker.
  const picture = useRef<HTMLDivElement>(null);
  const tearLine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let next = 0;
    let reset = 0;

    const clear = () => {
      if (picture.current) {
        picture.current.style.transform = "";
        picture.current.style.filter = "";
      }
      if (tearLine.current) tearLine.current.style.opacity = "0";
    };

    const glitch = () => {
      const el = picture.current;
      const kind: Glitch = reduced
        ? "flicker"
        : GLITCHES[Math.floor(Math.random() * GLITCHES.length)];

      if (el) {
        if (kind === "jitter") {
          el.style.transform = `translateX(${(Math.random() - 0.5) * 12}px)`;
        } else if (kind === "slip") {
          el.style.transform = `translateY(${-(4 + Math.random() * 10)}px)`;
        } else if (kind === "tear") {
          el.style.transform = `skewX(${(Math.random() - 0.5) * 5}deg) translateX(${(Math.random() - 0.5) * 8}px)`;
          if (tearLine.current) {
            tearLine.current.style.top = `${10 + Math.random() * 80}%`;
            tearLine.current.style.opacity = "1";
          }
        } else {
          el.style.filter = `brightness(${1.25 + Math.random() * 0.25})`;
        }
      }

      reset = window.setTimeout(clear, 50 + Math.random() * 110);
      next = window.setTimeout(glitch, 1200 + Math.random() * 3800);
    };

    next = window.setTimeout(glitch, 1500);
    return () => {
      window.clearTimeout(next);
      window.clearTimeout(reset);
      clear();
    };
  }, [playing]);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const src =
    `${EMBED_ORIGIN}/embed/${VIDEO_ID}?enablejsapi=1&controls=0&disablekb=1` +
    `&fs=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&rel=0&mute=1` +
    `&origin=${encodeURIComponent(origin)}`;

  return (
    <div
      aria-hidden={!playing}
      className="relative overflow-hidden bg-black"
      style={{
        width: SCREEN_PX_W,
        height: SCREEN_PX_H,
        // Matches the tube's bowed glass.
        clipPath: tubeClipPath(SCREEN_PX_W, SCREEN_PX_H),
        opacity: playing ? 1 : 0,
        transition: "opacity 320ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
    >
      <div ref={picture} className="absolute inset-0">
      <iframe
        ref={frame}
        src={src}
        title="Never gonna give you up"
        allow="autoplay; encrypted-media"
        tabIndex={-1}
        onLoad={() => {
          setLoaded(true);
          frame.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "listening", id: "rickroll", channel: "widget" }),
            EMBED_ORIGIN,
          );
        }}
        className="pointer-events-none absolute left-1/2 top-1/2 border-0"
        style={{
          // 16:9 video cropped to the 4:3 tube; a little extra crops YouTube's
          // title overlay off the top.
          // Slightly enlarged: the magnifying-glass tube.
          width: SCREEN_PX_H * (16 / 9) * 1.2,
          height: SCREEN_PX_H * 1.2,
          transform: "translate(-50%, -50%)",
          filter: "grayscale(1) contrast(1.18) brightness(0.96)",
        }}
      />
      </div>
      {/* Tear line flashed during a glitch */}
      <div
        ref={tearLine}
        className="pointer-events-none absolute inset-x-0 h-[3px] opacity-0"
        style={{
          background: "rgba(255,255,255,0.55)",
          boxShadow: "0 0 8px rgba(255,255,255,0.6)",
        }}
      />
      {/* A soft brighter band rolling down the tube, like a CRT's refresh */}
      <div className="tv404-roll pointer-events-none absolute inset-x-0 h-[18%]" />
      {/* Scanlines and tube falloff over the picture. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            // Glass sheen, scanlines and corner vignetting, matching the
            // tube's convex look.
            // The domed glass: a hotspot up-right, sky sheen, darker edges
            // where the dome curves away.
            "radial-gradient(ellipse 9% 7% at 74% 20%, rgba(255,255,255,0.4), transparent 70%), radial-gradient(ellipse 60% 40% at 32% 18%, rgba(200,220,255,0.14), transparent 70%), repeating-linear-gradient(to bottom, rgba(0,0,0,0.28) 0 1px, transparent 1px 3px), radial-gradient(ellipse 72% 72% at center, transparent 55%, rgba(0,0,0,0.85) 100%)",
        }}
      />
    </div>
  );
}
