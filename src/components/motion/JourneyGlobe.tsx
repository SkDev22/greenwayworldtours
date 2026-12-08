"use client";

import { useEffect, useRef } from "react";
import { HOME_LONLAT, loadLand } from "@/lib/geo/land";
import { clamp, reducedMotion } from "@/lib/motion/core";

/**
 * Controllable canvas globe for the "Where will you fly?" section.
 *
 * The camera glides (eased) to `view` — longitude/latitude to face and a zoom
 * factor. `active` picks which route from Colombo gets the flying plane:
 *   - a number → that route flies once (with trail), others stay faint
 *   - "all"    → every route animates in a loop (overview)
 *   - null     → no plane (e.g. while zoomed into Sri Lanka)
 * When zoomed in (zoom > ~3) the Sri Lanka outline and `island` tour routes
 * draw on top. Markers are clickable via `onSelect`.
 *
 * Canvas 2D (no WebGL), paused off-screen, single still frame for reduced motion.
 */
export interface GlobeRoute {
  code: string;
  lon: number;
  lat: number;
}
export interface GlobeView {
  lon: number;
  lat: number;
  zoom: number;
}

interface Props {
  view: GlobeView;
  routes: GlobeRoute[];
  active: number | "all" | null;
  /** Tour routes on the island: each is a list of [lon, lat] stops. */
  island: [number, number][][];
  onSelect?: (routeIndex: number) => void;
  label: string;
  className?: string;
}

const DEG = Math.PI / 180;
type V3 = [number, number, number];
const vec = (lon: number, lat: number): V3 => {
  const p = lat * DEG;
  const l = lon * DEG;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
};
const slerp = (a: V3, b: V3, t: number): V3 => {
  const d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
  const om = Math.acos(d);
  const s = Math.sin(om);
  if (s < 1e-6) return a;
  const k1 = Math.sin((1 - t) * om) / s;
  const k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
};
/** Shortest signed difference between two longitudes. */
const lonDelta = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Top-down airliner silhouette, nose up (-y), ~20px long.
const PLANE_PATH = "M0 -10 C1.3 -10 1.6 -8.4 1.6 -6.8 L1.6 -2.6 L9.5 2.2 L9.5 4 L1.6 1.6 L1.4 6.2 L4 8.2 L4 9.6 L0 8.6 L-4 9.6 L-4 8.2 L-1.4 6.2 L-1.6 1.6 L-9.5 4 L-9.5 2.2 L-1.6 -2.6 L-1.6 -6.8 C-1.6 -8.4 -1.3 -10 0 -10 Z";

