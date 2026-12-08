"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { CtaGlyph } from "@/components/ui/Cta";

const DESTINATIONS = ["Sri Lanka — all regions", "Maldives", "India", "Dubai", "Thailand", "Singapore"] as const;
const STYLES = ["Any style", "Culture", "Nature & Wildlife", "Beach", "Spiritual", "Romantic", "Adventure"] as const;

/** Trip style → tour category filter on /tours. */
const STYLE_TO_CATEGORY: Partial<Record<(typeof STYLES)[number], string>> = {
  Culture: "Culture",
  "Nature & Wildlife": "Nature",
  Spiritual: "Spiritual",
  Romantic: "Romantic",
  Beach: "Romantic",
  Adventure: "Nature",
};

const field = "flex flex-col gap-2 rounded-[18px] bg-night/40 px-[18px] py-3.5";
const fieldLabel = "flex items-center gap-1.5 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-lime";
const control = "min-w-0 border-0 bg-transparent p-0 text-[17px] font-semibold text-ivory outline-none";

/**
 * Flight-search style trip finder. Sri Lanka searches go to the filtered tour
 * list; other destinations open the trip planner pre-filled.
 */
export function QuickSearch() {
  const router = useRouter();
  const [trav, setTrav] = useState(2);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const dest = String(data.get("dest"));
    const style = String(data.get("style")) as (typeof STYLES)[number];
    const when = String(data.get("when") ?? "").slice(0, 40);
    if (dest.startsWith("Sri Lanka")) {
      const cat = STYLE_TO_CATEGORY[style];
      router.push(cat ? `/tours?cat=${encodeURIComponent(cat)}` : "/tours");
    } else {
      const q = new URLSearchParams({ dest, adults: String(trav) });
      if (when) q.set("when", when);
      router.push(`/plan-your-trip?${q}`);
    }
  }

  return (
    <form
      data-reveal="600"
      onSubmit={onSubmit}
      aria-label="Quick trip search"
      className="relative z-[3] mx-auto mt-[clamp(8px,2vh,24px)] flex max-w-[1360px] flex-wrap gap-1.5 rounded-[26px] border border-ivory/16 bg-ivory/[.07] p-2 backdrop-blur-[18px]"
    >
      <label className={`${field} flex-[1_1_200px]`}>
        <span className={fieldLabel}>
          <Icon name="flight_takeoff" className="text-sm" />
          DESTINATION
        </span>
        <select name="dest" className={`${control} cursor-pointer appearance-none`}>
          {DESTINATIONS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <label className={`${field} flex-[1_1_180px]`}>
        <span className={fieldLabel}>
          <Icon name="calendar_month" className="text-sm" />
          TRAVEL DATES
        </span>
        <input name="when" type="text" maxLength={40} placeholder="Feb 2027 · flexible" className={`${control} placeholder:text-ivory/50`} />
      </label>
      <div className={`${field} flex-[1_1_170px]`}>
        <span id="trav-label" className={fieldLabel}>
          <Icon name="person" className="text-sm" />
          TRAVELLERS
        </span>
        <div role="group" aria-labelledby="trav-label" className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTrav((t) => Math.max(1, t - 1))}
            aria-label="Fewer travellers"
            className="grid h-[26px] w-[26px] place-items-center rounded-full border border-ivory/30 p-0 text-ivory"
          >
            <Icon name="remove" className="text-base" />
          </button>
          <span aria-live="polite" className="min-w-[90px] text-center text-[17px] font-semibold text-ivory">
            {trav} traveller{trav > 1 ? "s" : ""}
          </span>
          <button
            type="button"
            onClick={() => setTrav((t) => Math.min(20, t + 1))}
            aria-label="More travellers"
            className="grid h-[26px] w-[26px] place-items-center rounded-full border border-ivory/30 p-0 text-ivory"
          >
            <Icon name="add" className="text-base" />
          </button>
        </div>
      </div>
      <label className={`${field} flex-[1_1_180px]`}>
        <span className={fieldLabel}>
          <Icon name="tune" className="text-sm" />
          TRIP STYLE
        </span>
        <select name="style" className={`${control} cursor-pointer appearance-none`}>
          {STYLES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        data-magnetic
        className="cta inline-flex min-h-16 max-w-full flex-[1_1_auto] items-center justify-center gap-3 rounded-[18px] border-0 bg-lime px-[30px] text-base font-bold text-forest"
      >
        Search tours
        <CtaGlyph icon="search" />
      </button>
    </form>
  );
}
