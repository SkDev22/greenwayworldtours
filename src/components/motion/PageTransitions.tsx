"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion/core";

/**
 * "Take-off" page transitions. Clicking an internal link:
 *   1. Boarding — an airplane-window mask expands to cover the screen, showing
 *      the route (from the link's `data-route`) under a plane parked low.
 *   2. Take-off — the plane accelerates upward, drawing a contrail, while the
 *      next page loads behind the overlay.
 *   3. Arrival — once the new page has rendered, the plane climbs off the top
 *      and pulls the overlay up with it like a curtain, revealing the page.
 * Skipped for reduced motion, modified clicks, new tabs and same-page links.
 */
const windowShape = (mobile: boolean) => (mobile ? "inset(48% 46% round 80px)" : "inset(46% 48% round 120px)");
const midShape = (mobile: boolean) => (mobile ? "inset(24% 22% round 140px)" : "inset(20% 39% round 220px)");

const EASE_IN_OUT = "cubic-bezier(.7,0,.2,1)";
/** Accelerating, like a take-off roll. */
const EASE_IN = "cubic-bezier(.55,0,.85,.35)";

export function PageTransitions() {
  const router = useRouter();
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const pending = useRef(false);
  /** Resolves when the take-off climb has finished (the reveal waits for it). */
  const climb = useRef<Promise<void> | null>(null);
  const [route, setRoute] = useState("NOW BOARDING");

  // Arrival: after the new page has rendered (and the climb is done), fly out and lift the overlay.
  useEffect(() => {
    const ov = overlayRef.current;
    if (!ov || !pending.current) return;
    pending.current = false;
    let cancelled = false;
    (climb.current ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      const h = window.innerHeight;
      planeRef.current?.animate([{ translate: `0 ${-h * 0.32}px`, scale: "1.15" }, { translate: `0 ${-h * 0.95}px`, scale: "1.35" }], {
        duration: 760,
        easing: EASE_IN,
        fill: "forwards",
      });
      const a = ov.animate([{ clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)" }], {
        duration: 820,
        delay: 60,
        easing: EASE_IN_OUT,
        fill: "forwards",
      });
      a.onfinish = () => {
        ov.style.visibility = "hidden";
      };
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (reducedMotion()) return;
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (incl. hash-only links): let the browser handle it.
      if (url.pathname === window.location.pathname) return;

      e.preventDefault();
      e.stopPropagation();
      const ov = overlayRef.current;
      const plane = planeRef.current;
      const trail = trailRef.current;
      const label = labelRef.current;
      const href = url.pathname + url.search + url.hash;
      if (!ov || !plane || !trail || !label) {
        router.push(href);
        return;
      }
      setRoute(a.dataset.route || "NOW BOARDING");
      const mobile = window.innerWidth < 700;
      const h = window.innerHeight;

      // Reset the scene: plane parked low, no contrail, label visible.
      ov.getAnimations().forEach((x) => x.cancel());
      [plane, trail, label].forEach((el) => el.getAnimations().forEach((x) => x.cancel()));
      ov.style.visibility = "visible";

      // 1 — Boarding: the window opens to fill the screen.
      const cover = ov.animate(
        [
          { clipPath: windowShape(mobile), opacity: 1 },
          { clipPath: midShape(mobile), opacity: 1, offset: 0.55 },
          { clipPath: "inset(0% 0% 0% 0% round 0px)", opacity: 1 },
        ],
        { duration: 620, easing: EASE_IN_OUT, fill: "forwards" },
      );
      plane.animate([{ translate: "0 40px", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 520, delay: 160, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });

      cover.onfinish = () => {
        // 2 — Take-off: load the next page while the plane climbs.
        pending.current = true;
        router.push(href);
        label.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 14px" }], { duration: 300, easing: "ease-in", fill: "forwards" });
        trail.animate([{ scale: "1 0", opacity: 0.9 }, { scale: "1 1", opacity: 0.9 }], { duration: 700, easing: EASE_IN, fill: "forwards" });
        const up = plane.animate(
          [
            { translate: "0 0", scale: "1" },
            { translate: "0 3px", scale: "1", offset: 0.12 },
            { translate: `0 ${-h * 0.32}px`, scale: "1.15" },
          ],
          { duration: 700, easing: EASE_IN, fill: "forwards" },
        );
        climb.current = up.finished.then(
          () => undefined,
          () => undefined,
        );
        // Safety net: never leave the overlay up if navigation stalls.
        setTimeout(() => {
          if (pending.current) {
            pending.current = false;
            ov.style.visibility = "hidden";
          }
        }, 6000);
      };
    };
    // Capture phase so we run before next/link's own handler.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      style={{ visibility: "hidden" }}
      className="fixed inset-0 z-[10002] grid place-items-center overflow-hidden bg-[radial-gradient(80%_80%_at_50%_40%,#1d4236,#0B1A15)]"
    >
      {/* Runway centre line, receding. */}
      <div className="absolute bottom-0 left-1/2 top-[58%] w-0.5 -translate-x-1/2 bg-[repeating-linear-gradient(180deg,rgba(247,247,242,.28)_0_18px,transparent_18px_40px)] [mask-image:linear-gradient(180deg,transparent,#000_40%)]" />
      <div className="relative flex flex-col items-center gap-3.5 text-ivory">
        <div ref={planeRef} className="relative">
          {/* Contrail: grows downward from the plane as it climbs. */}
          <div
            ref={trailRef}
            className="absolute left-1/2 top-[70%] h-[70vh] w-[3px] origin-top -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,rgba(183,223,98,.9),rgba(183,223,98,0))]"
            style={{ scale: "1 0" }}
          />
          <span className="icon relative block text-[48px] text-lime drop-shadow-[0_0_18px_rgba(183,223,98,.45)]">flight</span>
        </div>
        <span ref={labelRef} className="font-mono text-xs font-medium tracking-[.3em]">
          {route}
        </span>
      </div>
    </div>
  );
}
