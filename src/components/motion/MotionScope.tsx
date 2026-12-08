"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { initEffects, scrollWords } from "@/lib/motion/effects";
import { EASE, reducedMotion } from "@/lib/motion/core";

/**
 * Wraps a page and turns on the attribute-driven effects inside it
 * (data-reveal, data-stamp, data-magnetic, data-speed, data-bob,
 * data-wordin, data-words). Cleans everything up on navigation.
 */
export function MotionScope({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    (window as unknown as { __gwReady?: boolean }).__gwReady = true;
    const cleanups = [initEffects(root)];
    root.querySelectorAll<HTMLElement>("[data-words]").forEach((el) => cleanups.push(scrollWords(el)));

    // Word-by-word headline rise. Waits for the intro preloader if it's running.
    const wordIn = () => {
      root.querySelectorAll<HTMLElement>("[data-wordin]:not([data-shown])").forEach((el) => {
        el.setAttribute("data-shown", "");
        if (reducedMotion()) return;
        el.querySelectorAll<HTMLElement>(".gw-word").forEach((w, i) => {
          w.animate([{ translate: "0 105%", rotate: "4deg" }, { translate: "0 0", rotate: "0deg" }], {
            duration: 950,
            delay: 80 + i * 75,
            easing: EASE,
            fill: "backwards",
          });
        });
      });
    };
    if (document.documentElement.classList.contains("gw-intro")) {
      window.addEventListener("gw:intro-done", wordIn, { once: true });
      cleanups.push(() => window.removeEventListener("gw:intro-done", wordIn));
    } else wordIn();

    return () => cleanups.forEach((c) => c());
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