export function JourneyGlobe({ view, routes, active, island, onSelect, label, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Latest props, read by the animation loop without restarting it.
  const props = useRef({ view, routes, active, island, onSelect });
  useEffect(() => {
    props.current = { view, routes, active, island, onSelect };
  });
  // Restart the single-route flight whenever the active route changes.
  const flight = useRef({ key: "", start: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const RM = reducedMotion();
    const monoFont = getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim() || "monospace";
    const PLANE = new Path2D(PLANE_PATH);
    const home = vec(...HOME_LONLAT);

    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R0 = 0;
    let dots: V3[] = [];
    let lanka: V3[][] = [];
    let raf = 0;
    let alive = true;
    let visible = true;
    // Camera state (eased toward props.view).
    const cam = { ...props.current.view };
    let markers: { i: number; x: number; y: number }[] = [];

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      cx = W / 2;
      cy = H / 2;
      R0 = Math.min(W, H) * 0.42;
      if (RM) draw(performance.now());
    };

    function draw(now: number) {
      const { view: target, routes: rts, active: act, island: isl } = props.current;
      // Ease the camera (instant for reduced motion).
      const k = RM ? 1 : 0.055;
      cam.lon += lonDelta(cam.lon, target.lon) * k;
      cam.lat += (target.lat - cam.lat) * k;
      cam.zoom += (target.zoom - cam.zoom) * k;
      const R = R0 * cam.zoom;
      const cl = Math.cos(cam.lon * DEG), sl = Math.sin(cam.lon * DEG), cp = Math.cos(cam.lat * DEG), sp = Math.sin(cam.lat * DEG);
      const P = (v: V3, h = 0) => {
        const x1 = v[0] * cl + v[1] * sl;
        const y1 = -v[0] * sl + v[1] * cl;
        const z1 = v[2];
        const x2 = x1 * cp + z1 * sp;
        const z2 = -x1 * sp + z1 * cp;
        const kk = R * (1 + h);
        return { x: cx + y1 * kk, y: cy - z2 * kk, d: x2, vis: x2 > 0 || (y1 * y1 + z2 * z2) * (1 + h) * (1 + h) > 1.0 };
      };
      const zoomedIn = clamp((cam.zoom - 2.2) / 2.5); // 0 → globe, 1 → island close-up

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, W, H);

      // Atmosphere (kept inside the canvas so it never clips into hard edges).
      const glowR = Math.min(R * 1.35, Math.min(cx, cy) - 2);
      if (glowR > R) {
        const g = ctx!.createRadialGradient(cx, cy, R * 0.92, cx, cy, glowR);
        g.addColorStop(0, `rgba(183,223,98,${0.2 * (1 - zoomedIn)})`);
        g.addColorStop(0.45, `rgba(31,111,120,${0.08 * (1 - zoomedIn)})`);
        g.addColorStop(1, "rgba(183,223,98,0)");
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(cx, cy, glowR, 0, 7);
        ctx!.fill();
      }
      // Sphere
      const sg = ctx!.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R);
      sg.addColorStop(0, "#24503f");
      sg.addColorStop(1, "#0a1a14");
      ctx!.fillStyle = sg;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, 7);
      ctx!.fill();
      ctx!.strokeStyle = `rgba(183,223,98,${0.35 * (1 - zoomedIn)})`;
      ctx!.lineWidth = 1;
      ctx!.stroke();

      // Land dots (fade as we zoom into the island).
      const ds = Math.max(1.3, Math.min(R0 / 150, 3) * Math.min(cam.zoom, 2));
      ctx!.fillStyle = "#B7DF62";
      const dotAlpha = 1 - zoomedIn * 0.75;
      for (let i = 0; i < dots.length; i++) {
        const p = P(dots[i]);
        if (p.d > 0.02 && p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10) {
          ctx!.globalAlpha = (0.18 + 0.8 * p.d) * dotAlpha;
          ctx!.fillRect(p.x - ds / 2, p.y - ds / 2, ds, ds);
        }
      }
      ctx!.globalAlpha = 1;

      // Sri Lanka outline + tour routes when zoomed in.
      if (zoomedIn > 0.02 && lanka.length) {
        ctx!.globalAlpha = zoomedIn;
        ctx!.beginPath();
        for (const ring of lanka) {
          ring.forEach((v, j) => {
            const p = P(v);
            if (j) ctx!.lineTo(p.x, p.y);
            else ctx!.moveTo(p.x, p.y);
          });
          ctx!.closePath();
        }
        ctx!.fillStyle = "rgba(183,223,98,.14)";
        ctx!.fill();
        ctx!.strokeStyle = "rgba(183,223,98,.75)";
        ctx!.lineWidth = 1.4;
        ctx!.stroke();
        // Tour routes draw themselves in, staggered.
        const t0 = flight.current.start;
        isl.forEach((route, ri) => {
          const prog = RM ? 1 : clamp((now - t0 - 300 - ri * 220) / 1400);
          if (prog <= 0) return;
          const pts = route.map(([lo, la]) => P(vec(lo, la)));
          const segs = pts.length - 1;
          const upto = prog * segs;
          ctx!.beginPath();
          ctx!.moveTo(pts[0].x, pts[0].y);
          for (let s = 1; s <= Math.ceil(upto); s++) {
            const f = Math.min(1, upto - (s - 1));
            ctx!.lineTo(pts[s - 1].x + (pts[s].x - pts[s - 1].x) * f, pts[s - 1].y + (pts[s].y - pts[s - 1].y) * f);
          }
          ctx!.strokeStyle = ["#B7DF62", "#F2A541", "#7CC4C0", "#F7F7F2", "#E39A62"][ri % 5];
          ctx!.lineWidth = 2;
          ctx!.setLineDash([5, 5]);
          ctx!.stroke();
          ctx!.setLineDash([]);
          pts.forEach((p, j) => {
            if (j > upto) return;
            ctx!.fillStyle = "#F7F7F2";
            ctx!.beginPath();
            ctx!.arc(p.x, p.y, 2.2, 0, 7);
            ctx!.fill();
          });
        });
        ctx!.globalAlpha = 1;
      }

      // Routes from Colombo.
      const T = now / 1000;
      ctx!.font = `500 10px ${monoFont}`;
      markers = [];
      rts.forEach((a, i) => {
        const b = vec(a.lon, a.lat);
        const om = Math.acos(clamp(home[0] * b[0] + home[1] * b[1] + home[2] * b[2], -1, 1));
        const h = (0.06 + (0.32 * om) / Math.PI) / Math.max(1, cam.zoom * 0.7);
        const at = (s: number) => P(slerp(home, b, s), h * Math.sin(Math.PI * s));
        const isActive = act === "all" || act === i;
        const routeAlpha = (1 - zoomedIn) * (act === null || act === "all" || isActive ? 1 : 0.35);
        if (routeAlpha <= 0.01) return;

        // Faint full arc.
        ctx!.globalAlpha = routeAlpha;
        ctx!.beginPath();
        let on = false;
        for (let s = 0; s <= 48; s++) {
          const p = at(s / 48);
          if (!p.vis) {
            on = false;
            continue;
          }
          if (on) ctx!.lineTo(p.x, p.y);
          else ctx!.moveTo(p.x, p.y);
          on = true;
        }
        ctx!.strokeStyle = isActive && act !== "all" ? "rgba(183,223,98,.45)" : "rgba(183,223,98,.18)";
        ctx!.lineWidth = isActive && act !== "all" ? 1.4 : 1;
        ctx!.stroke();

        // Flight progress: single route flies once; overview loops all.
        let t = -1;
        if (act === "all") t = RM ? 1.05 : ((T / 5.2 + i / rts.length) % 1) * 1.4;
        else if (act === i) t = RM ? 1 : clamp((now - flight.current.start) / 2200, 0, 1);
        if (t >= 0) {
          const head = Math.min(easeInOut(Math.min(t, 1)), 1);
          const tail = act === "all" ? Math.max(0, head - 0.5) : 0;
          const fade = t > 1 ? 1 - (t - 1) / 0.4 : 1;
          ctx!.fillStyle = "#B7DF62";
          for (let s = tail; s <= head; s += 0.014) {
            const p = at(s);
            if (!p.vis) continue;
            ctx!.globalAlpha = routeAlpha * clamp(((s - tail) / (head - tail + 1e-6)) * fade);
            ctx!.beginPath();
            ctx!.arc(p.x, p.y, act === "all" ? 1.5 : 2, 0, 7);
            ctx!.fill();
          }
          ctx!.globalAlpha = routeAlpha;
          if (!RM && t < 1) {
            const p = at(head);
            const q = at(Math.min(1, head + 0.012));
            if (p.vis) {
              ctx!.save();
              ctx!.translate(p.x, p.y);
              ctx!.rotate(Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2);
              ctx!.scale(act === "all" ? 0.9 : 1.3, act === "all" ? 0.9 : 1.3);
              ctx!.fillStyle = "#F7F7F2";
              ctx!.shadowColor = "rgba(183,223,98,.85)";
              ctx!.shadowBlur = 12;
              ctx!.fill(PLANE);
              ctx!.restore();
            }
          }
        }

        // Destination marker + code.
        const pb = P(b);
        if (pb.d > 0.05) {
          const lit = isActive && act !== "all" && t >= 0.98;
          if (lit && !RM) {
            const kk = (now / 1400) % 1;
            ctx!.strokeStyle = `rgba(242,165,65,${(1 - kk) * 0.8})`;
            ctx!.lineWidth = 1.5;
            ctx!.beginPath();
            ctx!.arc(pb.x, pb.y, 4 + kk * 20, 0, 7);
            ctx!.stroke();
          }
          ctx!.fillStyle = lit ? "#F2A541" : "rgba(247,247,242,.8)";
          ctx!.beginPath();
          ctx!.arc(pb.x, pb.y, lit ? 4 : 2.6, 0, 7);
          ctx!.fill();
          ctx!.fillStyle = "#F7F7F2";
          ctx!.textAlign = "left";
          ctx!.textBaseline = "middle";
          ctx!.font = `${lit ? 600 : 500} ${lit ? 12 : 10}px ${monoFont}`;
          ctx!.fillText(a.code, pb.x + 8, pb.y);
          markers.push({ i, x: pb.x, y: pb.y });
        }
        ctx!.globalAlpha = 1;
      });

      // Colombo pulse.
      const ph = P(home);
      if (ph.d > 0) {
        const kk = RM ? 0.5 : (now / 1600) % 1;
        for (let j = 0; j < 2; j++) {
          const q = (kk + j * 0.5) % 1;
          ctx!.strokeStyle = `rgba(242,165,65,${(1 - q) * 0.8})`;
          ctx!.lineWidth = 1.5;
          ctx!.beginPath();
          ctx!.arc(ph.x, ph.y, 4 + q * 22, 0, 7);
          ctx!.stroke();
        }
        ctx!.fillStyle = "#F2A541";
        ctx!.beginPath();
        ctx!.arc(ph.x, ph.y, 4.5, 0, 7);
        ctx!.fill();
        if (zoomedIn < 0.5) {
          ctx!.fillStyle = "#F7F7F2";
          ctx!.font = `600 11px ${monoFont}`;
          ctx!.textAlign = "left";
          ctx!.fillText("CMB · COLOMBO", ph.x + 12, ph.y + 16);
        }
      }
    }

    // Clicking a marker selects its destination.
    const onClick = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best: { i: number; d: number } | null = null;
      for (const m of markers) {
        const d = Math.hypot(m.x - x, m.y - y);
        if (d < 26 && (!best || d < best.d)) best = { i: m.i, d };
      }
      if (best) props.current.onSelect?.(best.i);
    };
    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      const hit = markers.some((m) => Math.hypot(m.x - (e.clientX - r.left), m.y - (e.clientY - r.top)) < 26);
      canvas.style.cursor = hit ? "pointer" : "";
    };
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("mousemove", onMove);

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();
    const io = new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
    });
    io.observe(canvas);

    // Land dots + Sri Lanka outline load lazily.
    loadLand()
      .then((isLand) => {
        if (!alive) return;
        const step = window.innerWidth < 760 ? 2.2 : 1.5;
        const out: V3[] = [];
        for (let lat = -56; lat <= 78; lat += step) {
          const ls = step / Math.max(Math.cos(lat * DEG), 0.2);
          for (let lon = -180; lon < 180; lon += ls) if (isLand(lon, lat)) out.push(vec(lon, lat));
        }
        dots = out;
        if (RM) draw(performance.now());
      })
      .catch(() => {});
    import("@/lib/geo/sri-lanka.json")
      .then(({ default: f }) => {
        if (!alive) return;
        const geom = f.geometry as { type: string; coordinates: number[][][] | number[][][][] };
        const polys = (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates) as number[][][][];
        lanka = polys.flatMap((poly) => poly.map((ring) => ring.map(([lo, la]) => vec(lo, la))));
        if (RM) draw(performance.now());
      })
      .catch(() => {});

    if (RM) draw(performance.now());
    else {
      const loop = (now: number) => {
        if (visible) draw(now);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("mousemove", onMove);
    };
  }, []);

  // New active route → restart its flight (and the island routes' draw-in).
  const key = `${active}|${view.lon}|${view.lat}`;
  useEffect(() => {
    if (flight.current.key !== key) {
      flight.current = { key, start: performance.now() };
    }
  }, [key]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className={`block h-full w-full touch-pan-y [mask-image:radial-gradient(closest-side,#000_86%,transparent_100%)] [-webkit-mask-image:radial-gradient(closest-side,#000_86%,transparent_100%)] ${className}`} />;
}
