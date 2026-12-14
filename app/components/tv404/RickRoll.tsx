"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { TUBE_EXPONENT } from "./screenMaterial";

const VIDEO_ID = "dQw4w9WgXcQ";
const EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/** Size of the HTML laid onto the TV glass, in CSS px (the glass's aspect). */
export const SCREEN_PX_W = 640;
export const SCREEN_PX_H = 465;

/**
 * The tube's bowed outline (same superellipse as the 3D glass) as a CSS
 * clip-path, so the video takes the curved shape too.
 */
function tubePath(w: number, h: number, n: number) {
  const points: string[] = [];
  const steps = 96;
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const x = w / 2 + (w / 2) * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = h / 2 + (h / 2) * Math.sign(s) * Math.abs(s) ** (2 / n);
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `path('M ${points.join(" L ")} Z')`;
}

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
  // YouTube flashes its own play/pause bezel for ~1s whenever playback
  // starts. It lives inside the cross-origin iframe, so it can't be styled
  // away: keep the picture hidden (static shows through) until it's gone.
  const [revealed, setRevealed] = useState(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const hideBezel = useCallback(() => {
    setRevealed(false);
    window.clearTimeout(revealTimer.current);
    revealTimer.current = window.setTimeout(() => setRevealed(true), 1300);
  }, []);
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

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
          const wasPlaying = info.current.playerState === 1;
          Object.assign(info.current, data.info);
          if (!wasPlaying && info.current.playerState === 1) hideBezel();
        }
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [hideBezel]);

  useEffect(() => {
    if (!playing || !loaded) return;

    command("seekTo", [0, true]);
    command("playVideo");
    command("unMute");
    command("setVolume", [100]);
    // No captions, whatever the viewer's YouTube settings say.
    command("unloadModule", ["captions"]);
    command("unloadModule", ["cc"]);

    // If sound was refused the player either stalls or reports muted: fall
    // back to muted playback and offer a tap.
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
      hideBezel();
      command("unMute");
      command("setVolume", [100]);
      command("playVideo");
      onNeedsTap(false);
    };
    window.addEventListener("rickroll:unmute", unmute);
    return () => window.removeEventListener("rickroll:unmute", unmute);
  }, [command, onNeedsTap, hideBezel]);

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
        clipPath: tubePath(SCREEN_PX_W, SCREEN_PX_H, TUBE_EXPONENT),
        opacity: playing && revealed ? 1 : 0,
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
