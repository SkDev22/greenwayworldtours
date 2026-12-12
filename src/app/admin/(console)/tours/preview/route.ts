import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getStaff } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { tours } from "@/lib/db/schema";

/*
 * Tour preview for staff. Turns on Next.js draft mode (a cookie only this browser has) and opens
 * the tour's real page, which then shows the saved version even if it's a draft.
 * POST turns preview off again (the "Exit preview" bar on the tour page).
 */

export async function GET(req: NextRequest) {
  const staff = await getStaff();
  if (!staff || !can(staff.role, "tours.manage")) return NextResponse.redirect(new URL("/admin/login", req.url));
  const id = z.uuid().safeParse(req.nextUrl.searchParams.get("id"));
  if (!id.success) return new NextResponse("Not found", { status: 404 });
  const [row] = await db.select({ slug: tours.slug }).from(tours).where(eq(tours.id, id.data)).limit(1);
  if (!row) return new NextResponse("Not found", { status: 404 });
  (await draftMode()).enable();
  return NextResponse.redirect(new URL(`/tours/${row.slug}`, req.url));
}

export async function POST(req: NextRequest) {
  (await draftMode()).disable();
  // Back to the live page if the tour is published; a draft has none, so go to the console
  const back = req.nextUrl.searchParams.get("back");
  const slug = back?.match(/^\/tours\/([a-z0-9-]{1,60})$/)?.[1];
  let to = "/admin/tours";
  if (slug) {
    const [row] = await db.select({ status: tours.status }).from(tours).where(eq(tours.slug, slug)).limit(1);
    if (!row || row.status === "published") to = `/tours/${slug}`;
  }
  return NextResponse.redirect(new URL(to, req.url), 303);
}
