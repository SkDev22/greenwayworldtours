"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion/core";
import type { Experience } from "@/content/types";
import { pad2 } from "@/lib/site";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Photo, resolveImage } from "@/components/ui/Photo";
import { BackgroundVideo, hasVideo } from "@/components/ui/BackgroundVideo";
import { Icon } from "@/components/ui/Icon";

/** Mosaic positions (grid-area) for up to six experiences. */
const AREAS = ["1 / 1 / 3 / 3", "1 / 3 / 2 / 4", "2 / 3 / 3 / 4", "3 / 1 / 4 / 2", "3 / 2 / 4 / 3", "3 / 3 / 4 / 4"];

/**
 * "Travel differently": hovering a list item highlights its photo in the mosaic.
 * Touch screens have no hover (and the mosaic sits below the list), so there the
 * highlight cycles on its own while the mosaic is on screen — until the visitor
 * taps an item.
 */
export function Experiences({ experiences }: { experiences: Experience[] }) {
  const [active, setActive] = useState(0);
  const items = experiences.slice(0, 6);
  const mosaicRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const el = mosaicRef.current;
    if (!el || touched || items.length < 2 || reducedMotion() || matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) timer = window.setInterval(() => setActive((a) => (a + 1) % items.length), 2600);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [touched, items.length]);

  return (
    <section data-fp aria-labelledby="exp-title" className="relative bg-sage px-[clamp(20px,4vw,56px)] py-[clamp(80px,9vw,140px)]">
      <div className="site-container flex flex-wrap items-start gap-[clamp(40px,6vw,96px)]">
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-7">
          <Eyebrow no="05">Travel differently</Eyebrow>
          <h2 id="exp-title" data-reveal className="m-0 font-serif text-[clamp(40px,4.6vw,74px)] font-normal leading-none tracking-[-.02em] text-balance">
            It&apos;s not just where you go. <em className="italic text-teal">It&apos;s how you experience it.</em>
          </h2>
          <ul className="mt-2 list-none border-t border-forest/18 p-0">
            {items.map((e, i) => {
              const on = active === i;
              return (
                <li key={e.name}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => {
                      setTouched(true);
                      setActive(i);
                    }}
                    aria-pressed={on}
                    className="flex w-full items-center gap-[18px] border-0 border-b border-forest/18 bg-transparent px-1 py-[18px] text-left text-forest"
                  >
                    <span className="w-6 font-mono text-[11px] font-medium leading-none text-teal">{pad2(i + 1)}</span>
                    <span
                      className="flex-1 font-serif text-[clamp(26px,2.2vw,34px)] leading-none transition-transform duration-500 ease-out-expo"
                      style={{ transform: on ? "translateX(10px)" : "none" }}
                    >
                      {e.name}
                    </span>
                    <span className="text-right font-mono text-[11px] font-medium leading-[1.3] tracking-[.1em] text-muted">{e.where}</span>
                    <Icon name="arrow_forward" className={`text-xl transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div ref={mosaicRef} aria-hidden="true" className="grid min-w-0 flex-[1.2_1_440px] auto-rows-[clamp(110px,11vw,170px)] grid-cols-3 gap-3">
          {items.map((e, i) => {
            const on = active === i;
            return (
              <div
                key={e.name}
                className="relative overflow-hidden rounded-[18px] transition-[box-shadow,opacity] duration-400"
                style={{ gridArea: AREAS[i], boxShadow: on ? "0 0 0 3px #17352D" : "none", opacity: on ? 1 : 0.62 }}
              >
                <div className="absolute inset-0 transition-transform duration-1000 ease-out-expo" style={{ transform: on ? "scale(1.06)" : "scale(1)" }}>
                  <Photo image={e.image} sizes="(max-width: 900px) 50vw, 30vw" showTag={false} />
                  {/* Optional clip: public/videos/experiences/<name>.mp4 — plays only while this experience is selected. */}
                  <BackgroundVideo slot={e.image.slot} active={on} />
                </div>
                {!resolveImage(e.image) && !hasVideo(e.image.slot) && (
                  <span className={`absolute bottom-3 left-3 ${i > 0 ? "max-[767px]:hidden" : ""} rounded-md bg-paper/88 px-2 py-[5px] font-mono text-[9.5px] font-medium uppercase leading-tight tracking-[.12em]`}>
                    PHOTO · {e.image.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
