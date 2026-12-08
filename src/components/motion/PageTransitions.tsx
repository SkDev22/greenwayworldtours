"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion/core";

/**
 * "Window seat" page transitions: clicking an internal link expands an
 * airplane-window mask showing the route (from the link's `data-route`),
 * then navigates client-side and opens the window onto the new page.
 * Skipped for reduced motion, modified clicks, new tabs and same-page links.
 */
const windowShape = (mobile: boolean, stage: "small" | "mid") =>
  stage === "small"
    ? mobile ? "inset(48% 46% round 80px)" : "inset(46% 48% round 120px)"
    : mobile ? "inset(24% 22% round 140px)" : "inset(20% 39% round 220px)";

export function PageTransitions() {
  const router = useRouter();
  const pathname = usePathname();
  const overlayRef = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const [route, setRoute] = useState("NOW BOARDING");

  // Close the window after the new page has rendered.
  useEffect(() => {
    const ov = overlayRef.current;
    if (!ov || !pending.current) return;
    pending.current = false;
    const mobile = window.innerWidth < 700;
    const a = ov.animate(
      [
        { clipPath: "inset(0% 0% round 0px)", opacity: 1 },
        { clipPath: windowShape(mobile, "mid"), opacity: 1, offset: 0.5 },
        { clipPath: windowShape(mobile, "small"), opacity: 0 },
      ],
      { duration: 700, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" },
    );
    a.onfinish = () => {
      ov.style.visibility = "hidden";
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
      if (!ov) {
        router.push(url.pathname + url.search + url.hash);
        return;
      }
      setRoute(a.dataset.route || "NOW BOARDING");
      const mobile = window.innerWidth < 700;
      ov.style.visibility = "visible";
      const anim = ov.animate(
        [
          { clipPath: windowShape(mobile, "small"), opacity: 1 },
          { clipPath: windowShape(mobile, "mid"), opacity: 1, offset: 0.55 },
          { clipPath: "inset(0% 0% round 0px)", opacity: 1 },
        ],
        { duration: 620, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" },
      );
      anim.onfinish = () => {
        pending.current = true;
        router.push(url.pathname + url.search + url.hash);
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
      className="fixed inset-0 z-[10002] grid place-items-center bg-[radial-gradient(80%_80%_at_50%_40%,#1d4236,#0B1A15)]"
    >
      <div className="flex flex-col items-center gap-3.5 text-ivory">
        <span className="icon text-[44px] text-lime">flight</span>
        <span className="font-mono text-xs font-medium tracking-[.3em]">{route}</span>
      </div>
    </div>
  );
}
