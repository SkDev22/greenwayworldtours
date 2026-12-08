"use client";

import Link from "next/link";
import { useState } from "react";
import { TOUR_CATEGORIES, type Tour } from "@/content/types";
import { BoardingPassCard } from "@/components/tours/BoardingPassCard";
import { LENGTHS, chipClass, matchesLength, type CategoryFilter, type LengthFilter } from "@/components/tours/filters";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Cta } from "@/components/ui/Cta";
import { Icon } from "@/components/ui/Icon";

export function FeaturedTours({ tours }: { tours: Tour[] }) {
  const [cat, setCat] = useState<CategoryFilter>("All");
  const [len, setLen] = useState<LengthFilter>("Any length");
  const list = tours.filter((t) => (cat === "All" || t.category === cat) && matchesLength(t, len));

  return (
    <section data-fp aria-labelledby="featured-title" className="relative px-[clamp(20px,4vw,56px)] py-[clamp(80px,9vw,140px)]">
      <div className="site-container flex flex-col gap-9">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-[22px]">
            <Eyebrow no="03">Departures</Eyebrow>
            <h2 id="featured-title" data-reveal className="m-0 font-serif text-[clamp(40px,5vw,80px)] font-normal leading-none tracking-[-.02em]">
              Featured <em className="italic text-teal">tours.</em>
            </h2>
          </div>
          <Link href="/tours" data-route="CMB → ALL TOURS" className="inline-flex items-center gap-2.5 border-b-[1.5px] border-forest py-2.5 font-bold">
            View all tours <Icon name="arrow_forward" className="text-xl" />
          </Link>
        </div>

        <div role="toolbar" aria-label="Filter tours" className="no-scrollbar -mx-[clamp(20px,4vw,56px)] flex items-center gap-2 overflow-x-auto px-[clamp(20px,4vw,56px)] min-[768px]:mx-0 min-[768px]:flex-wrap min-[768px]:overflow-visible min-[768px]:px-0">
          {(["All", ...TOUR_CATEGORIES] as CategoryFilter[]).map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className={`${chipClass(cat === c)} shrink-0 whitespace-nowrap px-[18px]`}>
              {c}
            </button>
          ))}
          <span aria-hidden="true" className="mx-2 h-6 w-px shrink-0 bg-forest/20" />
          {LENGTHS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLen(l)}
              aria-pressed={len === l}
              className={`${chipClass(len === l)} shrink-0 whitespace-nowrap px-4 font-mono text-xs! font-medium! tracking-[.08em]`}
            >
              {(l === "Any length" ? "Any" : l).toUpperCase()}
            </button>
          ))}
        </div>

        <p className="sr-only" aria-live="polite">
          {list.length} {list.length === 1 ? "tour" : "tours"} shown
        </p>

        {list.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-[28px] border-[1.5px] border-dashed border-forest/25 px-6 py-[72px] text-center">
            <Icon name="flight" className="rotate-45 text-[44px] text-teal" />
            <h3 className="m-0 font-serif text-4xl font-normal leading-[1.1]">No flights on this route yet.</h3>
            <p className="m-0 max-w-[42ch] leading-[1.6] text-muted">Try a different category or length — or let us build this journey for you.</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCat("All");
                  setLen("Any length");
                }}
                className="h-[46px] rounded-full border border-forest bg-transparent px-5 font-bold"
              >
                Clear filters
              </button>
              <Link href="/plan-your-trip" className="inline-flex h-[46px] items-center rounded-full bg-lime px-5 font-bold">
                Plan a tailor-made trip
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,600px),1fr))] gap-7">
          {list.map((t) => (
            <BoardingPassCard key={t.slug} tour={t} />
          ))}
          <div className="relative flex min-h-80 flex-col justify-between gap-7 overflow-hidden rounded-[22px] bg-forest p-[clamp(28px,3vw,44px)] text-ivory">
            <svg aria-hidden="true" viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute -right-5 top-5 h-[70%] w-[70%] opacity-50">
              <path d="M0 190 C 100 180, 160 80, 300 10" fill="none" stroke="#B7DF62" strokeWidth="1.4" strokeDasharray="4 7" />
            </svg>
            <span className="relative font-mono text-[10px] font-medium leading-none tracking-[.22em] text-lime">GW ··· · CHARTER · ANY → ANY</span>
            <div className="relative flex flex-col gap-3.5">
              <h3 className="m-0 font-serif text-[clamp(34px,3vw,46px)] font-normal leading-[1.02]">
                Can&apos;t find your route? <em className="italic text-lime">We&apos;ll chart one.</em>
              </h3>
              <p className="m-0 max-w-[40ch] leading-[1.6] text-ivory/80">
                Tell us where, when and how you like to travel — we&apos;ll design a tailor-made journey around you.
              </p>
            </div>
            <Cta href="/plan-your-trip" size="md" className="relative self-start">
              Plan a tailor-made trip
            </Cta>
          </div>
        </div>
      </div>
    </section>
  );
}
