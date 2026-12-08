import { EASE, clamp, finePointer, onScroll, onceInView, reducedMotion, runAll, type Cleanup } from "./core";

/**
 * Attribute-driven effects, applied to everything inside `root`:
 *   data-reveal[="delayMs"]  fade + rise on enter (800ms, ease-out-expo)
 *   data-stagger="ms"        children reveal in sequence
 *   data-stamp[="delayMs"]   passport-stamp ink-press bounce
 *   data-magnetic            CTA follows the cursor slightly
 *   data-speed="0.2"         parallax drift (clouds)
 *   data-bob                 gentle floating (WhatsApp button)
 *
 * Elements start hidden via CSS (html.js [data-reveal]:not([data-shown])),
 * so there is no flash before hydration. Reduced motion shows everything.
 */
export function initEffects(root: ParentNode): Cleanup {
  const rm = reducedMotion();
  const cleanups: Cleanup[] = [];
  const show = (el: Element) => el.setAttribute("data-shown", "");

  // Stagger groups: assign incremental reveal delays to children.
  root.querySelectorAll<HTMLElement>("[data-stagger]").forEach((g) => {
    const step = Number(g.dataset.stagger) || 90;
    Array.from(g.children).forEach((c, i) => {
      if (!c.hasAttribute("data-reveal")) c.setAttribute("data-reveal", String(i * step));
    });
  });

  // 1 — reveals
  const reveals = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-shown])"));
  if (rm) reveals.forEach(show);
  else
    cleanups.push(
      onceInView(
        reveals,
        (el) => {
          show(el);
          el.animate([{ opacity: 0, translate: "0 28px" }, { opacity: 1, translate: "0 0" }], {
            duration: 850,
            delay: Number(el.dataset.reveal) || 0,
            easing: EASE,
            fill: "backwards",
          });
        },
        { threshold: 0.12 },
      ),
    );

  // 2 — passport stamps
  const stamps = Array.from(root.querySelectorAll<HTMLElement>("[data-stamp]:not([data-shown])"));
  if (rm) stamps.forEach(show);
  else
    cleanups.push(
      onceInView(
        stamps,
        (el) => {
          show(el);
          el.animate(
            [
              { opacity: 0, scale: 2.3, filter: "blur(6px)" },
              { opacity: 1, scale: 0.92, filter: "blur(0px)", offset: 0.55 },
              { scale: 1.04, offset: 0.78 },
              { opacity: 1, scale: 1, filter: "blur(0px)" },
            ],
            { duration: 720, delay: Number(el.dataset.stamp) || 0, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
          );
        },
        { threshold: 0.45 },
      ),
    );

  // 4 — magnetic CTAs (arrow → plane morph is pure CSS, see Cta component)
  if (!rm && finePointer()) {
    root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        el.style.transition = "translate .18s linear";
        el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`;
      };
      const leave = () => {
        el.style.transition = `translate .7s ${EASE}`;
        el.style.translate = "0 0";
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        el.style.translate = "";
      });
    });
  }

  // 7 — parallax clouds
  const clouds = Array.from(root.querySelectorAll<HTMLElement>("[data-speed]"));
  if (!rm && clouds.length) {
    const drift = clouds.map((el) =>
      el.animate([{ marginLeft: "-2%" }, { marginLeft: "2%" }], {
        duration: 9000 + Math.random() * 6000,
        direction: "alternate",
        iterations: Infinity,
        easing: "ease-in-out",
      }),
    );
    cleanups.push(() => drift.forEach((a) => a.cancel()));
    cleanups.push(
      onScroll(() => {
        const vh = window.innerHeight;
        for (const el of clouds) {
          const r = el.parentElement!.getBoundingClientRect();
          if (r.bottom < -400 || r.top > vh + 400) continue;
          // Capped so puffs stay within their cloud bank and never drift over content.
          const y = clamp(-(r.top + r.height / 2 - vh / 2) * Number(el.dataset.speed), -48, 48);
          el.style.translate = `0 ${y.toFixed(1)}px`;
        }
      }),
    );
  }

  // bob
  if (!rm) {
    root.querySelectorAll<HTMLElement>("[data-bob]").forEach((el) => {
      const a = el.animate([{ translate: "0 0" }, { translate: "0 -7px" }], {
        duration: 1800,
        direction: "alternate",
        iterations: Infinity,
        easing: "ease-in-out",
      });
      cleanups.push(() => a.cancel());
    });
  }

  return runAll(cleanups);
}

/** Scroll-linked word illumination for elements containing [data-w] words. */
export function scrollWords(el: HTMLElement): Cleanup {
  const words = Array.from(el.querySelectorAll<HTMLElement>("[data-w]"));
  if (reducedMotion() || !words.length) return () => {};
  return onScroll(() => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3));
    words.forEach((w, i) => {
      const k = clamp(p * words.length * 1.1 - i);
      w.style.opacity = (0.16 + 0.84 * k).toFixed(3);
    });
  });
}
