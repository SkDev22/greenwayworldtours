"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clamp, onScroll, reducedMotion } from "@/lib/motion/core";
import { Icon } from "@/components/ui/Icon";

/**
 * Vertical flight path for a timeline: the dashed track fills and a small
 * plane flies down it as the list scrolls through the middle of the screen.
 * Reduced motion: the track is shown fully drawn.
 */
export function TimelineTrack({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) {
      el.style.setProperty("--p", "1");
      return;
    }
    return onScroll(() => {
      const r = el.getBoundingClientRect();
      const p = clamp((window.innerHeight * 0.6 - r.top) / r.height);
      el.style.setProperty("--p", p.toFixed(4));
    });
  }, []);

  return (
    <div ref={ref} className={`relative pl-9 [--p:0] min-[768px]:pl-12 ${className}`}>
      <span aria-hidden="true" className="absolute bottom-2 left-[11px] top-2 border-l-2 border-dashed border-forest/20 min-[768px]:left-[15px]" />
      <span
        aria-hidden="true"
        className="absolute left-[11px] top-2 w-0.5 origin-top bg-teal min-[768px]:left-[15px]"
        style={{ height: "calc((100% - 16px) * var(--p))" }}
      />
      <span
        aria-hidden="true"
        className="absolute left-[12px] top-2 z-[1] grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full bg-lime text-forest shadow-[0_0_0_5px_rgba(183,223,98,.25)] min-[768px]:left-[16px]"
        style={{ top: "calc(8px + (100% - 16px) * var(--p) - 16px)" }}
      >
        <Icon name="flight" className="rotate-180 text-lg" />
      </span>
      {children}
    </div>
  );
}
