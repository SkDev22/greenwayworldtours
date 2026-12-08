"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Destination } from "@/content/types";
import { ROUTE_DESTINATIONS } from "@/lib/geo/land";
import { EASE, clamp, onScroll, reducedMotion } from "@/lib/motion/core";
import { useMedia } from "@/lib/motion/useMedia";
import { pad2 } from "@/lib/site";
import { JourneyGlobe, type GlobeView } from "@/components/motion/JourneyGlobe";
import { Photo } from "@/components/ui/Photo";
import { Icon } from "@/components/ui/Icon";
import { CtaGlyph } from "@/components/ui/Cta";

export interface JourneyTour {
  slug: string;
  code: string;
  title: string;
  days: number;
  stops: [number, number][];
}

/** Destination copy for the journey cards (flight times are typical non-stop times). */
const WORLD: Record<string, { blurb: string; flight: string; plan: string }> = {
  Maldives: { blurb: "Overwater villas, house reefs and sandbanks — the shortest hop from Colombo to another world.", flight: "~1h 20m", plan: "Maldives" },
  India: { blurb: "Rajasthan's forts, Kerala's backwaters and the Taj — we arrange flights, hotels and visas end to end.", flight: "~3h 45m to Delhi", plan: "India" },
  Dubai: { blurb: "Desert dunes at dusk, old souks and a skyline like nowhere else — perfect for a short break.", flight: "~4h 30m", plan: "Dubai" },
  Thailand: { blurb: "Islands and longtail boats, temples and street food — from Bangkok to the Andaman coast.", flight: "~3h 15m to Bangkok", plan: "Thailand" },
  Singapore: { blurb: "Gardens by the Bay, hawker centres and a city built for easy, family-friendly travel.", flight: "~3h 45m", plan: "Singapore" },
};

const SRI_LANKA_VIEW: GlobeView = { lon: 80.7, lat: 7.8, zoom: 15 };
const OVERVIEW_VIEW: GlobeView = { lon: 72, lat: 18, zoom: 0.95 };

const REGION_LINKS = ["Cultural Triangle", "Hill Country", "South Coast", "East Coast", "North", "Wildlife Parks"];

type Step =
  | { kind: "lanka"; tab: string; view: GlobeView }
  | { kind: "world"; tab: string; view: GlobeView; route: number; dest: Destination }
  | { kind: "overview"; tab: string; view: GlobeView };

/**
 * "Where will you fly?" — the globe section below the hero.
 * Desktop: the section pins and each scroll step flies the camera to the next
 * stop. Phones/tablets: the globe sticks at the top while stop cards scroll
 * beneath it. Reduced motion / very short screens: a normal tabbed section.
 */
