import Link from "next/link";
import type { Destination } from "@/content/types";
import { planHref, type OutboundInfo } from "@/lib/outbound";
import { Photo } from "@/components/ui/Photo";
import { Icon } from "@/components/ui/Icon";

const mono9 = "font-mono text-[9.5px] font-medium leading-none tracking-[.2em] text-muted";

/**
 * Boarding pass for a trip abroad from Sri Lanka (CMB → destination). Same
 * shape as the Journey Pass so both sets read as one family — but this one
 * really involves a flight. Links to the trip planner with the destination set.
 */
export function OutboundPassCard({ dest, abroad }: { dest: Destination; abroad: Record<string, OutboundInfo> }) {
  const o = abroad[dest.name];
  if (!o) return null;
  return (
    <Link
      href={planHref(dest.name, abroad)}
      data-cursor="Plan"
      data-route={`CMB → ${o.code}`}
      aria-label={`${dest.name}: flights from Colombo (${o.flight}), best time ${dest.bestTime}. Plan this trip`}
      className="group flex flex-col text-forest drop-shadow-[0_10px_18px_rgba(23,53,45,.07)] transition-[transform,filter] duration-[600ms] ease-out-expo hover:-translate-y-2.5 hover:drop-shadow-[0_30px_40px_rgba(23,53,45,.2)] focus-visible:-translate-y-2.5 min-[700px]:flex-row"
    >
      <div className="flex min-w-0 flex-auto flex-col overflow-hidden rounded-[22px] bg-paper">
        <div className="flex items-center justify-between gap-3 bg-night px-5 py-3 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-ivory">
          <span className="whitespace-nowrap">
            <span className="max-[379px]:hidden">GREENWAY · </span>BOARDING PASS
          </span>
          <span className="whitespace-nowrap text-amber">FROM SRI LANKA</span>
        </div>
        <div className="relative h-[210px] overflow-hidden">
          <Photo
            image={dest.image}
            sizes="(max-width: 700px) 100vw, 600px"
            className="transition-transform duration-[1100ms] ease-out-expo group-hover:scale-[1.09]"
          />
        </div>
        <div className="flex flex-col gap-[18px] px-6 pb-6 pt-[22px]">
          <div className="flex items-center gap-3.5">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">FROM</span>
              <span className="font-sans text-[30px] font-extrabold leading-none tracking-[.02em]">CMB</span>
              <span className="text-xs text-muted">Colombo</span>
            </div>
            <div aria-hidden="true" className="flex flex-1 items-center gap-2 text-teal">
              <span className="flex-1 border-t-[1.5px] border-dashed border-current opacity-50" />
              <Icon name="flight" className="rotate-90 text-[22px]" />
              <span className="flex-1 border-t-[1.5px] border-dashed border-current opacity-50" />
            </div>
            <div className="flex flex-col items-end gap-1 text-right">
              <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">TO</span>
              <span className="font-sans text-[30px] font-extrabold leading-none tracking-[.02em]">{o.code}</span>
              <span className="text-xs text-muted">{o.city}</span>
            </div>
          </div>
          <h3 className="m-0 font-serif text-[30px] font-normal leading-[1.05] text-balance">{dest.name}</h3>
          <p className="m-0 text-sm leading-[1.55] text-muted">{o.blurb}</p>
          <div className="grid grid-cols-2 gap-3 border-t border-forest/12 pt-4">
            {[
              ["FLIGHT TIME", o.flight],
              ["BEST TIME", dest.bestTime],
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
          <span className={mono9}>WE ARRANGE</span>
          <span className="font-serif text-[clamp(18px,4.6vw,24px)] leading-[1.1]">{o.arrange}</span>
          <span className="font-mono text-[11px] font-medium leading-snug text-muted max-[459px]:hidden">TAILOR-MADE · QUOTE IN 24H</span>
        </div>
        <div aria-hidden="true" className="barcode h-10 w-16 rounded-[2px] opacity-85 min-[700px]:h-[54px] min-[700px]:w-full max-[459px]:hidden" />
        <span className="inline-flex h-11 shrink-0 items-center justify-between gap-2 self-end whitespace-nowrap rounded-full bg-forest px-4 text-[13px] font-bold text-ivory min-[700px]:self-stretch">
          Plan this trip
          <Icon name="arrow_forward" className="text-lg" />
        </span>
      </div>
    </Link>
  );
}
