import type { SiteSettings, Tour } from "@/content/types";
import manifest from "@/content/generated/image-manifest.json";

/** Social share image: public/images/og/default.* if present, else the generated /og card. */
export const defaultOgImage = (): string => (manifest as Record<string, string>)["og/default"] ?? "/og";

/** Canonical site origin (no trailing slash). */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export const absolute = (path: string) => `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * Serialise JSON-LD safely for an inline <script type="application/ld+json">.
 * Escaping "<" prevents any CMS text from closing the script tag.
 */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationLd(site: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": `${siteUrl()}/#organization`,
    name: site.name,
    url: siteUrl(),
    logo: absolute("/icon.svg"),
    email: site.email,
    telephone: site.phoneE164,
    areaServed: ["LK", "Worldwide"],
    address: {
      "@type": "PostalAddress",
      // Lines are [street, town, country]; skip placeholders like "[Office address]".
      ...(site.address.length >= 3 && !site.address.some((l) => l.startsWith("["))
        ? { streetAddress: site.address[0], addressLocality: site.address[1] }
        : {}),
      addressCountry: "LK",
    },
    sameAs: site.socials.map((s) => s.href).filter(Boolean),
  };
}

export function tourLd(tour: Tour, imageUrls: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: tour.title,
    description: tour.description,
    url: absolute(`/tours/${tour.slug}`),
    image: imageUrls.length ? imageUrls : undefined,
    touristType: tour.className,
    provider: { "@id": `${siteUrl()}/#organization` },
    itinerary: {
      "@type": "ItemList",
      itemListElement: tour.itinerary.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: { "@type": "TouristAttraction", name: s.title, description: s.summary },
      })),
    },
    ...(tour.priceFrom
      ? { offers: { "@type": "Offer", price: tour.priceFrom, priceCurrency: "USD", availability: "https://schema.org/InStock" } }
      : {}),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absolute(it.path) })),
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
