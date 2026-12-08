import "server-only";
import { unstable_cache } from "next/cache";
import { readClient } from "@/lib/sanity/client";
import { HOME_QUERY, SITE_QUERY, TOURS_QUERY } from "@/lib/sanity/queries";
import { seedTours } from "@/content/seed/tours";
import {
  seedDestinations,
  seedExperiences,
  seedGallery,
  seedServices,
  seedSite,
  seedStats,
  seedTestimonials,
} from "@/content/seed/site";
import type {
  Destination,
  Experience,
  GalleryItem,
  Service,
  SiteSettings,
  Stat,
  Testimonial,
  Tour,
} from "@/content/types";

/**
 * The single entry point for content. Components call these functions and
 * never talk to the CMS directly.
 *
 * - Sanity configured  → fetch from Sanity (cached, tag "content", 10 min)
 * - Sanity unavailable → fall back to seed content so the site never breaks
 *
 * Publishing in Sanity calls /api/revalidate, which refreshes the cache.
 */
export const CONTENT_TAG = "content";
const REVALIDATE_SECONDS = 600;

async function fromSanity<T>(query: string, fallback: T, label: string): Promise<T> {
  const client = readClient();
  if (!client) return fallback;
  try {
    const data = await client.fetch<T | null>(query);
    // Use seed data for anything editors haven't created yet.
    if (data == null || (Array.isArray(data) && data.length === 0)) return fallback;
    return data;
  } catch (err) {
    console.error(`[content] Sanity fetch failed for ${label}; using seed content.`, (err as Error).message);
    return fallback;
  }
}

const cached = <T>(fn: () => Promise<T>, key: string) =>
  unstable_cache(fn, [key], { tags: [CONTENT_TAG], revalidate: REVALIDATE_SECONDS });

export const getTours = cached(() => fromSanity<Tour[]>(TOURS_QUERY, seedTours, "tours"), "tours");

export async function getTour(slug: string): Promise<Tour | undefined> {
  const tours = await getTours();
  return tours.find((t) => t.slug === slug);
}

export const getSiteSettings = cached(
  async (): Promise<SiteSettings> => {
    const s = await fromSanity<Partial<SiteSettings>>(SITE_QUERY, seedSite, "site");
    return { ...seedSite, ...s };
  },
  "site",
);

export interface HomeContent {
  destinations: Destination[];
  services: Service[];
  experiences: Experience[];
  testimonials: Testimonial[];
  gallery: GalleryItem[];
  stats: Stat[];
}

const seedHome: HomeContent = {
  destinations: seedDestinations,
  services: seedServices,
  experiences: seedExperiences,
  testimonials: seedTestimonials,
  gallery: seedGallery,
  stats: seedStats,
};

export const getHomeContent = cached(async (): Promise<HomeContent> => {
  const data = await fromSanity<Partial<HomeContent>>(HOME_QUERY, seedHome, "home");
  // Fill any empty collection with seed content, field by field.
  const pick = <K extends keyof HomeContent>(k: K): HomeContent[K] =>
    data[k] && (data[k] as unknown[]).length ? (data[k] as HomeContent[K]) : seedHome[k];
  return {
    destinations: pick("destinations"),
    services: pick("services"),
    experiences: pick("experiences"),
    testimonials: pick("testimonials"),
    gallery: pick("gallery"),
    stats: pick("stats"),
  };
}, "home");
