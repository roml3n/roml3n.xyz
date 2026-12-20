"use client";

import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";

const isVideoSrc = (src: string) => /\.(webm|mp4|mov)$/i.test(src);

const isInteractiveFillSrc = (src: string) => isVideoSrc(src);

/**
 * First frame of a fill video, saved next to it as `<name>-poster.webp`.
 * iOS Safari doesn't paint a paused video's first frame (desktop Chrome
 * does), so without a poster the card showed a blank background on phones.
 */
const posterForVideo = (src: string) =>
  src.replace(/\.(webm|mp4|mov)$/i, "-poster.webp");

type WorkCardCoverFillProps = {
  coverFill: string;
  isActive?: boolean;
  canInteract?: boolean;
  /** Above the fold on load: fetch the poster early, at high priority. */
  preload?: boolean;
  sizes: string;
};

const WorkCardCoverFill = ({
  coverFill,
  isActive = false,
  canInteract = true,
  preload = false,
  sizes,
}: WorkCardCoverFillProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const shouldPlay = isActive && canInteract;
  // The video only ever plays on hover, so it isn't created until the first
  // hover. Until then the poster image stands in: nothing downloads the
  // webm up front, and its first frame can't become the page's LCP.
  const [videoWanted, setVideoWanted] = useState(false);

  useEffect(() => {
    if (shouldPlay) setVideoWanted(true);
  }, [shouldPlay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideoSrc(coverFill)) return;

    if (shouldPlay) {
      void video.play().catch(() => undefined);
      return;
    }

    video.pause();
    try {
      video.currentTime = 0;
    } catch {
      /* noop */
    }
  }, [coverFill, shouldPlay, videoWanted]);

  if (!isVideoSrc(coverFill)) {
    return null;
  }

  return (
    <div
      aria-hidden={true}
      className="pointer-events-none absolute inset-0 z-0 size-full"
    >
      {/* The poster is a real, resized image so it can load early and
          small. The video joins on first hover (see videoWanted). */}
      <Image
        src={posterForVideo(coverFill)}
        alt=""
        fill
        sizes={sizes}
        preload={preload}
        fetchPriority={preload ? "high" : undefined}
        className="object-cover"
      />
      {videoWanted ? (
        <video
          ref={videoRef}
          src={coverFill}
          loop
          muted
          playsInline
          preload="metadata"
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
    </div>
  );
};

export { isInteractiveFillSrc, isVideoSrc };
export default WorkCardCoverFill;
