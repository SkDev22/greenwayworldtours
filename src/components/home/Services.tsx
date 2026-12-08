"use client";

import Link from "next/link";
import { useState } from "react";
import type { Service } from "@/content/types";
import { pad2 } from "@/lib/site";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Icon } from "@/components/ui/Icon";

/**
 * Service cards that flip on hover (desktop) or tap/Enter (everywhere).
 * The back face holds the description and an enquiry link.
 */
export function Services({ services }: { services: Service[] }) {
  const [flip, setFlip] = useState<number | null>(null);

  return (
    <section
      id="services"
      data-fp
      aria-labelledby="services-title"
      className="relative scroll-mt-20 px-[clamp(20px,4vw,56px)] pb-[clamp(80px,9vw,140px)] pt-[clamp(100px,10vw,160px)]"
    >
      <div className="site-container flex flex-col gap-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-[22px]">
            <Eyebrow no="04">Services</Eyebrow>
            <h2 id="services-title" data-reveal className="m-0 max-w-[15ch] font-serif text-[clamp(40px,5vw,80px)] font-normal leading-none tracking-[-.02em]">
              Everything between <em className="italic text-teal">take-off and landing.</em>
            </h2>
          </div>
          <Link href="/plan-your-trip" className="inline-flex items-center gap-2.5 border-b-[1.5px] border-forest py-2.5 font-bold">
            Make an enquiry <Icon name="arrow_forward" className="text-xl" />
          </Link>
        </div>
        <div data-stagger="90" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5">
          {services.map((s, i) => {
            const on = flip === i;
            return (
              <div
                key={s.title}
                onPointerEnter={(e) => e.pointerType === "mouse" && setFlip(i)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setFlip(null)}
                className="h-[240px] rounded-3xl [perspective:1400px] min-[640px]:h-[300px]"
              >
                <div
                  className="relative h-full transition-transform duration-[900ms] ease-out-expo [transform-style:preserve-3d]"
                  style={{ transform: on ? "rotateY(180deg)" : "rotateY(0deg)" }}
                >
                  {/* Front */}
                  <button
                    type="button"
                    onClick={() => setFlip(on ? null : i)}
                    aria-expanded={on}
                    aria-controls={`svc-${i}`}
                    tabIndex={on ? -1 : 0}
                    className="absolute inset-0 flex flex-col justify-between rounded-3xl border border-forest/10 bg-paper p-7 text-left text-forest [backface-visibility:hidden]"
                  >
                    <span className="flex w-full items-start justify-between">
                      <span className="grid h-16 w-16 place-items-center rounded-full bg-sage">
                        <Icon name={s.icon} className="text-[30px]" />
                      </span>
                      <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">SVC · {pad2(i + 1)}</span>
                    </span>
                    <span className="flex flex-col gap-2.5">
                      <h3 className="m-0 font-serif text-[32px] font-normal leading-[1.05]">{s.title}</h3>
                      <span className="flex items-center gap-1.5 font-mono text-[11px] font-medium leading-none tracking-[.14em] text-muted">
                        <Icon name="sync" className="text-[15px]" />
                        FLIP FOR DETAILS
                      </span>
                    </span>
                  </button>
                  {/* Back */}
                  <div
                    id={`svc-${i}`}
                    aria-hidden={!on}
                    className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl bg-forest p-7 text-ivory [backface-visibility:hidden] [transform:rotateY(180deg)]"
                  >
                    <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-lime">
                      SVC · {pad2(i + 1)} · {s.title.toUpperCase()}
                    </span>
                    <p className="m-0 text-[15px] leading-[1.55] text-pretty min-[640px]:text-[17px]">{s.description}</p>
                    <div className="flex items-center justify-between gap-3">
                      <Link
                        href={`/plan-your-trip?service=${encodeURIComponent(s.title)}`}
                        tabIndex={on ? 0 : -1}
                        className="inline-flex h-[46px] items-center gap-2.5 self-start rounded-full bg-lime px-5 text-sm font-bold text-forest"
                      >
                        Enquire <Icon name="arrow_forward" className="text-lg" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setFlip(null)}
                        tabIndex={on ? 0 : -1}
                        aria-label={`Close ${s.title} details`}
                        className="grid h-10 w-10 place-items-center rounded-full border border-ivory/25"
                      >
                        <Icon name="sync" className="text-lg" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
