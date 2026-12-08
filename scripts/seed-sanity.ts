/**
 * Copies the built-in seed content into your Sanity dataset, so editors start
 * with everything that's on the site today.
 *
 *   SANITY_PROJECT_ID=xxx SANITY_DATASET=production SANITY_WRITE_TOKEN=xxx pnpm seed:sanity
 *
 * Safe to re-run: documents use fixed IDs and are replaced, not duplicated.
 * Photos are created as placeholders with their local "slot"; upload real
 * images in the Studio afterwards (or keep using /public/images files).
 */
import { createClient } from "@sanity/client";
import { randomUUID } from "node:crypto";
import { seedTours } from "../src/content/seed/tours.ts";
import {
  seedDestinations,
  seedExperiences,
  seedGallery,
  seedServices,
  seedSite,
  seedStats,
  seedTestimonials,
} from "../src/content/seed/site.ts";

const { SANITY_PROJECT_ID, SANITY_DATASET = "production", SANITY_WRITE_TOKEN } = process.env;
if (!SANITY_PROJECT_ID || !SANITY_WRITE_TOKEN) {
  console.error("Set SANITY_PROJECT_ID and SANITY_WRITE_TOKEN (Editor role) first.");
  process.exit(1);
}

const client = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: "2026-01-01",
  token: SANITY_WRITE_TOKEN,
  useCdn: false,
});

const key = () => randomUUID().slice(0, 12);
type Img = { slot: string; label: string; alt: string; c1: string; c2: string };
const photo = (i: Img) => ({ _type: "photo", slot: i.slot, label: i.label, alt: i.alt, c1: i.c1, c2: i.c2 });
const keyed = <T extends object>(arr: T[], type?: string) => arr.map((x) => ({ _key: key(), ...(type ? { _type: type } : {}), ...x }));

const docs: Record<string, unknown>[] = [
  { _id: "siteSettings", _type: "siteSettings", ...seedSite, socials: keyed(seedSite.socials, "social") },
  ...seedTours.map((t) => ({
    _id: `tour-${t.slug}`,
    _type: "tour",
    ...t,
    slug: { _type: "slug", current: t.slug },
    from: { _type: "airport", ...t.from },
    to: { _type: "airport", ...t.to },
    itinerary: keyed(t.itinerary, "step"),
    stops: t.stops.map((s) => ({
      _key: key(),
      _type: "stop",
      name: s.name,
      step: s.step,
      hideLabel: s.hideLabel ?? false,
      side: s.side,
      location: { _type: "geopoint", lat: s.lat, lng: s.lon },
    })),
    stays: keyed(t.stays, "stay"),
    faqs: keyed(t.faqs, "faq"),
    gallery: t.gallery.map((g) => ({ _key: key(), ...photo(g) })),
    priceFrom: t.priceFrom ?? undefined,
  })),
  ...seedDestinations.map((d, i) => ({ _id: `destination-${d.slug}`, _type: "destination", ...d, slug: { _type: "slug", current: d.slug }, image: photo(d.image), order: i })),
  ...seedServices.map((s, i) => ({ _id: `service-${i}`, _type: "service", ...s, order: i })),
  ...seedExperiences.map((e, i) => ({ _id: `experience-${i}`, _type: "experience", ...e, image: photo(e.image), order: i })),
  // Sample stories are imported UNPUBLISHED — only real, verified reviews should go live.
  ...seedTestimonials.map(({ sample: _s, ...t }, i) => ({ _id: `testimonial-${i}`, _type: "testimonial", ...t, published: false, image: photo(t.image), order: i })),
  ...seedGallery.map((g, i) => ({ _id: `gallery-${i}`, _type: "galleryItem", ...g, image: photo(g.image), order: i })),
  ...seedStats.map(({ sample: _s, ...s }, i) => ({ _id: `stat-${i}`, _type: "stat", ...s, order: i })),
];

const tx = client.transaction();
for (const d of docs) tx.createOrReplace(d as { _id: string; _type: string });
await tx.commit();
console.log(`Seeded ${docs.length} documents into ${SANITY_PROJECT_ID}/${SANITY_DATASET}.`);
