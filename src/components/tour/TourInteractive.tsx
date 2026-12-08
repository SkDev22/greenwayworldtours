"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HOTEL_CLASSES, type Faq, type HotelClass, type ImageRef, type Stay } from "@/content/types";
import { pad2, whatsappHref } from "@/lib/site";
import { Photo, resolveImage } from "@/components/ui/Photo";
import { Icon } from "@/components/ui/Icon";
import { CtaGlyph } from "@/components/ui/Cta";

/* ------------------------------------------------------------ Hero gallery */

/** Full-bleed hero photos that cross-fade every 6s, with thumbnail tabs. */
export function HeroGallery({ shots }: { shots: ImageRef[] }) {
  const [shot, setShot] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto || shots.length < 2) return;
    const t = setInterval(() => setShot((s) => (s + 1) % shots.length), 6000);
    return () => clearInterval(t);
  }, [auto, shots.length]);

  return (
    <>
      {shots.map((g, i) => (
        <div
          key={g.slot}
          aria-hidden={i !== shot}
          className="absolute inset-0 transition-[opacity,transform] duration-[1000ms,6000ms] ease-out-expo"
          style={{ opacity: i === shot ? 1 : 0, transform: i === shot ? "scale(1.06)" : "scale(1)" }}
        >
          <Photo image={g} tone="light" showTag={false} priority={i === 0} sizes="(orientation: portrait) 134vh, 100vw" />
        </div>
      ))}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,26,21,.55)_0%,rgba(11,26,21,0)_30%,rgba(11,26,21,.25)_55%,rgba(11,26,21,.92)_100%)]"
      />
      {/* Extra shade behind the title block so it stays readable on busy photos. */}
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,26,21,.6)_0%,rgba(11,26,21,.25)_45%,rgba(11,26,21,0)_70%)]" />
      {shots[shot] && !resolveImage(shots[shot]) && (
        <span className="absolute right-[clamp(20px,4vw,56px)] top-[120px] rounded-lg bg-night/55 px-[11px] py-[7px] font-mono text-[10px] font-medium leading-none tracking-[.16em]">
          PHOTO · {shots[shot].label.toUpperCase()}
        </span>
      )}
      <ThumbsPortal shots={shots} shot={shot} onPick={(i) => { setAuto(false); setShot(i); }} />
    </>
  );
}

