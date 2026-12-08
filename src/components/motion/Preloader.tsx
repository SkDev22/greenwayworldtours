"use client";

import { useEffect, useRef } from "react";
import { EASE, clamp } from "@/lib/motion/core";

/**
 * First-visit intro (≤1.5s): a plane takes off along a curve and the
 * Greenway wordmark appears, then the page is revealed.
 *
 * It's server-rendered but hidden; an early inline script adds `gw-intro`
 * to <html> only on a first visit without reduced motion, which shows it
 * immediately (no flash of the page underneath).
 */
export function Preloader() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const ov = ref.current;
    if (!ov || !html.classList.contains("gw-intro")) return;
    try {
      localStorage.setItem("gwt_intro_seen", "1");
    } catch {}
    const done = () => {
      html.classList.remove("gw-intro");
      window.dispatchEvent(new Event("gw:intro-done"));
    };
    const path = ov.querySelector<SVGPathElement>("[data-mask-path]")!;
    const plane = ov.querySelector<SVGTextElement>("[data-plane]")!;
    const mark = ov.querySelector<HTMLElement>("[data-mark]")!;
    const L = path.getTotalLength();
    path.style.strokeDasharray = `${L} ${L}`;
    const t0 = performance.now();
    const D = 900;
    let raf = 0;
    const frame = (now: number) => {
      const k = clamp((now - t0) / D);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const p = path.getPointAtLength(e * L);
      const q = path.getPointAtLength(Math.min(L, e * L + 2));
      path.style.strokeDashoffset = String(-e * L);
      plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 90})`);
      if (k < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    mark.animate(
      [
        { opacity: 0, translate: "0 14px", letterSpacing: ".3em" },
        { opacity: 1, translate: "0 0", letterSpacing: ".1em" },
      ],
      { duration: 600, delay: 450, easing: EASE, fill: "forwards" },
    );
    const t = setTimeout(() => {
      const a = ov.animate([{ clipPath: "ellipse(150% 150% at 50% 50%)" }, { clipPath: "ellipse(0% 0% at 50% 42%)" }], {
        duration: 520,
        easing: "cubic-bezier(.7,0,.25,1)",
        fill: "forwards",
      });
      // Fire the page reveal as the curtain opens.
      setTimeout(done, 80);
      a.onfinish = () => {
        ov.style.display = "none";
      };
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      html.classList.remove("gw-intro");
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="fixed inset-0 z-[10003] hidden place-items-center bg-[radial-gradient(120%_90%_at_50%_100%,#1d4236,#0B1A15_70%)] [html.gw-intro_&]:grid"
    >
      <div className="relative w-[min(560px,86vw)]">
        <svg viewBox="0 0 560 260" className="w-full overflow-visible">
          <path d="M10 240 C 150 236, 230 150, 300 120 S 470 40, 550 20" fill="none" stroke="#B7DF62" strokeWidth={1.6} strokeDasharray="5 7" opacity={0.9} />
          <path data-mask-path d="M10 240 C 150 236, 230 150, 300 120 S 470 40, 550 20" fill="none" stroke="#0B1A15" strokeWidth={6} />
          <text data-plane fontSize={30} fill="#F7F7F2" textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-icons)" }}>
            flight
          </text>
        </svg>
        <div data-mark className="absolute inset-x-0 top-[56%] text-center text-ivory opacity-0">
          <div className="font-sans text-[clamp(34px,7vw,58px)] font-extrabold leading-none tracking-[.1em]">GREENWAY</div>
          <div className="mt-2.5 pl-[.62em] font-sans text-xs font-medium leading-none tracking-[.62em] text-lime">WORLD TOURS</div>
        </div>
      </div>
    </div>
  );
}
