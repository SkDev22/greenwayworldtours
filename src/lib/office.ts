import type { SiteSettings } from "@/content/types";

// [Placeholder] Confirm the real opening hours (Sri Lanka time, UTC+5:30).
export const OFFICE_HOURS: [string, string][] = [
  ["Mon – Fri", "[09:00 – 18:00]"],
  ["Saturday", "[09:00 – 14:00]"],
  ["Sun & public holidays", "[WhatsApp only]"],
];

/** Google Maps search for the office (falls back to the company name while the address is a placeholder). */
export function directionsHref(site: SiteSettings): string {
  const known = !site.address.some((l) => l.startsWith("["));
  const q = known ? [site.name, ...site.address].join(", ") : `${site.name} Sri Lanka`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
