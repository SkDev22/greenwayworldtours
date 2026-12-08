/**
 * GROQ queries. Projections return the exact domain shapes from
 * `src/content/types.ts`, so no further mapping is needed.
 */

const photo = `{ "url": image.asset->url, slot, alt, label, c1, c2 }`;

const tourFields = `
  "slug": slug.current, code, title, titleEmphasis, days, nights, category, className,
  from, to, via, regions, popularity, summary, description, overviewHeading, facts,
  highlights,
  itinerary[]{ days, code, title, summary, details },
  stops[]{ name, "lon": location.lng, "lat": location.lat, step, hideLabel, side },
  stays[]{ where, nights },
  inclusions, exclusions,
  faqs[]{ q, a },
  gallery[]${photo},
  priceFrom, seo
`;

export const TOURS_QUERY = `*[_type == "tour" && defined(slug.current)] | order(popularity asc){ ${tourFields} }`;

export const SITE_QUERY = `*[_type == "siteSettings"][0]{
  name, phoneDisplay, phoneE164, whatsappNumber, email, address,
  socials[]{ label, href }
}`;

export const HOME_QUERY = `{
  "destinations": *[_type == "destination"] | order(order asc){
    "slug": slug.current, name, scope, tag, coord, bestTime, "image": image${photo}
  },
  "services": *[_type == "service"] | order(order asc){ icon, title, description },
  "experiences": *[_type == "experience"] | order(order asc){ name, where, "image": image${photo} },
  "testimonials": *[_type == "testimonial" && published == true] | order(order asc){
    name, country, countryCode, tour, date, quote, rating, "image": image${photo}
  },
  "gallery": *[_type == "galleryItem"] | order(order asc){ caption, aspect, "image": image${photo} },
  "stats": *[_type == "stat"] | order(order asc){ flight, label, value, status }
}`;
