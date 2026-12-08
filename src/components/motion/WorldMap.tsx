"use client";

import { useEffect, useRef } from "react";
import { HOME_LONLAT, ROUTE_DESTINATIONS, loadLand } from "@/lib/geo/land";
import { reducedMotion } from "@/lib/motion/core";

/** Footer background: dotted world map with animated dashed routes from Colombo. */
export function WorldMap({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const RM = reducedMotion();
    let W = 0, H = 0, dpr = 1;
    let pts: [number, number][] = [];
    let raf = 0;
    let alive = true;
    let visible = false;
    let isLand: ((lon: number, lat: number) => boolean) | null = null;
    const lon0 = -20, lon1 = 160, lat0 = 62, lat1 = -40;
    const XY = (lon: number, lat: number): [number, number] => [
      ((lon - lon0) / (lon1 - lon0)) * W,
      ((lat0 - lat) / (lat0 - lat1)) * H,
    ];

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(183,223,98,.16)";
      for (const [x, y] of pts) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, 7);
        ctx.fill();
      }
      const [hx, hy] = XY(...HOME_LONLAT);
      ctx.setLineDash([3, 6]);
      ctx.lineDashOffset = -(now / 40) % 9;
      ctx.lineWidth = 1.2;
      for (const d of ROUTE_DESTINATIONS) {
        const [x, y] = XY(d.lon, d.lat);
        const mx = (hx + x) / 2;
        const my = (hy + y) / 2 - Math.hypot(x - hx, y - hy) * 0.25;
        ctx.strokeStyle = "rgba(183,223,98,.45)";
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(mx, my, x, y);
        ctx.stroke();
        ctx.fillStyle = "rgba(247,247,242,.6)";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, 7);
        ctx.fill();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = "#F2A541";
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, 7);
      ctx.fill();
    };

    const size = () => {
      if (!isLand) return;
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      pts = [];
      const step = Math.max(6, W / 170);
      for (let y = step / 2; y < H; y += step)
        for (let x = step / 2; x < W; x += step) {
          const lon = lon0 + (x / W) * (lon1 - lon0);
          const lat = lat0 - (y / H) * (lat0 - lat1);
          if (isLand(lon, lat)) pts.push([x, y]);
        }
      draw(0);
    };

    const ro = new ResizeObserver(size);
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; });
    io.observe(canvas);
    loadLand().then((fn) => {
      if (!alive) return;
      isLand = fn;
      ro.observe(canvas);
      size();
      if (!RM) {
        const loop = (now: number) => {
          if (visible) draw(now);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      }
    }).catch(() => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`absolute inset-0 h-full w-full ${className}`} />;
}
