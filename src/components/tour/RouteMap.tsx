"use client";

import { useEffect, useRef } from "react";
import type { RouteMapGeometry } from "@/lib/geo/route-map";
import { reducedMotion } from "@/lib/motion/core";
import { pad2 } from "@/lib/site";

/**
 * Illustrated Sri Lanka map. The route draws itself and a van drives to the
 * active itinerary step; pins drop in as they're reached.
 */
export function RouteMap({ geo, step, label }: { geo: RouteMapGeometry; step: number; label: string }) {
  const routeRef = useRef<SVGPathElement>(null);
  const progRef = useRef<SVGPathElement>(null);
  const vanRef = useRef<SVGGElement>(null);
  const pinsRef = useRef<SVGGElement>(null);
  const state = useRef({ total: 0, lens: [] as number[], cur: 0, raf: 0, dir: 1, shown: new Set<number>() });

  // Measure the route once.
  useEffect(() => {
    const route = routeRef.current!;
    // A tour with no stops yet (a new draft) has no route to measure
    if (!geo.route || geo.stops.length === 0) {
      state.current.total = 0;
      return;
    }
    const total = route.getTotalLength();
    const samp: [number, number, number][] = [];
    for (let i = 0; i <= 800; i++) {
      const L = (i / 800) * total;
      const p = route.getPointAtLength(L);
      samp.push([L, p.x, p.y]);
    }
    state.current.total = total;
    state.current.lens = geo.stops.map(({ x, y }) =>
      samp.reduce<[number, number]>(
        (b, s) => {
          const d = (s[1] - x) ** 2 + (s[2] - y) ** 2;
          return d < b[1] ? [s[0], d] : b;
        },
        [0, 1e9],
      )[0],
    );
    progRef.current!.setAttribute("stroke-dasharray", `${total} ${total}`);
    progRef.current!.setAttribute("stroke-dashoffset", String(total));
  }, [geo]);

  // Fly to the active step.
  useEffect(() => {
    const s = state.current;
    if (!s.total) return;
    const RM = reducedMotion();
    const idx = geo.stops.reduce((m, st, i) => (st.step <= step ? i : m), 0);
    const target = s.lens[idx] ?? 0;
    const from = s.cur;
    const t0 = performance.now();
    const D = RM ? 0 : 900;
    const route = routeRef.current!;
    const place = (L: number) => {
      progRef.current!.setAttribute("stroke-dashoffset", String(s.total - L));
      const p = route.getPointAtLength(L);
      const q = route.getPointAtLength(Math.min(s.total, L + 2));
      // The van stays upright and simply faces the way it's driving.
      if (Math.abs(q.x - p.x) > 0.05) s.dir = q.x < p.x ? -1 : 1;
      vanRef.current!.setAttribute("transform", `translate(${p.x} ${p.y})`);
      vanRef.current!.querySelector("text")!.setAttribute("transform", `scale(${s.dir} 1)`);
    };
    cancelAnimationFrame(s.raf);
    const frame = (now: number) => {
      const k = D ? Math.min(1, (now - t0) / D) : 1;
      const e = 1 - Math.pow(1 - k, 3);
      s.cur = from + (target - from) * e;
      place(s.cur);
      if (k < 1) s.raf = requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);

    const pins = Array.from(pinsRef.current!.children) as SVGGElement[];
    pins.forEach((g, i) => {
      const on = geo.stops[i].step <= step;
      g.style.opacity = on ? "1" : "0";
      if (on && !s.shown.has(i) && !RM) {
        g.animate(
          [
            { translate: "0 -28px", opacity: 0 },
            { translate: "0 3px", opacity: 1, offset: 0.7 },
            { translate: "0 0", opacity: 1 },
          ],
          { duration: 600, delay: D * 0.6, easing: "cubic-bezier(.3,1.4,.5,1)", fill: "backwards" },
        );
      }
      if (on) s.shown.add(i);
      else s.shown.delete(i);
      const active = geo.stops[i].step === step;
      const c = g.querySelector("circle")!;
      c.setAttribute("r", active ? "8" : "5.5");
      c.setAttribute("fill", active ? "#F2A541" : "#17352D");
    });
    return () => cancelAnimationFrame(s.raf);
  }, [step, geo]);

  return (
    <svg viewBox={`0 0 ${geo.width} ${geo.height}`} role="img" aria-label={label} className="block aspect-[400/620] h-auto w-full">
      <g stroke="#1F6F78" strokeOpacity={0.14} strokeWidth={1} fill="none">
        {geo.grid.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <path d={geo.outline} fill="none" stroke="#1F6F78" strokeOpacity={0.08} strokeWidth={14} strokeLinejoin="round" />
      <path d={geo.outline} fill="none" stroke="#1F6F78" strokeOpacity={0.14} strokeWidth={8} strokeLinejoin="round" />
      <path d={geo.outline} fill="#F7F7F2" stroke="#17352D" strokeWidth={1.4} strokeLinejoin="round" />
      <path ref={routeRef} d={geo.route} fill="none" stroke="#17352D" strokeOpacity={0.3} strokeWidth={1.5} strokeDasharray="3 6" />
      <path ref={progRef} d={geo.route} fill="none" stroke="#1F6F78" strokeWidth={2.6} strokeLinecap="round" />
      <g ref={pinsRef}>
        {geo.stops.map((s) => {
          const left = s.side === "l";
          return (
            <g key={`${s.name}-${s.step}`} transform={`translate(${s.x} ${s.y})`} style={{ opacity: 0 }}>
              <circle r={5.5} fill="#17352D" stroke="#F7F7F2" strokeWidth={2} />
              {!s.hideLabel && (
                <>
                  <text
                    x={left ? -12 : 12}
                    y={4}
                    textAnchor={left ? "end" : "start"}
                    fontSize={11}
                    fontWeight={600}
                    fill="#17352D"
                    letterSpacing=".06em"
                    style={{ fontFamily: "var(--font-jetbrains)" }}
                  >
                    {s.name.toUpperCase()}
                  </text>
                  <text
                    x={left ? -12 : 12}
                    y={17}
                    textAnchor={left ? "end" : "start"}
                    fontSize={9.5}
                    fill="#1F6F78"
                    letterSpacing=".12em"
                    style={{ fontFamily: "var(--font-jetbrains)" }}
                  >
                    STOP {pad2(s.step)}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </g>
      <g ref={vanRef}>
        <circle r={15} fill="#B7DF62" stroke="#17352D" strokeWidth={1.5} />
        <text fontSize={19} fill="#17352D" textAnchor="middle" dominantBaseline="central" style={{ fontFamily: "var(--font-icons)" }}>
          airport_shuttle
        </text>
      </g>
    </svg>
  );
}
