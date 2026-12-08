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
 *  - "cta"   → divider above the final call: the gallery's sage fades into night.
 *              No puffs: light fog over a dark section reads as grey smoke.
 *
 * Puffs drift with scroll (data-speed); the motion engine caps the drift at
 * ±48px and every puff stays well inside its bank.
 */
type Puff = { s: number; l?: string; r?: string; t: number | string; w: string; h: number | string; color?: string };

const IVORY = "#F7F7F2";
const FOG = (a: number) => `rgba(247,247,242,${a})`;

// Very wide, faint puffs (positioned as % of the band height) that sit where
// the fade is already light, so they add texture without grey blotches.
const HERO_PUFFS: Puff[] = [
  { s: 0.05, l: "-30%", t: "48%", w: "95%", h: "60%", color: FOG(0.55) },
  { s: 0.1, l: "15%", t: "55%", w: "85%", h: "55%", color: FOG(0.5) },
  { s: 0.15, r: "-30%", t: "44%", w: "90%", h: "62%", color: FOG(0.55) },
  { s: 0.24, l: "8%", t: "30%", w: "60%", h: "34%", color: FOG(0.12) },
  { s: 0.3, r: "6%", t: "26%", w: "55%", h: "32%", color: FOG(0.1) },
];

/**
 * Eased night → ivory fade. Interpolated in oklab through deep green and sage
 * (not neutral grey), with many stops so there is no visible banding or edge.
 */
const HERO_FADE =
  "linear-gradient(in oklab 180deg, #0B1A15 0%, #0D1E18 10%, #132A21 20%, #1D3B2F 30%, #2F5445 40%, " +
  "#4D7262 50%, #7A9886 60%, #A9BDA9 70%, #D0DBCB 78%, #EAEEE4 86%, #F7F7F2 93%)";

/** Sage → night: the hero fade's green ramp in reverse, so both transitions match. */
const CTA_FADE =
  "linear-gradient(in oklab 180deg, #E9EFD9 7%, #DCE5CF 14%, #C2D2B6 22%, #A9BDA9 30%, #7A9886 40%, " +
  "#4D7262 50%, #2F5445 60%, #1D3B2F 70%, #132A21 80%, #0D1E18 90%, #0B1A15 100%)";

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
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-[clamp(320px,38vw,520px)] overflow-hidden"
        style={{ background: HERO_FADE }}
      >
        <Puffs puffs={HERO_PUFFS} />
      </div>
    );
  }

  // Starts in the gallery's sage, ends in the final call's night colour.
  return <div aria-hidden="true" className="pointer-events-none h-[clamp(200px,24vw,340px)]" style={{ background: CTA_FADE }} />;
}
