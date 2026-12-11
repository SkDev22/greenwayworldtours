import Link from "next/link";
import type { Tour } from "@/content/types";
import { tripLength } from "@/lib/site";
import { Photo } from "@/components/ui/Photo";
import { Icon } from "@/components/ui/Icon";

export const formatFare = (tour: Pick<Tour, "priceFrom">) =>
  tour.priceFrom ? `From USD ${tour.priceFrom.toLocaleString("en-US")}` : "From USD —";

const mono9 = "font-mono text-[9.5px] font-medium leading-none tracking-[.2em] text-muted";

/**
 * Sri Lanka tour card styled as a "Journey Pass" — a ticket for a road trip
 * around the island (no flight involved: tours start where visitors land, at
 * CMB). On hover/focus the card lifts, the photo zooms and the stub tears away
 * slightly along the perforation. Stacks vertically below 700px.
 */
export function JourneyPassCard({
  tour,
  variant = "home",
  priority = false,
}: {
  tour: Tour;
  variant?: "home" | "list";
  priority?: boolean;
}) {
  const list = variant === "list";
  const Heading = list ? "h2" : "h3";
  return (
    <Link
      href={`/tours/${tour.slug}`}
      data-cursor="View"
      data-route={`${tour.from.code} → ${tour.to.code}`}
      aria-label={`${tour.title}, ${tour.days} days, ${tour.className}. View tour`}
      className="group flex flex-col text-forest drop-shadow-[0_10px_18px_rgba(23,53,45,.07)] transition-[transform,filter] duration-[600ms] ease-out-expo hover:-translate-y-2.5 hover:drop-shadow-[0_30px_40px_rgba(23,53,45,.2)] focus-visible:-translate-y-2.5 min-[700px]:flex-row"
    >
      <div className="flex min-w-0 flex-auto flex-col overflow-hidden rounded-[22px] bg-paper">
        <div className="flex items-center justify-between gap-3 bg-forest px-5 py-3 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-ivory">
          <span className="whitespace-nowrap">
            <span className="max-[379px]:hidden">GREENWAY · </span>JOURNEY PASS
          </span>
          <span className="whitespace-nowrap text-lime">{tour.code}</span>
        </div>
        <div className={`relative overflow-hidden ${list ? "h-[200px]" : "h-[210px]"}`}>
          <Photo
            image={tour.gallery[0]}
            sizes="(max-width: 700px) 100vw, 600px"
            priority={priority}
            className="transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.09]"
          />
        </div>
        <div className={`flex flex-col px-6 pb-6 pt-[22px] ${list ? "gap-4" : "gap-[18px]"}`}>
          <div className="flex items-center gap-3.5">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">START</span>
              <span className="font-sans text-[30px] font-extrabold leading-none tracking-[.02em]">{tour.from.code}</span>
              <span className="text-xs text-muted">{tour.from.name}</span>
            </div>
            <div aria-hidden="true" className="flex flex-1 items-center gap-2 text-teal">
              <span className="flex-1 border-t-[1.5px] border-dashed border-current opacity-50" />
              <Icon name="airport_shuttle" className="text-[22px]" />
              <span className="flex-1 border-t-[1.5px] border-dashed border-current opacity-50" />
            </div>
            <div className="flex flex-col items-end gap-1 text-right">
              <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">FINISH</span>
              <span className="font-sans text-[30px] font-extrabold leading-none tracking-[.02em]">{tour.to.code}</span>
              <span className="text-xs text-muted">{tour.to.name}</span>
            </div>
          </div>
          <Heading className="m-0 font-serif text-[30px] font-normal leading-[1.05] text-balance">{tour.title}</Heading>
          {list && <p className="m-0 text-sm leading-[1.55] text-muted">{tour.summary}</p>}
          <div className="grid grid-cols-3 gap-3 border-t border-forest/12 pt-4">
            {[
              ["DURATION", tripLength(tour.days, tour.nights)],
              ["CLASS", tour.className],
              ["STOPS", tour.via],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1.5">
                <span className={mono9}>{k}</span>
                <span className="font-mono text-[13px] font-semibold leading-tight">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="relative flex flex-none flex-row justify-between gap-[18px] rounded-[22px] border-t-2 border-dashed border-forest/28 bg-paper p-[22px] transition-transform duration-[600ms] ease-out-expo [transform-origin:50%_0] group-hover:translate-y-2.5 group-hover:-rotate-[1.2deg] min-[700px]:w-[190px] min-[700px]:flex-col min-[700px]:border-l-2 min-[700px]:border-t-0 min-[700px]:[transform-origin:0_50%] min-[700px]:group-hover:translate-x-3 min-[700px]:group-hover:translate-y-0 min-[700px]:group-hover:rotate-2">
        <div className="flex min-w-0 flex-col gap-2">
          <span className={mono9}>FARE · PER PERSON</span>
          <span className="font-serif text-[32px] leading-none">{formatFare(tour)}</span>
          <span className="font-mono text-[11px] font-medium leading-snug text-muted">
            {list ? tour.regions.slice(0, 3).join(" · ").toUpperCase() : `${tour.code} · ${tour.from.code}→${tour.to.code}`}
          </span>
        </div>
        <div aria-hidden="true" className="barcode h-10 w-16 rounded-[2px] opacity-85 min-[700px]:h-[54px] min-[700px]:w-full max-[459px]:hidden" />
        <span className="inline-flex h-11 shrink-0 items-center justify-between gap-2 self-end whitespace-nowrap rounded-full bg-forest px-4 text-[13px] font-bold text-ivory min-[700px]:self-stretch">
          View tour
          <Icon name="arrow_forward" className="text-lg" />
        </span>
      </div>
    </Link>
  );
}
