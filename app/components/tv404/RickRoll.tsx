"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  currentTime?: number;
}

/**
 * The payoff. Mounted on the first touch and pre-rolled muted behind the
 * static, then cut to (with sound) the instant the signal locks. Driven through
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
  const [ended, setEnded] = useState(false);
  const grain = useMemo(grainTexture, []);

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
          const before = info.current.playerState;
          Object.assign(info.current, data.info);
          const now = info.current.playerState;
          if (now !== before) {
            // Captions can come back whenever the player (re)starts.
            if (now === 1) killCaptionsRef.current();
            if (now === 0 && playingRef.current) setEnded(true);
          }
        }
      } catch {
        // Not a player message.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // No captions, whatever the viewer's YouTube settings say. The player
  // can load them late, so this is repeated at every start and for a few
  // seconds after the lock.
  const killCaptions = useCallback(() => {
    command("unloadModule", ["captions"]);
    command("unloadModule", ["cc"]);
    command("setOption", ["captions", "track", {}]);
    command("setOption", ["cc", "track", {}]);
  }, [command]);
  const killCaptionsRef = useRef(killCaptions);
  killCaptionsRef.current = killCaptions;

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
    killCaptions();
  }, [loaded, command, killCaptions]);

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
    killCaptions();
    const sweep = window.setInterval(killCaptions, 1000);
    const stopSweep = window.setTimeout(() => window.clearInterval(sweep), 12000);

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

    return () => {
      window.clearTimeout(check);
      window.clearInterval(sweep);
      window.clearTimeout(stopSweep);
    };
  }, [playing, loaded, command, onNeedsTap, killCaptions]);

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

  // Random ghosting: every few seconds a faint echo of the picture slides
  // in beside it for a moment, like a bad aerial picking up a reflection.
  const ghostOffset = useRef<SVGFEOffsetElement>(null);
  const ghostAlpha = useRef<SVGFEFuncAElement>(null);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let next = 0;
    let off = 0;

    const set = (dx: number, alpha: number) => {
      ghostOffset.current?.setAttribute("dx", dx.toFixed(1));
      ghostAlpha.current?.setAttribute("slope", alpha.toFixed(2));
    };
    const ghost = () => {
      const side = Math.random() < 0.7 ? 1 : -1;
      set(side * (12 + Math.random() * 22), 0.28 + Math.random() * 0.22);
      off = window.setTimeout(() => set(0, 0), 350 + Math.random() * 1100);
      next = window.setTimeout(ghost, 2200 + Math.random() * 4800);
    };

    next = window.setTimeout(ghost, 2500);
    return () => {
      window.clearTimeout(next);
      window.clearTimeout(off);
      set(0, 0);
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
      {/* VHS colour fringing and horizontal smear (SVG filter below). */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter
          id="tv404-vhs"
          x="-8%"
          y="-2%"
          width="116%"
          height="104%"
          colorInterpolationFilters="sRGB"
        >
          {/* Edge distortion: noise that only varies down the picture, used
              to shove each line sideways, reshuffled several times a second
              like a worn tape. */}
          <feTurbulence type="fractalNoise" baseFrequency="0 0.08" numOctaves="1" seed="1" result="noise">
            <animate
              attributeName="seed"
              values="1;7;3;9;4;12;6;2"
              dur="0.8s"
              repeatCount="indefinite"
              calcMode="discrete"
            />
          </feTurbulence>
          <feColorMatrix
            in="noise"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1"
            result="wave"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wave"
            scale="16"
            xChannelSelector="R"
            yChannelSelector="G"
            result="warped"
          />
          {/* Horizontal smear, then chroma split: red one way, cyan the other. */}
          <feGaussianBlur in="warped" stdDeviation="2 0" result="smear" />
          <feColorMatrix
            in="smear"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="red"
          />
          <feOffset in="red" dx="6" dy="0" result="redShift" />
          <feColorMatrix
            in="smear"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="cyan"
          />
          <feOffset in="cyan" dx="-5" dy="0" result="cyanShift" />
          <feBlend in="redShift" in2="cyanShift" mode="screen" result="split" />
          {/* Ghost: a faint second copy off to the side, switched on at
              random (see the ghosting effect). Invisible at alpha 0. */}
          <feOffset ref={ghostOffset} in="smear" dx="0" dy="0" result="ghostShift" />
          <feComponentTransfer in="ghostShift" result="ghost">
            <feFuncA ref={ghostAlpha} type="linear" slope="0" />
          </feComponentTransfer>
          <feBlend in="ghost" in2="split" mode="screen" />
        </filter>
      </svg>
      <div ref={picture} className="absolute inset-0">
      <div className="absolute inset-0" style={{ filter: "url(#tv404-vhs)" }}>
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
          // Washed-out tape: soft, faintly warm, lifted blacks.
          filter: "grayscale(0.88) sepia(0.12) contrast(1.12) brightness(1.04)",
        }}
      />
      </div>
      </div>
      {ended ? <StandBy /> : null}
      {/* Tape noise: faint grain all over. */}
      <div
        className="tv404-grain pointer-events-none absolute -inset-[50%]"
        style={{
          backgroundImage: grain ? `url(${grain})` : undefined,
          backgroundSize: "160px 160px",
          mixBlendMode: "overlay",
          opacity: 0.28,
        }}
      />
      {/* Tracking error: a band of noise rolling down the picture. */}
      <div className="tv404-tracking pointer-events-none absolute inset-x-0 top-0 h-[7%] overflow-hidden">
        <div
          className="tv404-grain absolute -inset-[200%]"
          style={{
            backgroundImage: grain ? `url(${grain})` : undefined,
            backgroundSize: "90px 24px",
            mixBlendMode: "screen",
            opacity: 0.55,
          }}
        />
      </div>
      {/* Head-switching noise along the bottom edge. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[3%] h-[5%] overflow-hidden">
        <div
          className="tv404-grain absolute -inset-[200%]"
          style={{
            backgroundImage: grain ? `url(${grain})` : undefined,
            backgroundSize: "70px 14px",
            mixBlendMode: "screen",
            opacity: 0.5,
          }}
        />
      </div>
      {ended ? null : <VcrOsd info={info} />}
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

/** A 160px tile of film grain, made once. */
function grainTexture() {
  if (typeof document === "undefined") return null;
  const size = 160;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    // Mid-grey centred noise: overlay leaves mid-grey untouched.
    const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 120;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * What the station puts up when the tape runs out: greyscale bars and a
 * stand-by card.
 */
function StandBy() {
  const bars = ["#ebebeb", "#cfcfcf", "#b3b3b3", "#939393", "#747474", "#555555", "#363636"];
  return (
    <div className="absolute inset-0 flex flex-col bg-black">
      <div className="flex h-[62%]">
        {bars.map((c) => (
          <div key={c} className="flex-1" style={{ background: c }} />
        ))}
      </div>
      <div className="flex h-[8%]">
        {[...bars].reverse().map((c, i) => (
          <div key={c} className="flex-1" style={{ background: i % 2 ? "#111" : c }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-[#0c0c0c] text-center font-montreal text-[#e8e8e8]">
        <p className="text-[34px] font-medium uppercase tracking-[0.14em]">
          Technical difficulties
        </p>
        <p className="text-[22px] tracking-[0.06em] text-[#bdbdbd]">
          Please stand by
        </p>
      </div>
    </div>
  );
}

/**
 * The VCR's on-screen display: "PLAY ▶" for a few seconds when the tape
 * starts, and the tape counter in the corner.
 */
function VcrOsd({ info }: { info: React.RefObject<PlayerInfo> }) {
  const [seconds, setSeconds] = useState(0);
  const [showPlay, setShowPlay] = useState(true);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setSeconds(Math.floor(info.current?.currentTime ?? 0));
    }, 500);
    const hide = window.setTimeout(() => setShowPlay(false), 4000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(hide);
    };
  }, [info]);

  const counter = `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const osd = "pointer-events-none absolute font-mono text-[26px] uppercase tracking-[0.08em] text-white";
  const glow = { textShadow: "2px 0 0 rgba(255,60,60,0.55), -2px 0 0 rgba(60,220,255,0.55), 0 0 6px rgba(255,255,255,0.6)" };

  return (
    <>
      {showPlay ? (
        <div className={`${osd} left-[9%] top-[10%] tv404-blink`} style={glow}>
          Play ▶
        </div>
      ) : null}
      <div className={`${osd} bottom-[12%] right-[9%]`} style={glow}>
        SP {counter}
      </div>
    </>
  );
}
