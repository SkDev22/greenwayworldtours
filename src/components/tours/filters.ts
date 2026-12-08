import type { Tour, TourCategory } from "@/content/types";

export type CategoryFilter = "All" | TourCategory;
export type LengthFilter = "Any length" | "7–8 days" | "14 days";

export const LENGTHS: LengthFilter[] = ["Any length", "7–8 days", "14 days"];

export function matchesLength(t: Pick<Tour, "days">, len: LengthFilter): boolean {
  if (len === "Any length") return true;
  return len === "14 days" ? t.days >= 14 : t.days <= 8;
}

export const chipClass = (on: boolean) =>
  `h-10 rounded-full border text-sm font-semibold transition-all duration-300 ${
    on ? "border-forest bg-forest text-ivory" : "border-forest/22 bg-transparent text-forest hover:border-forest/50"
  }`;
