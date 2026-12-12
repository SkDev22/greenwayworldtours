"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { tours } from "@/lib/db/schema";
import { issuesToErrors } from "@/lib/cms/errors";
import { tourSchema } from "@/lib/cms/schemas";
import { CONTENT_TAG } from "@/lib/content";
import { seedTours } from "@/content/seed/tours";
import type { Tour } from "@/content/types";

/*
 * Tours. Until the first tour is saved, the website shows the built-in tours; the first change
 * copies them into the database (importBuiltIn) so nothing disappears from the site.
 */

export type TourResult = { ok: true; message?: string; slug?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const uuid = z.uuid();

function changed(...slugs: string[]) {
  updateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  for (const s of slugs) revalidatePath(`/tours/${s}`);
}

async function run(fn: (staff: StaffUser) => Promise<TourResult>): Promise<TourResult> {
  try {
    const staff = await assertPermission("tours.manage");
    return await fn(staff);
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Check the form." };
    console.error("[tours]", (e as Error).message);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/** Copy the built-in tours in (published, in their current order) if the table is empty. */
async function importIfEmpty(staff: StaffUser): Promise<boolean> {
  const [{ n }] = await db.select({ n: count() }).from(tours);
  if (n > 0) return false;
  await db
    .insert(tours)
    .values(seedTours.map((t, i) => ({ slug: t.slug, status: "published" as const, sortOrder: (i + 1) * 10, data: t, updatedBy: staff.id })))
    .onConflictDoNothing();
  await logActivity({ actorId: staff.id, action: "tour.import", summary: `Copied the ${seedTours.length} built-in tours into the console` });
  return true;
}

async function load(id: string) {
  const [row] = await db.select().from(tours).where(eq(tours.id, uuid.parse(id))).limit(1);
  if (!row) throw new ForbiddenError("That tour no longer exists.");
  return row;
}

export async function importBuiltInTours(): Promise<TourResult> {
  return run(async (staff) => {
    const done = await importIfEmpty(staff);
    if (done) changed();
    return done ? { ok: true, message: "The built-in tours are now editable." } : { ok: false, error: "Tours have already been set up." };
  });
}

/** A blank draft (not on the website until published), then open it in the editor. */
export async function createTour(): Promise<TourResult> {
  let id = "";
  const result = await run(async (staff) => {
    await importIfEmpty(staff);
    const [{ max }] = await db.select({ max: count() }).from(tours);
    let slug = "new-tour";
    for (let i = 2; (await db.select({ id: tours.id }).from(tours).where(eq(tours.slug, slug)).limit(1)).length; i++) slug = `new-tour-${i}`;
    const blank: Tour = {
      slug,
      code: "GW 000",
      title: "New tour",
      days: 7,
      nights: 6,
      category: seedTours[0]?.category ?? "Culture",
      className: "",
      from: { code: "CMB", name: "Colombo" },
      to: { code: "CMB", name: "Colombo" },
      via: "",
      regions: [],
      popularity: 99,
      summary: "",
      description: "",
      overviewHeading: { text: "", emphasis: "" },
      facts: { boardsAt: "Colombo airport", landsAt: "Colombo airport", style: "Private · chauffeur-guide" },
      highlights: [],
      itinerary: [],
      stops: [],
      stays: [],
      inclusions: seedTours[0]?.inclusions ?? [],
      exclusions: seedTours[0]?.exclusions ?? [],
      faqs: [],
      gallery: [],
      priceFrom: null,
    } as Tour;
    const [row] = await db
      .insert(tours)
      .values({ slug, status: "draft", sortOrder: (max + 1) * 10, data: blank, updatedBy: staff.id })
      .returning({ id: tours.id });
    id = row.id;
    await logActivity({ actorId: staff.id, action: "tour.create", summary: "Created a new draft tour", entityType: "tour", entityId: row.id });
    changed();
    return { ok: true };
  });
  if (result.ok && id) redirect(`/admin/tours/${id}`);
  return result;
}

/** Save the editor. Slugs must stay unique; changing one changes the tour's web address. */
export async function saveTour(id: string, data: unknown): Promise<TourResult> {
  return run(async (staff) => {
    const row = await load(id);
    const parsed = tourSchema.safeParse(data);
    if (!parsed.success) return { ok: false, error: "Some fields need attention.", fieldErrors: issuesToErrors(parsed.error.issues) };
    const tour = parsed.data as Tour;
    const [clash] = await db.select({ id: tours.id }).from(tours).where(and(eq(tours.slug, tour.slug), ne(tours.id, row.id))).limit(1);
    if (clash) return { ok: false, error: "Another tour already uses that web address.", fieldErrors: { slug: "Another tour already uses this. Choose a different one." } };
    await db.update(tours).set({ slug: tour.slug, data: tour, updatedBy: staff.id }).where(eq(tours.id, row.id));
    await logActivity({ actorId: staff.id, action: "tour.update", summary: `Updated tour “${tour.title}”`, entityType: "tour", entityId: row.id, details: row.slug !== tour.slug ? { from: row.slug, to: tour.slug } : undefined });
    changed(row.slug, tour.slug);
    return { ok: true, message: row.status === "published" ? "Saved. The website is updated." : "Saved as a draft.", slug: tour.slug };
  });
}

export async function setTourStatus(id: string, status: string): Promise<TourResult> {
  return run(async (staff) => {
    const next = z.enum(["draft", "published"]).parse(status);
    const row = await load(id);
    if (next === "published") {
      // Never publish something the website would reject
      const ok = tourSchema.safeParse(row.data);
      if (!ok.success) return { ok: false, error: "This tour has fields that need attention. Open it, fix them and save first." };
    }
    await db.update(tours).set({ status: next, updatedBy: staff.id }).where(eq(tours.id, row.id));
    await logActivity({ actorId: staff.id, action: next === "published" ? "tour.publish" : "tour.unpublish", summary: `${next === "published" ? "Published" : "Unpublished"} “${row.data.title}”`, entityType: "tour", entityId: row.id });
    changed(row.slug);
    return { ok: true, message: next === "published" ? "Published. It's on the website now." : "Unpublished. It's hidden from the website." };
  });
}

/** Swap with the neighbour above or below in the list order. */
export async function moveTour(id: string, direction: "up" | "down"): Promise<TourResult> {
  return run(async (staff) => {
    const all = await db.select({ id: tours.id, sortOrder: tours.sortOrder }).from(tours).orderBy(asc(tours.sortOrder), asc(tours.createdAt));
    const i = all.findIndex((t) => t.id === uuid.parse(id));
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= all.length) return { ok: true };
    // Renumber everything so ties from older rows can't stall a move
    const order = all.map((t) => t.id);
    [order[i], order[j]] = [order[j], order[i]];
    for (let k = 0; k < order.length; k++) {
      if (all.find((t) => t.id === order[k])?.sortOrder !== (k + 1) * 10) await db.update(tours).set({ sortOrder: (k + 1) * 10 }).where(eq(tours.id, order[k]));
    }
    await logActivity({ actorId: staff.id, action: "tour.reorder", summary: "Changed the order of tours", entityType: "tour", entityId: id });
    changed();
    return { ok: true };
  });
}

export async function duplicateTour(id: string): Promise<TourResult> {
  let newId = "";
  const result = await run(async (staff) => {
    const row = await load(id);
    let slug = `${row.slug}-copy`.slice(0, 60);
    for (let i = 2; (await db.select({ id: tours.id }).from(tours).where(eq(tours.slug, slug)).limit(1)).length; i++) slug = `${row.slug.slice(0, 54)}-copy-${i}`;
    const [{ max }] = await db.select({ max: count() }).from(tours);
    const [created] = await db
      .insert(tours)
      .values({ slug, status: "draft", sortOrder: (max + 1) * 10, data: { ...row.data, slug, title: `${row.data.title} (copy)`.slice(0, 80) }, updatedBy: staff.id })
      .returning({ id: tours.id });
    newId = created.id;
    await logActivity({ actorId: staff.id, action: "tour.create", summary: `Copied “${row.data.title}” as a new draft`, entityType: "tour", entityId: created.id });
    changed();
    return { ok: true };
  });
  if (result.ok && newId) redirect(`/admin/tours/${newId}`);
  return result;
}

export async function deleteTour(id: string, confirmSlug: string): Promise<TourResult> {
  return run(async (staff) => {
    const row = await load(id);
    if (confirmSlug.trim() !== row.slug) return { ok: false, error: `Type ${row.slug} to confirm.` };
    // An empty table means "show the built-in tours", which would bring them all back
    const [{ n }] = await db.select({ n: count() }).from(tours);
    if (n <= 1) return { ok: false, error: "This is the last tour. Unpublish it instead of deleting it." };
    await db.delete(tours).where(eq(tours.id, row.id));
    await logActivity({ actorId: staff.id, action: "tour.delete", summary: `Deleted tour “${row.data.title}”`, entityType: "tour", entityId: row.id, details: { slug: row.slug } });
    changed(row.slug);
    return { ok: true, message: "Tour deleted." };
  });
}
