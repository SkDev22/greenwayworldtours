"use client";

import { useEffect, useRef } from "react";
import { onScroll, reducedMotion } from "@/lib/motion/core";

/**
 * The dashed flight line that draws itself down the home page as you scroll,
 * with a plane riding the tip. It weaves between sections marked [data-fp].
 * Mount it as a direct child of the container it should span.
 */
export function FlightPath() {
  const svgRef = useRef<SVGSVGElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const plane = planeRef.current;
    const container = svg?.parentElement;
    if (!svg || !plane || !container) return;
    const base = svg.querySelector<SVGPathElement>("[data-base]")!;
    const prog = svg.querySelector<SVGPathElement>("[data-prog]")!;
    const mpath = svg.querySelector<SVGPathElement>("[data-mask]")!;
    const mask = svg.querySelector<SVGMaskElement>("mask")!;
    const RM = reducedMotion();
    let total = 0;
    let lut: [number, number][] = [];
    let cTop = 0;

    const update = () => {
      if (!total) return;
      if (RM) {
        mpath.setAttribute("stroke-dashoffset", "0");
        plane.style.display = "none";
        return;
      }
      const ty = window.scrollY - cTop + window.innerHeight * 0.62;
      let L = 0;
      for (let i = 0; i < lut.length; i++) {
        if (lut[i][1] > ty) break;
        L = lut[i][0];
      }
      mpath.setAttribute("stroke-dashoffset", String(total - L));
      const p = prog.getPointAtLength(L);
      const q = prog.getPointAtLength(Math.min(total, L + 3));
      const a = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 90;
      plane.style.opacity = L < 2 ? "0" : "1";
      plane.style.transform = `translate(${p.x}px,${p.y}px) rotate(${a.toFixed(1)}deg)`;
    };

    const build = () => {
      const W = container.clientWidth;
      const H = container.scrollHeight;
      cTop = container.getBoundingClientRect().top + window.scrollY;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.style.height = `${H}px`;
      for (const [k, v] of Object.entries({ x: 0, y: 0, width: W, height: H })) mask.setAttribute(k, String(v));
      const secs = Array.from(container.querySelectorAll<HTMLElement>("[data-fp]"));
      if (secs.length < 2) return;
      // Phones: hug the screen edge with a smaller plane so it never sits on text
      // (page padding is 20px; a 24px plane centred at 6px stays inside it).
      const small = W < 760;
      const m = small ? 6 : Math.max(26, W * 0.028);
      const size = small ? 24 : 38;
      Object.assign(plane.style, { width: `${size}px`, height: `${size}px`, margin: `-${size / 2}px 0 0 -${size / 2}px`, fontSize: small ? "15px" : "22px" });
      const y = (s: HTMLElement) => s.getBoundingClientRect().top + window.scrollY - cTop;
      const h0 = secs[0];
      let cx = W * 0.5;
      let cy = y(h0) + h0.offsetHeight - 40;
      let d = `M ${cx} ${cy}`;
      secs.slice(1).forEach((s, i) => {
        const top = y(s);
        const bot = top + s.offsetHeight;
        const x = i % 2 ? W - m : m;
        const end = Math.max(top + 160, bot - 200);
        d += ` C ${cx} ${cy + 170}, ${x} ${top - 60}, ${x} ${top + 140} L ${x} ${end}`;
        cx = x;
        cy = end;
      });
      [base, prog, mpath].forEach((p) => p.setAttribute("d", d));
      total = prog.getTotalLength();
      mpath.setAttribute("stroke-dasharray", `${total} ${total}`);
      lut = [];
      for (let i = 0; i <= 600; i++) {
        const L = (i / 600) * total;
        lut.push([L, prog.getPointAtLength(L).y]);
      }
      update();
    };

    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(build, 120);
    });
    ro.observe(container);
    const off = onScroll(update);
    const first = setTimeout(build, 300);
    return () => {
      ro.disconnect();
      off();
      clearTimeout(t);
      clearTimeout(first);
    };
  }, []);

  return (
    <>
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-[6] w-full overflow-visible max-[759px]:opacity-60"
      >
        <defs>
          <mask id="gw-fp-mask" maskUnits="userSpaceOnUse">
            <path data-mask fill="none" stroke="#fff" strokeWidth={10} />
          </mask>
        </defs>
        <path data-base fill="none" stroke="#86A94B" strokeWidth={1.5} strokeDasharray="2 9" opacity={0.35} strokeLinecap="round" />
        <path data-prog fill="none" stroke="#86A94B" strokeWidth={2} strokeDasharray="7 8" strokeLinecap="round" mask="url(#gw-fp-mask)" />
      </svg>
      <div
        ref={planeRef}
        aria-hidden="true"
        className="icon pointer-events-none absolute left-0 top-0 z-[7] -ml-[19px] -mt-[19px] grid h-[38px] w-[38px] place-items-center rounded-full bg-lime text-[22px] text-forest opacity-0 shadow-[0_0_0_6px_rgba(183,223,98,.18),0_8px_24px_rgba(11,26,21,.3)]"
      >
        flight
      </div>
    </>
  );
}
