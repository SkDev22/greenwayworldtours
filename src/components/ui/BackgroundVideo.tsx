"use client";

import { useEffect, useRef, useState } from "react";
import manifest from "@/content/generated/video-manifest.json";
import { reducedMotion } from "@/lib/motion/core";

type Sources = { mp4: string; webm?: string };
const videos = manifest as Record<string, Sources>;

/** True when a video file exists for this slot (see public/videos/README.md). */
export const hasVideo = (slot: string) => Boolean(videos[slot]);

/**
 * Muted, looping background video that sits on top of a still image.
 *
 * - Renders nothing if there's no file for the slot — the still image shows.
 * - Never downloads until the section is near the screen (preload="none").
 * - Plays only while visible (and while `active`), pauses otherwise.
 * - Fades in once frames are playing, so there's no black flash.
 * - Skipped entirely for reduced motion or the browser's data-saver mode.
 *
 * Place it inside a `position: relative` container, above the image layer.
 */
export function BackgroundVideo({
  slot,
  active = true,
  className = "",
}: {
  slot: string;
  active?: boolean;
  className?: string;
}) {
  const src = videos[slot];
  const ref = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Decide on the client whether video is appropriate at all.
  useEffect(() => {
    if (!src) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const ok = !reducedMotion() && !conn?.saveData;
    // Deferred so it never runs during hydration.
    const t = setTimeout(() => setAllowed(ok), 0);
    return () => clearTimeout(t);
  }, [src]);

  // Start loading when within ~one screen; play only when actually visible.
  useEffect(() => {
    const el = ref.current;
    if (!el || !allowed) return;
    const nearIo = new IntersectionObserver((es) => es[0].isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    const visIo = new IntersectionObserver((es) => setVisible(es[0].isIntersecting), { threshold: 0.15 });
    nearIo.observe(el);
    visIo.observe(el);
    return () => {
      nearIo.disconnect();
      visIo.disconnect();
    };
  }, [allowed]);

  // Sources are added only once near the screen; tell the element to pick them up.
  const loaded = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !near || loaded.current) return;
    loaded.current = true;
    el.load();
  }, [near]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !near) return;
    if (visible && active) {
      el.play().catch(() => {
        /* Autoplay refused (e.g. low-power mode): the still image stays. */
      });
    } else {
      el.pause();
    }
  }, [near, visible, active]);

  if (!src || !allowed) return null;

  return (
    <video
      ref={ref}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"} ${className}`}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
    >
      {near && src.webm && <source src={src.webm} type="video/webm" />}
      {near && <source src={src.mp4} type="video/mp4" />}
    </video>
  );
}
