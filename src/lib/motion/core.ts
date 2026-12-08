/**
 * Greenway motion core — shared helpers for every animation.
 * Ported from the design's gw-motion.js, with cleanup for SPA navigation.
 * Uses the native Web Animations API (no animation library needed).
 */

export const EASE = "cubic-bezier(.16,1,.3,1)";

export type Cleanup = () => void;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function reducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return (
    document.documentElement.classList.contains("rm") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function finePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer:fine)").matches;
}

/** Run `fn` once when each element first scrolls into view. */
export function onceInView(
  els: Element[],
  fn: (el: HTMLElement) => void,
  options: IntersectionObserverInit = { threshold: 0.18 },
): Cleanup {
  if (!els.length) return () => {};
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        io.unobserve(e.target);
        fn(e.target as HTMLElement);
      }
    }
  }, options);
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* -------------------------------------------------- shared scroll ticker */
type ScrollFn = () => void;
const scrollFns = new Set<ScrollFn>();
let ticking = false;
let listening = false;

function tick() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    scrollFns.forEach((f) => f());
  });
}

/** Subscribe to a rAF-throttled scroll/resize callback. Returns unsubscribe. */
export function onScroll(fn: ScrollFn): Cleanup {
  if (!listening) {
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    listening = true;
  }
  scrollFns.add(fn);
  fn();
  return () => {
    scrollFns.delete(fn);
  };
}

/** Run every cleanup in a list. */
export const runAll = (fns: Cleanup[]) => () => fns.splice(0).forEach((f) => f());
