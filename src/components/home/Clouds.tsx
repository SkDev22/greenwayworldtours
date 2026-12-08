import type { CSSProperties } from "react";

/**
 * Fog banks — "flying through cloud" between sections.
 *
 * Each bank occupies its own space in the layout (it is NOT an overlay), so it
 * can never cover text, cards or buttons at any screen size. Visually it is a
 * continuous vertical fade between the two section colours, with wide, soft,
 * overlapping puffs drifting in it (no hard-edged blobs, no visible seams):
 *
 *  - "hero"  → divider below the dark hero/globe sections: night fades into ivory.
 *  - "cta"   → faint sage wisps at the top of the final CTA (inside its padding).
 *
 * Puffs drift with scroll (data-speed); the motion engine caps the drift at
 * ±48px and every puff stays well inside its bank.
 */
type Puff = { s: number; l?: string; r?: string; t: number; w: string; h: number; color?: string };

const IVORY = "#F7F7F2";
const FOG = (a: number) => `rgba(247,247,242,${a})`;
const SAGE = "#E9EFD9";

// Wide, low-contrast puffs that sit in the lower half where the fade is
// already light, plus a couple of faint high wisps.
const HERO_PUFFS: Puff[] = [
  { s: 0.06, l: "-20%", t: 150, w: "75%", h: 230, color: FOG(0.95) },
  { s: 0.12, l: "18%", t: 175, w: "70%", h: 210, color: FOG(0.95) },
  { s: 0.18, r: "-22%", t: 140, w: "72%", h: 240, color: FOG(0.95) },
  { s: 0.28, l: "4%", t: 95, w: "48%", h: 120, color: FOG(0.3) },
  { s: 0.34, r: "8%", t: 85, w: "44%", h: 110, color: FOG(0.26) },
];

const CTA_PUFFS: Puff[] = [
  { s: 0.15, l: "-15%", t: -110, w: "65%", h: 220, color: SAGE },
  { s: 0.25, r: "-15%", t: -120, w: "65%", h: 230, color: SAGE },
  { s: 0.08, l: "20%", t: -130, w: "60%", h: 220, color: SAGE },
];

function Puffs({ puffs }: { puffs: Puff[] }) {
  return puffs.map((p, i) => (
    <div
      key={i}
      data-speed={p.s}
      className="cloud"
      style={{ left: p.l, right: p.r, top: p.t, width: p.w, height: p.h, "--cloud": p.color ?? IVORY } as CSSProperties}
    />
  ));
}

export function Clouds({ variant }: { variant: "hero" | "cta" }) {
  if (variant === "hero") {
    // Ends in solid ivory, so the join to the next section is invisible.
    return (
      <div aria-hidden="true" className="pointer-events-none relative h-[clamp(240px,28vw,340px)] overflow-hidden bg-night">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,247,242,0)_0%,rgba(247,247,242,.06)_30%,rgba(247,247,242,.45)_62%,rgba(247,247,242,.9)_82%,#F7F7F2_94%)]" />
        <Puffs puffs={HERO_PUFFS} />
        <div className="absolute inset-x-0 bottom-0 h-8 bg-ivory" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[200px] overflow-hidden">
      <Puffs puffs={CTA_PUFFS} />
    </div>
  );
}
