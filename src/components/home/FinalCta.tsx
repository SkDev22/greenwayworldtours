"use client";

import { useEffect, useRef } from "react";
import { onceInView, reducedMotion } from "@/lib/motion/core";
import { whatsappHref } from "@/lib/site";
import { Cta } from "@/components/ui/Cta";
import { Icon } from "@/components/ui/Icon";
import { Clouds } from "./Clouds";
import { BackgroundVideo, hasVideo } from "@/components/ui/BackgroundVideo";
import { Photo, resolveImage } from "@/components/ui/Photo";

/** Still image behind the CTA (also the video poster): public/images/cta/poster.jpg */
const POSTER = { slot: "cta/poster", label: "Final call", alt: "", c1: "#1F4537", c2: "#0B1A15" };

/** "Gate open · final call" — a plane flies across the section as it enters view. */
export function FinalCta({ whatsapp }: { whatsapp: string }) {
  const secRef = useRef<HTMLElement>(null);
  const planeRef = useRef<HTMLSpanElement>(null);
  const trailRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const sec = secRef.current;
    const pl = planeRef.current;
    const trail = trailRef.current;
    if (!sec || !pl || !trail) return;
    if (reducedMotion()) {
      pl.style.display = "none";
      return;
    }
    return onceInView(
      [sec],
      () => {
        const W = sec.clientWidth;
        const H = sec.clientHeight;
        const d = `M ${-120} ${H * 0.78} C ${W * 0.3} ${H * 0.72}, ${W * 0.55} ${H * 0.18}, ${W + 160} ${H * 0.08}`;
        pl.style.offsetPath = `path('${d}')`;
        pl.style.offsetRotate = "auto 90deg";
        pl.style.opacity = "1";
        trail.setAttribute("viewBox", `0 0 ${W} ${H}`);
        const p = trail.querySelector("path")!;
        p.setAttribute("d", d);
        const L = p.getTotalLength();
        p.style.strokeDasharray = `${L}`;
        const timing = { duration: 2600, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" as const };
        p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], timing);
        pl.animate([{ offsetDistance: "0%" }, { offsetDistance: "100%" }], timing);
      },
      { threshold: 0.35 },
    );
  }, []);

  return (
    <section
      ref={secRef}
      data-fp
      aria-labelledby="cta-title"
      className="relative grid min-h-[86vh] place-items-center overflow-hidden bg-[radial-gradient(90%_80%_at_50%_110%,#1F4537_0%,#0B1A15_65%)] px-[clamp(20px,4vw,56px)] py-[clamp(120px,12vw,180px)] text-ivory"
    >
      {/* Backdrop: still photo, then the looping video on top (public/videos/cta.mp4),
          then a dark scrim so the headline always has strong contrast. */}
      {(resolveImage(POSTER) || hasVideo("cta")) && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {resolveImage(POSTER) && <Photo image={POSTER} sizes="100vw" showTag={false} />}
          <BackgroundVideo slot="cta" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,26,21,.88)_0%,rgba(11,26,21,.62)_35%,rgba(11,26,21,.66)_65%,rgba(11,26,21,.92)_100%)]" />
        </div>
      )}
      <Clouds variant="cta" />
      <svg ref={trailRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <path d="" fill="none" stroke="#B7DF62" strokeWidth="1.5" opacity=".45" />
      </svg>
      <span
        ref={planeRef}
        aria-hidden="true"
        className="icon absolute left-0 top-0 text-[clamp(64px,8vw,120px)] text-ivory opacity-0 [text-shadow:0_0_40px_rgba(183,223,98,.5)]"
      >
        flight
      </span>
      <div className="relative z-[2] flex max-w-[1000px] flex-col items-center gap-7 text-center">
        <span data-reveal className="font-mono text-xs font-medium leading-none tracking-[.3em] text-amber">GATE OPEN · FINAL CALL</span>
        <h2 id="cta-title" data-reveal className="m-0 font-serif text-[clamp(54px,8.4vw,140px)] font-normal leading-[.92] tracking-[-.025em] text-balance">
          Your next adventure <em className="italic text-lime">starts here.</em>
        </h2>
        <p data-reveal className="m-0 max-w-[46ch] text-[clamp(16px,1.3vw,19px)] leading-[1.6] text-ivory/80">
          Journeys with meaning. Experiences with purpose. Tell us where you&apos;d like to go — we&apos;ll take care of the rest.
        </p>
        <div data-reveal className="flex flex-wrap justify-center gap-3">
          <Cta href="/plan-your-trip" route="CMB → YOUR TRIP" size="xl">
            Plan My Trip
          </Cta>
          <a
            href={whatsappHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            data-magnetic
            className="inline-flex h-16 items-center gap-2.5 rounded-full border border-ivory/35 px-7 text-base font-semibold text-ivory hover:bg-ivory/[.08]"
          >
            <Icon name="chat" className="text-xl" />
            WhatsApp us
          </a>
        </div>
      </div>
    </section>
  );
}
