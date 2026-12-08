"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion/core";

/**
 * Night runway, seen from the threshold — the backdrop of the final call.
 *
 *  - Edge lights and centre-line markings stream toward the viewer (a slow
 *    take-off roll), converging on a vanishing point at the horizon.
 *  - A warm horizon glow, faint twinkling stars.
 *  - Approach "rabbit" strobes race away down the centre line.
 *  - Every few seconds a small plane lifts off from the far end, nav lights
 *    blinking, and climbs out to the upper right leaving a fading trail.
 *
 * Canvas 2D, decorative only. Runs only while on screen and the tab is
 * visible; DPR capped at 2. Reduced motion: one still frame, no plane.
 */
const IVORY = "247,247,242";
const LIME = "183,223,98";
const AMBER = "242,165,65";

const FAR = 46; // furthest depth drawn
const EDGE_GAP = 1.6; // depth between edge lights
const DASH_GAP = 2.4; // depth between centre-line dashes
const SPEED = 2.2; // depth units per second
const PLANE_EVERY = 11; // seconds per take-off cycle
const PLANE_FLIGHT = 7; // seconds the climb lasts

export function RunwayScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();
    let W = 0, H = 0, dpr = 1, raf = 0, running = false, visible = false;
    let stars: { x: number; y: number; r: number; p: number }[] = [];
    const t0 = performance.now();

    // Soft light-glow sprite (radial falloff), drawn scaled for every light.
    const glow = document.createElement("canvas");
    glow.width = glow.height = 64;
    const gctx = glow.getContext("2d")!;
    const gg = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, `rgba(${LIME},.55)`);
    gg.addColorStop(0.3, `rgba(${LIME},.18)`);
    gg.addColorStop(1, `rgba(${LIME},0)`);
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 64, 64);

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      // Deterministic star field (seeded) so it doesn't jump on resize.
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const n = Math.round((W * H) / 9000);
      stars = Array.from({ length: n }, () => ({ x: rnd() * W, y: rnd() * H * 0.66, r: 0.4 + rnd() * 1.1, p: rnd() * 6.28 }));
      draw(still ? 0 : (performance.now() - t0) / 1000);
    };

    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const hy = H * 0.68; // horizon
      const gh = H - hy; // ground height on screen
      const half = Math.max(W * 0.42, 170); // runway half-width at depth 1
      const X = (lat: number, z: number) => cx + (lat * half) / z;
      const Y = (z: number) => hy + gh / z;
      const fade = (z: number) => Math.min(1, (1 - z / FAR) * 1.4) * Math.min(1, (z - 0.85) * 3);

      // Stars (twinkle).
      for (const st of stars) {
        const a = (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.3 + st.p))) * (1 - st.y / (H * 0.7));
        ctx.fillStyle = `rgba(${IVORY},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, 6.283);
        ctx.fill();
      }

      // Horizon glow: amber core + wide lime haze.
      ctx.save();
      ctx.translate(cx, hy);
      ctx.scale(1, 0.32);
      let g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.75);
      g.addColorStop(0, `rgba(${AMBER},.30)`);
      g.addColorStop(0.25, `rgba(${AMBER},.10)`);
      g.addColorStop(0.6, `rgba(${LIME},.04)`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(-W, -H * 3, W * 2, H * 6);
      ctx.restore();

      // Ground: slightly darker than the sky, fading in below the horizon.
      g = ctx.createLinearGradient(0, hy, 0, H);
      g.addColorStop(0, "rgba(6,14,11,0)");
      g.addColorStop(0.25, "rgba(6,14,11,.45)");
      g.addColorStop(1, "rgba(6,14,11,.75)");
      ctx.fillStyle = g;
      ctx.fillRect(0, hy, W, gh);

      // Horizon line.
      g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, `rgba(${AMBER},.35)`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, hy - 0.5, W, 1);

      // Runway surface + edge lines.
      ctx.beginPath();
      ctx.moveTo(X(-1, 0.9), Y(0.9));
      ctx.lineTo(cx, hy);
      ctx.lineTo(X(1, 0.9), Y(0.9));
      ctx.closePath();
      g = ctx.createLinearGradient(0, hy, 0, H);
      g.addColorStop(0, `rgba(${IVORY},0)`);
      g.addColorStop(1, `rgba(${IVORY},.05)`);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        g = ctx.createLinearGradient(0, hy, 0, H);
        g.addColorStop(0, `rgba(${LIME},0)`);
        g.addColorStop(1, `rgba(${LIME},.28)`);
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, hy);
        ctx.lineTo(X(side, 0.9), Y(0.9));
        ctx.stroke();
      }

      // Centre-line dashes.
      ctx.lineCap = "butt";
      for (let z = DASH_GAP * (1 - ((t * SPEED) / DASH_GAP) % 1) + 0.6; z < FAR; z += DASH_GAP) {
        const a = fade(z) * 0.5;
        if (a <= 0) continue;
        ctx.strokeStyle = `rgba(${IVORY},${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.6, 7 / z);
        ctx.beginPath();
        ctx.moveTo(cx, Y(z));
        ctx.lineTo(cx, Y(z + 1));
        ctx.stroke();
      }

      // Edge lights (with glow).
      for (let z = EDGE_GAP * (1 - ((t * SPEED) / EDGE_GAP) % 1) + 0.6; z < FAR; z += EDGE_GAP) {
        const a = fade(z);
        if (a <= 0) continue;
        const r = Math.max(0.7, 9 / z);
        for (const side of [-1, 1]) {
          const x = X(side * 1.04, z), y = Y(z);
          const gr = r * 5;
          ctx.globalAlpha = a * 0.55;
          ctx.drawImage(glow, x - gr, y - gr, gr * 2, gr * 2);
          ctx.globalAlpha = 1;
          ctx.fillStyle = `rgba(${IVORY},${(a * 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 6.283);
          ctx.fill();
        }
      }

      if (still) return;

      // Approach strobes: a flash racing away down the centre line every 3 s.
      const sp = (t % 3) / 0.9;
      if (sp < 1) {
        const z = 1 + sp * sp * 30;
        const r = Math.max(1, 14 / z);
        g = ctx.createRadialGradient(cx, Y(z), 0, cx, Y(z), r * 4);
        g.addColorStop(0, `rgba(${AMBER},${(0.9 * (1 - sp)).toFixed(3)})`);
        g.addColorStop(1, `rgba(${AMBER},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, Y(z), r * 4, 0, 6.283);
        ctx.fill();
      }

      // Take-off: a small plane lifts from the far end and climbs out to the upper right.
      const pt = (t % PLANE_EVERY) / PLANE_FLIGHT;
      if (pt < 1) {
        const P0 = { x: cx, y: hy - 2 };
        const P1 = { x: cx + W * 0.08, y: hy - H * 0.04 };
        const P2 = { x: W * 0.92, y: H * 0.16 };
        const P3 = { x: W + 80, y: -60 };
        const bz = (u: number) => {
          const m = 1 - u;
          return {
            x: m * m * m * P0.x + 3 * m * m * u * P1.x + 3 * m * u * u * P2.x + u * u * u * P3.x,
            y: m * m * m * P0.y + 3 * m * m * u * P1.y + 3 * m * u * u * P2.y + u * u * u * P3.y,
          };
        };
        const u = pt * pt * (3 - 2 * pt) * 0.6 + pt * 0.4; // gentle accel
        const p = bz(u);
        // Fading trail.
        ctx.lineWidth = 1.2;
        ctx.lineCap = "round";
        const steps = 28;
        for (let i = 0; i < steps; i++) {
          const a0 = Math.max(0, u - (i + 1) * 0.012), a1 = Math.max(0, u - i * 0.012);
          if (a1 <= 0) break;
          const q0 = bz(a0), q1 = bz(a1);
          ctx.strokeStyle = `rgba(${LIME},${(0.45 * (1 - i / steps)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(q0.x, q0.y);
          ctx.lineTo(q1.x, q1.y);
          ctx.stroke();
        }
        // Plane silhouette, heading along the path, growing as it climbs closer.
        const q = bz(Math.min(1, u + 0.01));
        const ang = Math.atan2(q.y - p.y, q.x - p.x);
        const s = 0.35 + u * 1.5;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.scale(s, s);
        ctx.fillStyle = `rgba(${IVORY},.92)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 1.7, 0, 0, 6.283); // fuselage
        ctx.moveTo(3, 0); ctx.lineTo(-4, -10); ctx.lineTo(-6.5, -10); ctx.lineTo(-2.5, 0); // wings
        ctx.lineTo(-6.5, 10); ctx.lineTo(-4, 10); ctx.closePath();
        ctx.moveTo(-8, 0); ctx.lineTo(-11.5, -4.5); ctx.lineTo(-13, -4.5); ctx.lineTo(-11, 0); // tail
        ctx.lineTo(-13, 4.5); ctx.lineTo(-11.5, 4.5); ctx.closePath();
        ctx.fill();
        // Nav lights + strobe.
        const blink = Math.sin(t * 9) > 0.6;
        ctx.fillStyle = "rgba(255,80,70,.95)";
        ctx.beginPath(); ctx.arc(-5.5, -10.5, 1.4, 0, 6.283); ctx.fill();
        ctx.fillStyle = "rgba(120,240,140,.95)";
        ctx.beginPath(); ctx.arc(-5.5, 10.5, 1.4, 0, 6.283); ctx.fill();
        if (blink) {
          ctx.fillStyle = "rgba(255,255,255,.9)";
          ctx.beginPath(); ctx.arc(-12.5, 0, 2.6, 0, 6.283); ctx.fill();
        }
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      draw((now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const want = !still && visible && document.visibilityState === "visible";
      if (want && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      } else if (!want && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(cv);
    document.addEventListener("visibilitychange", sync);
    resize();
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none block h-full w-full ${className}`} />;
}