/** Thumbnails are positioned by the hero layout via a slot element. */
function ThumbsPortal({ shots, shot, onPick }: { shots: ImageRef[]; shot: number; onPick: (i: number) => void }) {
  return (
    <div className="absolute bottom-[clamp(32px,5vw,56px)] right-[clamp(20px,4vw,56px)] z-[2] min-[1100px]:bottom-[120px] flex flex-col items-end gap-3 max-[860px]:hidden">
      <span className="font-mono text-[11px] font-medium leading-none tracking-[.18em] text-ivory/80">
        {pad2(shot + 1)} / {pad2(shots.length)} · GALLERY
      </span>
      <div role="tablist" aria-label="Tour photos" className="flex gap-2">
        {shots.map((g, i) => (
          <button
            key={g.slot}
            type="button"
            role="tab"
            aria-selected={i === shot}
            aria-label={g.label}
            onClick={() => onPick(i)}
            data-cursor="View"
            className="relative h-[clamp(60px,6.4vw,96px)] w-[clamp(48px,5vw,76px)] overflow-hidden rounded-xl border-2 p-0 transition-[transform,border-color] duration-400 ease-out-expo"
            style={{ borderColor: i === shot ? "#B7DF62" : "rgba(247,247,242,.35)", transform: i === shot ? "translateY(-8px)" : "none" }}
          >
            <Photo image={g} tone="light" showTag={false} sizes="80px" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- Accommodation */

const STARS: Record<HotelClass, string> = { Comfort: "★★★", Superior: "★★★★", Luxury: "★★★★★" };
const HOTEL_TINTS = [
  ["#C9D8B4", "#5E7A55"],
  ["#E2B67B", "#8A6A43"],
  ["#8DB3B0", "#1F6F78"],
];

export function Accommodation({ stays }: { stays: Stay[] }) {
  const [cls, setCls] = useState<HotelClass>("Superior");
  return (
    <>
      <div role="tablist" aria-label="Hotel class" className="flex gap-1 rounded-full bg-sage p-1">
        {HOTEL_CLASSES.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={cls === c}
            onClick={() => setCls(c)}
            className={`h-[38px] rounded-full border-0 px-4 text-[13px] font-bold transition-all duration-300 ${
              cls === c ? "bg-forest text-ivory shadow-[0_6px_14px_rgba(23,53,45,.2)]" : "bg-transparent text-forest"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={`${cls} hotels`} className="grid grid-cols-2 gap-3 [grid-column:1/-1] min-[640px]:grid-cols-[repeat(auto-fit,minmax(200px,1fr))] min-[640px]:gap-4">
        {stays.map((s, i) => {
          const [c1, c2] = HOTEL_TINTS[i % 3];
          const n = (i % 3) + 1;
          return (
            <div key={s.where + i} className="overflow-hidden rounded-[22px] border border-forest/10 bg-paper">
              <div className="relative h-[100px] min-[640px]:h-[150px]">
                <Photo
                  image={{ slot: `hotels/${cls.toLowerCase()}-${n}`, label: "Hotel", alt: `${cls} hotel in ${s.where}`, c1, c2 }}
                  sizes="300px"
                  tagClassName="left-3 bottom-3"
                />
              </div>
              <div className="flex flex-col gap-1.5 p-3.5 min-[640px]:p-[18px]">
                <span className="font-mono text-[10px] font-medium leading-snug tracking-[.14em] text-teal min-[640px]:tracking-[.18em]">
                  {s.where.toUpperCase()} · {s.nights} NIGHT{s.nights > 1 ? "S" : ""}
                </span>
                <span className="font-serif text-xl leading-[1.1] min-[640px]:text-2xl">{cls} hotel TBC</span>
                <span className="text-[13px] text-muted">{STARS[cls]}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------- FAQ */

export function FaqList({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="flex flex-col border-t border-forest/16">
      {faqs.map((f, i) => {
        const on = open === i;
        return (
          <div key={f.q} className="border-b border-forest/16">
            <h3 className="m-0">
              <button
                type="button"
                onClick={() => setOpen(on ? null : i)}
                aria-expanded={on}
                aria-controls={`faq-${i}`}
                id={`faq-q-${i}`}
                className="flex w-full items-center justify-between gap-4 border-0 bg-transparent py-[22px] text-left font-serif text-[clamp(22px,2vw,28px)] font-normal leading-[1.2] text-forest"
              >
                {f.q}
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-forest/20 transition-all duration-400"
                  style={{ background: on ? "#17352D" : "transparent", color: on ? "#F7F7F2" : "#17352D" }}
                >
                  <span className="transition-transform duration-400 ease-out-expo" style={{ transform: on ? "rotate(45deg)" : "none" }}>
                    <Icon name="add" className="text-xl" />
                  </span>
                </span>
              </button>
            </h3>
            <div
              id={`faq-${i}`}
              role="region"
              aria-labelledby={`faq-q-${i}`}
              className="grid transition-[grid-template-rows] duration-500 ease-out-expo"
              style={{ gridTemplateRows: on ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden" inert={!on}>
                <p className="m-0 pb-6 pr-14 text-base leading-[1.65] text-muted">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------- Booking panel */

export function BookingPanel({
  slug,
  code,
  title,
  fare,
  whatsapp,
}: {
  slug: string;
  code: string;
  title: string;
  fare: string;
  whatsapp: string;
}) {
  const [date, setDate] = useState("");
  const [trav, setTrav] = useState(2);
  const q = new URLSearchParams({ tour: slug, adults: String(trav) });
  if (date) q.set("date", date);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="overflow-hidden rounded-[26px] bg-paper shadow-[0_30px_70px_rgba(23,53,45,.18)]">
      <div className="flex justify-between bg-forest px-[22px] py-3.5 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-ivory">
        <span>RESERVATION</span>
        <span className="text-lime">{code}</span>
      </div>
      <div className="flex flex-col gap-1.5 px-6 pb-5 pt-6">
        <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">STARTING FROM · PER PERSON</span>
        <span className="font-serif text-[44px] leading-none">{fare.replace("From ", "")}</span>
        <span className="text-[13px] text-muted">Final fare depends on dates, group size &amp; hotel class.</span>
      </div>
      <div className="relative mx-4 border-t-2 border-dashed border-forest/20" aria-hidden="true">
        <span className="absolute -left-[30px] -top-[13px] h-6 w-6 rounded-full bg-ivory" />
        <span className="absolute -right-[30px] -top-[13px] h-6 w-6 rounded-full bg-ivory" />
      </div>
      <div className="flex flex-col gap-[18px] px-6 pb-6 pt-5">
        <label className="group relative flex flex-col gap-2">
          <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">TRAVEL DATE</span>
          <input
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="peer border-0 border-b border-forest/25 bg-transparent py-2.5 text-base font-semibold text-forest outline-none"
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-teal transition-transform duration-[600ms] ease-out-expo peer-focus:scale-x-100" />
        </label>
        <div className="flex items-center justify-between">
          <span className="flex flex-col gap-1.5">
            <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">TRAVELLERS</span>
            <span aria-live="polite" className="font-bold">
              {trav} adult{trav > 1 ? "s" : ""}
            </span>
          </span>
          <span className="flex gap-2">
            <button type="button" onClick={() => setTrav((t) => Math.max(1, t - 1))} aria-label="Fewer travellers" className="grid h-10 w-10 place-items-center rounded-full border border-forest/25">
              <Icon name="remove" className="text-lg" />
            </button>
            <button type="button" onClick={() => setTrav((t) => Math.min(20, t + 1))} aria-label="More travellers" className="grid h-10 w-10 place-items-center rounded-full border border-forest/25">
              <Icon name="add" className="text-lg" />
            </button>
          </span>
        </div>
        <Link
          href={`/plan-your-trip?${q}`}
          data-route={`${code} · ENQUIRY`}
          data-magnetic
          className="cta flex h-[58px] items-center justify-center gap-3 rounded-full bg-lime text-base font-extrabold text-forest"
        >
          Enquire Now
          <CtaGlyph />
        </Link>
        <a
          href={whatsappHref(whatsapp, `Hi Greenway, I'm interested in the ${title}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[54px] items-center justify-center gap-2.5 rounded-full border border-forest font-bold text-forest"
        >
          <Icon name="chat" className="text-xl" />
          WhatsApp Us
        </a>
        <span className="flex items-center justify-center gap-2 text-center font-mono text-[11px] font-medium leading-snug tracking-[.08em] text-muted">
          <Icon name="verified" className="text-base" />
          No payment now · Reply within 24h
        </span>
      </div>
    </div>
  );
}