export function GlobeJourney({ destinations, tours }: { destinations: Destination[]; tours: JourneyTour[] }) {
  const steps = useMemo<Step[]>(() => {
    const world = destinations
      .filter((d) => d.scope === "world")
      .map((dest) => {
        const route = ROUTE_DESTINATIONS.findIndex((r) => r.name === dest.name);
        return { dest, route };
      })
      .filter((x) => x.route >= 0)
      .map(({ dest, route }): Step => {
        const r = ROUTE_DESTINATIONS[route];
        // Frame Colombo and the destination together; closer hops zoom in more.
        const home = { lon: 79.86, lat: 6.93 };
        const dist = Math.hypot(r.lon - home.lon, r.lat - home.lat);
        return {
          kind: "world",
          tab: dest.name,
          route,
          dest,
          view: { lon: (r.lon + home.lon) / 2, lat: (r.lat + home.lat) / 2, zoom: clamp(42 / (dist + 14), 1.05, 2.4) },
        };
      });
    return [{ kind: "lanka", tab: "Sri Lanka", view: SRI_LANKA_VIEW }, ...world, { kind: "overview", tab: "All routes", view: OVERVIEW_VIEW }];
  }, [destinations]);

  const [step, setStep] = useState(0);
  // Pin + scroll-driven stepping on large screens without reduced motion.
  const pinned = useMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
  // Phones / tablets (tall enough): the globe sticks at the top and the stop
  // cards scroll beneath it — each card that reaches the reading line flies
  // the camera to its stop.
  const scrollyMq = useMedia("(max-width: 1023.98px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)");
  const scrolly = scrollyMq && !pinned;
  const outerRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const n = steps.length;

  useEffect(() => {
    if (!scrolly) return;
    const cards = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    // Active stop = the last card whose top has crossed a reading line ~65% down
    // the screen (just below the sticky globe). Robust to fast flings.
    return onScroll(() => {
      const line = window.innerHeight * 0.65;
      let i = 0;
      cards.forEach((c, k) => c.getBoundingClientRect().top <= line && (i = k));
      setStep(i);
    });
  }, [scrolly, n]);

  // Keep the active tab in view inside the horizontally scrolling tab strip.
  useEffect(() => {
    const strip = tabsRef.current;
    const btn = strip?.children[step] as HTMLElement | undefined;
    if (!strip || !btn || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({ left: btn.offsetLeft - (strip.clientWidth - btn.offsetWidth) / 2, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [step]);

  useEffect(() => {
    if (!pinned) return;
    const outer = outerRef.current!;
    return onScroll(() => {
      const r = outer.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - window.innerHeight));
      setStep(Math.min(n - 1, Math.floor(p * n * 0.9999)));
    });
  }, [pinned, n]);

  // Card swap animation.
  useEffect(() => {
    if (reducedMotion()) return;
    cardRef.current?.animate([{ opacity: 0, translate: "0 18px" }, { opacity: 1, translate: "0 0" }], { duration: 600, easing: EASE });
  }, [step]);

  const go = useCallback(
    (i: number) => {
      if (scrolly) {
        // Bring that stop's card up to just below the (stuck) globe.
        const card = listRef.current?.children[i] as HTMLElement | undefined;
        const sticky = stickyRef.current;
        if (!card || !sticky) return;
        setStep(i);
        const stuckBottom = parseFloat(getComputedStyle(sticky).top) + sticky.offsetHeight;
        window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - stuckBottom - 12, behavior: "smooth" });
        return;
      }
      if (!pinned) {
        setStep(i);
        return;
      }
      // Scroll to the middle of that step's band so the pin stays consistent.
      const outer = outerRef.current!;
      const top = outer.getBoundingClientRect().top + window.scrollY;
      const band = (outer.offsetHeight - window.innerHeight) / n;
      window.scrollTo({ top: top + band * (i + 0.5), behavior: "smooth" });
    },
    [pinned, scrolly, n],
  );

  const onSelectRoute = useCallback(
    (routeIndex: number) => {
      const i = steps.findIndex((s) => s.kind === "world" && s.route === routeIndex);
      if (i >= 0) go(i);
    },
    [steps, go],
  );

  const cur = steps[step];
  const active = cur.kind === "world" ? cur.route : cur.kind === "overview" ? "all" : null;
  const island = useMemo(() => tours.map((t) => t.stops), [tours]);

  const tabs = (
    <div
      ref={tabsRef}
      role={scrolly ? "group" : "tablist"}
      aria-label="Destinations"
      className="no-scrollbar relative -mx-[clamp(20px,4vw,56px)] flex w-[calc(100%+2*clamp(20px,4vw,56px))] gap-1.5 overflow-x-auto px-[clamp(20px,4vw,56px)] min-[1024px]:mx-0 min-[1024px]:w-auto min-[1024px]:flex-wrap min-[1024px]:px-0"
    >
      {steps.map((s, i) => (
        <button
          key={s.tab}
          type="button"
          role={scrolly ? undefined : "tab"}
          aria-selected={scrolly ? undefined : i === step}
          aria-current={scrolly && i === step ? "step" : undefined}
          onClick={() => go(i)}
          className={`flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors ${
            i === step ? "border-lime bg-lime text-forest" : "border-ivory/20 text-ivory/80 hover:border-ivory/50"
          }`}
        >
          <span className="font-mono text-[10px] opacity-70">{pad2(i + 1)}</span>
          {s.tab}
        </button>
      ))}
    </div>
  );

  const renderCard = (cur: Step, step: number) => (
    <>
      {cur.kind === "lanka" && (
        <>
          <span className="font-mono text-[11px] font-medium tracking-[.22em] text-lime">STOP 01 · HOME BASE · CMB</span>
          <h3 className="m-0 font-serif text-[clamp(40px,4vw,64px)] font-normal leading-none">
            Sri <em className="italic text-lime">Lanka.</em>
          </h3>
          <p className="m-0 max-w-[44ch] leading-[1.6] text-ivory/80">
            Where every Greenway route begins. Five signature journeys cross the island — the lines on the map are your options.
          </p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {tours.map((t, i) => (
              <li key={t.slug}>
                <Link
                  href={`/tours/${t.slug}`}
                  data-route={t.code}
                  className="group flex items-center gap-3 rounded-xl border border-ivory/10 px-3.5 py-2 transition-colors hover:border-lime/50 hover:bg-ivory/[.04]"
                >
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ["#B7DF62", "#F2A541", "#7CC4C0", "#F7F7F2", "#E39A62"][i % 5] }} />
                  <span className="font-mono text-[11px] text-lime">{t.code}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t.title}</span>
                  <span className="font-mono text-[11px] text-ivory/60">{pad2(t.days)}D</span>
                  <Icon name="arrow_forward" className="text-lg opacity-60 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
          {/* Region shortcuts: hidden on short pinned screens so the card always fits. */}
          <div className="flex flex-wrap gap-1.5 min-[1024px]:[@media(max-height:980px)]:hidden">
            {REGION_LINKS.map((r) => (
              <Link key={r} href={`/tours?region=${encodeURIComponent(r)}`} className="rounded-full border border-ivory/15 px-3 py-1.5 font-mono text-[10.5px] tracking-[.12em] text-ivory/75 hover:border-lime hover:text-lime">
                {r.toUpperCase()}
              </Link>
            ))}
          </div>
        </>
      )}

      {cur.kind === "world" && (
        <>
          <span className="font-mono text-[11px] font-medium tracking-[.22em] text-lime">
            STOP {pad2(step + 1)} · CMB → {ROUTE_DESTINATIONS[cur.route].code}
          </span>
          <div className="relative h-[clamp(120px,16vh,170px)] overflow-hidden rounded-2xl">
            <Photo image={cur.dest.image} tone="light" sizes="400px" tagClassName="left-3 bottom-3" />
          </div>
          <h3 className="m-0 font-serif text-[clamp(40px,4vw,64px)] font-normal leading-none">{cur.dest.name}</h3>
          <p className="m-0 max-w-[44ch] leading-[1.6] text-ivory/80">{WORLD[cur.dest.name]?.blurb}</p>
          <dl className="m-0 grid grid-cols-2 gap-3 border-t border-ivory/12 pt-4">
            <div className="flex flex-col gap-1.5">
              <dt className="font-mono text-[9.5px] tracking-[.2em] text-ivory/55">FLIGHT FROM CMB</dt>
              <dd className="m-0 font-mono text-[13px] font-semibold">{WORLD[cur.dest.name]?.flight ?? "—"}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="font-mono text-[9.5px] tracking-[.2em] text-ivory/55">BEST TIME</dt>
              <dd className="m-0 font-mono text-[13px] font-semibold">{cur.dest.bestTime}</dd>
            </div>
          </dl>
          <Link
            href={`/plan-your-trip?dest=${encodeURIComponent(WORLD[cur.dest.name]?.plan ?? cur.dest.name)}`}
            data-route={`CMB → ${ROUTE_DESTINATIONS[cur.route].code}`}
            data-magnetic
            className="cta inline-flex h-[52px] items-center gap-3 self-start rounded-full bg-lime px-6 text-[15px] font-bold text-forest"
          >
            Plan a trip to {cur.dest.name}
            <CtaGlyph />
          </Link>
        </>
      )}

      {cur.kind === "overview" && (
        <>
          <span className="font-mono text-[11px] font-medium tracking-[.22em] text-lime">FINAL STOP · ALL ROUTES</span>
          <h3 className="m-0 font-serif text-[clamp(40px,4vw,64px)] font-normal leading-none">
            Sri Lanka, <em className="italic text-lime">and the world beyond.</em>
          </h3>
          <p className="m-0 max-w-[44ch] leading-[1.6] text-ivory/80">
            Island journeys for visitors — and flights, hotels, transfers and visas for Sri Lankans heading out. One team, one booking.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/plan-your-trip" data-route="CMB → YOUR TRIP" data-magnetic className="cta inline-flex h-[52px] items-center gap-3 rounded-full bg-lime px-6 text-[15px] font-bold text-forest">
              Plan your route
              <CtaGlyph />
            </Link>
            <Link href="/tours" data-route="CMB → ALL TOURS" className="inline-flex h-[52px] items-center rounded-full border border-ivory/30 px-6 text-[15px] font-semibold">
              Browse tours
            </Link>
          </div>
        </>
      )}
    </>
  );

  const card = (
    <div ref={cardRef} role="tabpanel" aria-live="polite" className="flex flex-col gap-5">
      {renderCard(cur, step)}
    </div>
  );

  const globe = (
    <JourneyGlobe
      view={cur.view}
      routes={ROUTE_DESTINATIONS as unknown as { code: string; lon: number; lat: number }[]}
      active={active}
      island={island}
      onSelect={onSelectRoute}
      label={`Globe showing ${cur.tab === "All routes" ? "all flight routes from Colombo" : cur.tab === "Sri Lanka" ? "Sri Lanka with the five tour routes" : `the route from Colombo to ${cur.tab}`}`}
    />
  );

  const header = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3.5 font-mono text-xs font-medium uppercase leading-none tracking-[.22em] text-ivory/75">
        <Icon name="flight_takeoff" className="text-base text-lime" />
        Route map
      </div>
      <h2 id="journey-title" className="m-0 font-serif text-[clamp(40px,4.6vw,72px)] font-normal leading-none tracking-[-.02em]">
        Where will <em className="italic text-lime">you fly?</em>
      </h2>
    </div>
  );

  return (
    <section
      ref={outerRef}
      id="destinations"
      data-fp
      aria-labelledby="journey-title"
      className="relative scroll-mt-0 bg-night text-ivory"
      style={pinned ? { height: `${n * 80 + 100}vh` } : undefined}
    >
      <div aria-hidden="true" className="stars absolute inset-0 opacity-[.18]" />
      {pinned ? (
        <div className="sticky top-0 flex h-screen items-center overflow-hidden px-[clamp(20px,4vw,56px)] pt-[88px]">
          <div className="site-container grid w-full grid-cols-[minmax(0,1.25fr)_minmax(340px,1fr)] items-center gap-[clamp(24px,4vw,64px)]">
            {/* Left: globe with the destination tabs beneath it. */}
            <div className="flex min-w-0 flex-col items-center gap-4">
              <div className="relative aspect-square h-[calc(100vh-220px)] max-h-[720px] max-w-full" data-cursor="View">
                {globe}
              </div>
              <div className="flex w-full flex-col items-center gap-3">
                <div className="[&_[role=tablist]]:justify-center">{tabs}</div>
                <span className="font-mono text-[10px] tracking-[.18em] text-ivory/55">
                  {pad2(step + 1)} / {pad2(n)} · SCROLL TO FLY · OR TAP A DESTINATION
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-6">
              {header}
              {card}
            </div>
          </div>
        </div>
      ) : scrolly ? (
        <div className="relative px-[clamp(20px,4vw,56px)] pb-[clamp(56px,8vw,96px)] pt-[clamp(64px,9vw,110px)]">
          {/* Above the sticky block so its top cover never paints over the heading. */}
          <div className="relative z-[4]">{header}</div>
          {/* Sticky globe + tab strip; the cards below scroll underneath. */}
          <div ref={stickyRef} className="sticky top-[84px] z-[3] -mx-[clamp(20px,4vw,56px)] mt-6 flex flex-col items-center gap-3 bg-night px-[clamp(20px,4vw,56px)] pb-3 before:absolute before:inset-x-0 before:bottom-full before:h-[84px] before:bg-night">
            <div className="relative aspect-square h-[clamp(220px,40svh,440px)] max-w-full">{globe}</div>
            {tabs}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full h-12 bg-[linear-gradient(#0B1A15,rgba(11,26,21,0))]" />
          </div>
          <div ref={listRef} className="relative flex flex-col gap-[22svh] pb-[8svh] pt-10">
            {steps.map((s, i) => (
              <article
                key={s.tab}
                data-step={i}
                aria-current={i === step ? "step" : undefined}
                className="flex flex-col gap-5 transition-opacity duration-500"
                style={{ opacity: i === step ? 1 : 0.32 }}
              >
                {renderCard(s, i)}
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative flex flex-col gap-7 px-[clamp(20px,4vw,56px)] pb-[clamp(56px,8vw,96px)] pt-[clamp(64px,9vw,110px)]">
          {header}
          {tabs}
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">{globe}</div>
          {card}
        </div>
      )}
    </section>
  );
}
