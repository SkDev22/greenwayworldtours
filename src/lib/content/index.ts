import "server-only";
import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db, hasDb } from "@/lib/db";
import { siteContent, tours as toursTable } from "@/lib/db/schema";
import { CONTENT_DEFAULTS } from "@/lib/cms/defaults";
import { CONTENT_SCHEMAS, tourSchema, type ContentKey, type ContentValue } from "@/lib/cms/schemas";
import { seedTours } from "@/content/seed/tours";
import type { GroupContent } from "@/content/seed/group";
import type { OutboundInfo } from "@/lib/outbound";
import type { Destination, Experience, Faq, GalleryItem, Service, SiteSettings, Stat, Testimonial, Tour } from "@/content/types";

/**
 * The single entry point for website content. Pages call these functions and never query the
 * database directly.
 *
 * - Database configured → read what staff saved in the console (cached, tag "content")
 * - Nothing saved yet, a value fails validation, or the database is unreachable
 *   → the built-in content in src/content/seed, so the site never breaks
 *
 * Saving in the console expires the "content" tag, so changes appear straight away.
 */
export const CONTENT_TAG = "content";
const REVALIDATE_SECONDS = 3600;

const cached = <T>(fn: () => Promise<T>, key: string) =>
  unstable_cache(fn, [key], { tags: [CONTENT_TAG], revalidate: REVALIDATE_SECONDS });

/** Every saved content row, read in one query and validated key by key. */
const getAllContent = cached(async (): Promise<Partial<Record<ContentKey, unknown>>> => {
  if (!hasDb) return {};
  try {
    const rows = await db.select({ key: siteContent.key, value: siteContent.value }).from(siteContent);
    const out: Partial<Record<ContentKey, unknown>> = {};
    for (const row of rows) {
      if (!Object.hasOwn(CONTENT_SCHEMAS, row.key)) continue;
      const key = row.key as ContentKey;
      const parsed = CONTENT_SCHEMAS[key].safeParse(row.value);
      if (parsed.success) out[key] = parsed.data;
      else console.error(`[content] saved "${key}" is invalid; using the built-in version.`);
    }
    return out;
  } catch (err) {
    console.error("[content] database read failed; using built-in content.", (err as Error).message);
    return {};
  }
}, "site-content");

/** One editable value: what staff saved, else the built-in default. */
export async function getContent<K extends ContentKey>(key: K): Promise<ContentValue<K>> {
  const all = await getAllContent();
  return (all[key] as ContentValue<K> | undefined) ?? CONTENT_DEFAULTS[key];
}

/**
 * Published tours, in the order set in the console. Until the first tour is saved in the
 * console (the tours table is empty), the built-in tours are shown.
 */
export const getTours = cached(async (): Promise<Tour[]> => {
  if (!hasDb) return seedTours;
  try {
    const rows = await db
      .select({ status: toursTable.status, data: toursTable.data })
      .from(toursTable)
      .orderBy(asc(toursTable.sortOrder), asc(toursTable.createdAt));
    if (rows.length === 0) return seedTours;
    const out: Tour[] = [];
    for (const row of rows) {
      if (row.status !== "published") continue;
      const parsed = tourSchema.safeParse(row.data);
      if (parsed.success) out.push(parsed.data as Tour);
      else console.error(`[content] tour "${row.data?.slug}" is invalid and was skipped.`);
    }
    return out;
  } catch (err) {
    console.error("[content] tours read failed; using built-in tours.", (err as Error).message);
    return seedTours;
  }
}, "tours");

export async function getTour(slug: string): Promise<Tour | undefined> {
  const tours = await getTours();
  return tours.find((t) => t.slug === slug);
}

/** A tour by slug including drafts, for the console preview only (not cached). */
export async function getTourForPreview(slug: string): Promise<Tour | undefined> {
  if (!hasDb) return seedTours.find((t) => t.slug === slug);
  const [row] = await db.select({ data: toursTable.data }).from(toursTable).where(eq(toursTable.slug, slug)).limit(1);
  return row?.data ?? seedTours.find((t) => t.slug === slug);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return getContent("site");
}

export async function getOfficeHours(): Promise<[string, string][]> {
  return (await getContent("hours")).map((h) => [h.days, h.hours]);
}

export async function getContactFaqs(): Promise<Faq[]> {
  return getContent("contactFaqs");
}

export async function getGroup(): Promise<GroupContent> {
  return getContent("group");
}

/** Trips abroad, keyed by destination name (matches Destination.name for "world" destinations). */
export async function getAbroad(): Promise<Record<string, OutboundInfo>> {
  const list = await getContent("abroad");
  return Object.fromEntries(list.map(({ name, ...o }) => [name, o]));
}

export interface HomeContent {
  destinations: Destination[];
  services: Service[];
  experiences: Experience[];
  testimonials: Testimonial[];
  gallery: GalleryItem[];
  stats: Stat[];
  abroad: Record<string, OutboundInfo>;
}

export async function getHomeContent(): Promise<HomeContent> {
  const [destinations, services, experiences, testimonials, gallery, stats, abroad] = await Promise.all([
    getContent("destinations"),
    getContent("services"),
    getContent("experiences"),
    getContent("testimonials"),
    getContent("gallery"),
    getContent("stats"),
    getAbroad(),
  ]);
  return { destinations, services, experiences, testimonials, gallery, stats, abroad };
}
