"use client";

import { useEffect, useRef } from "react";
import { EASE, clamp, finePointer, reducedMotion } from "@/lib/motion/core";

/**
 * Compass-ring cursor (desktop, fine pointer only). Grows over interactive
 * elements and shows a label from `data-cursor` ("View", "Drag", …).
 * Disabled for touch devices and reduced motion.
 */
export function CompassCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const tickRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!finePointer() || reducedMotion()) return;
    const ring = ringRef.current!;
    const dot = dotRef.current!;
    const lab = labelRef.current!;
    const tick = tickRef.current!;
    const html = document.documentElement;
    html.classList.add("gw-cursor");
    ring.style.display = dot.style.display = "";

    let x = -99, y = -99, rx = -99, ry = -99, ang = 0, lx = 0, raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      ring.style.opacity = dot.style.opacity = "1";
    };
    const leave = () => {
      ring.style.opacity = dot.style.opacity = "0";
    };
    const over = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest<HTMLElement>("a,button,[data-cursor],select,label,input,textarea");
      const l = t?.dataset.cursor;
      const s = l ? 78 : t ? 50 : 30;
      Object.assign(ring.style, { width: `${s}px`, height: `${s}px`, margin: `-${s / 2}px 0 0 -${s / 2}px`, background: l ? "#F7F7F2" : "transparent" });
      lab.textContent = l ?? "";
      lab.style.opacity = l ? "1" : "0";
      tick.style.opacity = l ? "0" : "1";
    };
    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      ang += ((x - lx) * 2 - ang) * 0.1;
      lx = x;
      const a = clamp(ang, -40, 40);
      ring.style.transform = `translate(${rx}px,${ry}px) rotate(${a}deg)`;
      lab.style.transform = `rotate(${-a}deg)`;
      dot.style.transform = `translate(${x}px,${y}px)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    document.addEventListener("mouseover", over);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("gw-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("mouseover", over);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{ display: "none", transition: `width .35s ${EASE}, height .35s ${EASE}, margin .35s ${EASE}, background .3s` }}
        className="pointer-events-none fixed left-0 top-0 z-[10001] -ml-[15px] -mt-[15px] grid h-[30px] w-[30px] place-items-center rounded-full border-[1.5px] border-ivory opacity-0 mix-blend-difference"
      >
        <i ref={tickRef} className="absolute -top-[5px] left-1/2 -ml-[.75px] h-[7px] w-[1.5px] bg-ivory" />
        <span ref={labelRef} className="font-mono text-[10px] font-semibold uppercase leading-none tracking-[.16em] text-night opacity-0 transition-opacity" />
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{ display: "none" }}
        className="pointer-events-none fixed left-0 top-0 z-[10001] -ml-0.5 -mt-0.5 h-1 w-1 rounded-full bg-ivory opacity-0 mix-blend-difference"
      />
    </>
  );
}
