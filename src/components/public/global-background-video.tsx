"use client";

import * as React from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";

/**
 * Single fixed global background video layer mounted once in PublicLayout.
 * Uses background1.mp4 with lightweight poster fallback, pauses automatically when
 * the tab is hidden or when prefers-reduced-motion / Save-Data is active.
 */
export function GlobalBackgroundVideo() {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();
  const [preferStaticPoster, setPreferStaticPoster] = React.useState(false);
  const [mountVideo, setMountVideo] = React.useState(false);

  React.useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) {
      setPreferStaticPoster(true);
    }
    setMountVideo(true);
  }, []);

  const shouldRenderStatic = Boolean(reduceMotion) || preferStaticPoster;

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || shouldRenderStatic || !mountVideo) return;

    const tryPlay = () => {
      if (document.visibilityState === "hidden") {
        video.pause();
        return;
      }
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Browser prevented autoplay/resume; static poster remains visible
        });
      }
    };

    tryPlay();
    document.addEventListener("visibilitychange", tryPlay);
    return () => {
      document.removeEventListener("visibilitychange", tryPlay);
    };
  }, [shouldRenderStatic, mountVideo]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B0E14] select-none"
    >
      {/* Always paint lightweight poster underneath so UI renders immediately */}
      <Image
        src="/videos/background1-poster.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {!shouldRenderStatic && mountVideo && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/videos/background1-poster.jpg"
          controls={false}
          disablePictureInPicture
          className="relative h-full w-full object-cover object-center will-change-transform"
        >
          <source src="/videos/background1.mp4" type="video/mp4" />
        </video>
      )}

      {/* Controlled contrast scrim so moving shapes stay clearly visible without cluttering copy */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, rgba(11,14,20,0.16) 0%, rgba(11,14,20,0.42) 100%)",
        }}
      />
    </div>
  );
}
