/** Site-wide constants and small helpers safe for server and client. */

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Tours", href: "/tours" },
  { label: "Destinations", href: "/#destinations" },
  { label: "Services", href: "/#services" },
  { label: "About", href: "/about" },
  { label: "Our Group", href: "/group" },
  { label: "Contact", href: "/contact" },
] as const;

/** Build a WhatsApp click-to-chat link with an optional pre-filled message. */
export function whatsappHref(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Tour length, e.g. "07D / 06N". */
export const tripLength = (days: number, nights: number) => `${pad2(days)}D / ${pad2(nights)}N`;

/** "Day 03" or "Days 03–04" */
export const dayRange = ([a, b]: [number, number]) => (a === b ? pad2(a) : `${pad2(a)}–${pad2(b)}`);
