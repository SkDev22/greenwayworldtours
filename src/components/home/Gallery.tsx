"use client";

import { useEffect, useRef } from "react";
import type { GalleryItem } from "@/content/types";
import { clamp, onScroll, reducedMotion } from "@/lib/motion/core";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Photo } from "@/components/ui/Photo";

/** Scattered start offsets [x, y, rotation] — polaroids settle into a grid on scroll. */
const SCATTER: [number, number, number][] = [
  [-160, 120, -14], [60, 200, 9], [-40, 90, -6], [180, 160, 12],
  [-200, -60, 8], [-30, -120, -11], [90, -40, 6], [220, -110, -9],
];

export function Gallery({ items }: { items: GalleryItem[] }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const g = gridRef.current;
    if (!g || reducedMotion()) return;
    const kids = Array.from(g.children) as HTMLElement[];
    return onScroll(() => {
      const r = g.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = clamp((vh - r.top) / (vh * 0.9));
      const e = 1 - Math.pow(1 - p, 3);
      // Scale the scatter to the screen so polaroids never fly off a phone screen.
      const k = Math.min(1, window.innerWidth / 1200);
      kids.forEach((el, i) => {
        const [x, y, rot] = SCATTER[i % SCATTER.length];
        el.style.translate = `${(x * k * (1 - e)).toFixed(1)}px ${(y * k * (1 - e)).toFixed(1)}px`;
        el.style.rotate = `${(rot * (1 - e) + rot * 0.12).toFixed(2)}deg`;
      });
    });
  }, []);

  return (
    <section
      data-fp
      aria-labelledby="gallery-title"
      className="relative bg-sage px-[clamp(20px,4vw,56px)] pb-[clamp(120px,12vw,180px)] pt-[clamp(80px,9vw,140px)]"
    >
      <div className="site-container flex flex-col gap-14">
        <div className="flex flex-col items-center gap-[22px] text-center">
          <Eyebrow no="08">Gallery</Eyebrow>
          <h2 id="gallery-title" data-reveal className="m-0 font-serif text-[clamp(40px,5vw,80px)] font-normal leading-none tracking-[-.02em]">
            From the <em className="italic text-teal">window seat.</em>
          </h2>
        </div>
        <div ref={gridRef} className="grid grid-cols-2 items-start gap-x-3 gap-y-5 min-[640px]:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] min-[640px]:gap-7">
          {items.map((g, i) => (
            <figure
              key={i}
              className="relative m-0 bg-white px-2 pt-2 shadow-[0_18px_36px_rgba(23,53,45,.14)] min-[640px]:px-3 min-[640px]:pt-3 hover:z-[2]"
              style={{ rotate: `${(i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.5)}deg` }}
            >
              <div className="relative" style={{ aspectRatio: g.aspect }}>
                <Photo image={g.image} sizes="(max-width: 640px) 50vw, 300px" tagClassName="left-2.5 bottom-2.5 max-[639px]:hidden" />
              </div>
              <figcaption className="px-1 pb-2.5 pt-2 text-center font-hand text-lg font-medium leading-none text-forest min-[640px]:pb-3.5 min-[640px]:pt-3 min-[640px]:text-2xl">{g.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
