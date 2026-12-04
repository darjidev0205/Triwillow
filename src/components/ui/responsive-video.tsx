"use client";

import * as React from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ResponsiveVideoProps {
  /** Optional WebM stream source when studio video asset is ready */
  webmSrc?: string;
  /** Optional MP4 stream source when studio video asset is ready */
  mp4Src?: string;
  /** Optional poster image shown before playback or when reduced motion is enabled */
  poster?: string;
  /** CSS object-position value for responsive framing (desktop/mobile) */
  objectPosition?: string;
  /** Controls whether video playback should stay active (useful for carousels/accordions) */
  isActive?: boolean;
  /** Accessible label describing the visual demonstration */
  ariaLabel: string;
  /** Optional fallback visual rendered when no video file is provided or as subtle backing */
  fallbackVisual?: React.ReactNode;
  className?: string;
  clipPath?: string;
  slotTag?: string;
}

/**
 * Viewport-aware media stage supporting WebM/MP4 auto play/pause,
 * browser-tab visibility pause, Save-Data & reduced-motion support, and poster fallbacks.
 */
export function ResponsiveVideo({
  webmSrc,
  mp4Src,
  poster,
  objectPosition = "center center",
  isActive = true,
  ariaLabel,
  fallbackVisual,
  className,
  clipPath,
  slotTag,
}: ResponsiveVideoProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();
  const [inView, setInView] = React.useState(false);
  const [hasLoadedSource, setHasLoadedSource] = React.useState(false);
  const [saveData, setSaveData] = React.useState(false);

  const hasVideoAsset = Boolean(webmSrc || mp4Src);

  React.useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) setSaveData(true);
  }, []);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      setHasLoadedSource(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasLoadedSource(true);
        }
      },
      { rootMargin: "140px 0px", threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const syncPlayback = React.useCallback(() => {
    const video = videoRef.current;
    if (!video || !hasVideoAsset) return;

    const tabHidden = typeof document !== "undefined" && document.visibilityState === "hidden";
    if (reduceMotion || saveData || !isActive || !inView || tabHidden) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore browser autoplay policy rejection; poster/fallback stays visible
      });
    }
  }, [hasVideoAsset, inView, isActive, reduceMotion, saveData]);

  React.useEffect(() => {
    syncPlayback();
  }, [syncPlayback]);

  React.useEffect(() => {
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [syncPlayback]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      data-media-slot={slotTag || "visual-stage"}
      style={clipPath ? { clipPath } : undefined}
      className={cn("relative h-full w-full overflow-hidden bg-[#11151D]", className)}
    >
      {hasVideoAsset && !reduceMotion && !saveData ? (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          style={{ objectPosition }}
          poster={poster}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload={hasLoadedSource ? "metadata" : "none"}
          aria-label={ariaLabel}
        >
          {hasLoadedSource && webmSrc && <source src={webmSrc} type="video/webm" />}
          {hasLoadedSource && mp4Src && <source src={mp4Src} type="video/mp4" />}
        </video>
      ) : poster ? (
        <Image
          src={poster}
          alt={ariaLabel}
          fill
          sizes="(max-width: 1024px) 100vw, 60vw"
          className="object-cover"
          style={{ objectPosition }}
        />
      ) : (
        <div className="h-full w-full">{fallbackVisual}</div>
      )}
    </div>
  );
}
