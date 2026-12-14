"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const VIDEO_ID = "dQw4w9WgXcQ";
const EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/** Size of the HTML laid onto the TV glass, in CSS px (4:3 like the tube). */
export const SCREEN_PX_W = 640;
export const SCREEN_PX_H = 480;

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

  useEffect(() => {
    if (!playing || !loaded) return;

    command("seekTo", [0, true]);
    command("playVideo");
    command("unMute");
    command("setVolume", [100]);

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
      command("unMute");
      command("setVolume", [100]);
      command("playVideo");
      onNeedsTap(false);
    };
    window.addEventListener("rickroll:unmute", unmute);
    return () => window.removeEventListener("rickroll:unmute", unmute);
  }, [command, onNeedsTap]);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const src =
    `${EMBED_ORIGIN}/embed/${VIDEO_ID}?enablejsapi=1&controls=0&disablekb=1` +
    `&fs=0&iv_load_policy=3&playsinline=1&rel=0&mute=1` +
    `&origin=${encodeURIComponent(origin)}`;

  return (
    <div
      aria-hidden={!playing}
      className="relative overflow-hidden bg-black"
      style={{
        width: SCREEN_PX_W,
        height: SCREEN_PX_H,
        // Matches the tube's rounded glass.
        borderRadius: "9% / 11%",
        opacity: playing ? 1 : 0,
        transition: "opacity 320ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
    >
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
          width: SCREEN_PX_H * (16 / 9) * 1.14,
          height: SCREEN_PX_H * 1.14,
          transform: "translate(-50%, -50%)",
          filter: "grayscale(1) contrast(1.18) brightness(0.96)",
        }}
      />
      {/* Scanlines and tube falloff over the picture. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            // Glass sheen, scanlines and corner vignetting, matching the
            // tube's convex look.
            "radial-gradient(ellipse 60% 40% at 30% 18%, rgba(200,220,255,0.14), transparent 70%), repeating-linear-gradient(to bottom, rgba(0,0,0,0.16) 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.65) 100%)",
        }}
      />
    </div>
  );
}
