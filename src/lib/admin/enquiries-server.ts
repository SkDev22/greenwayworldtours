import "server-only";
import { and, asc, count, desc, eq, ilike, isNull, or, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { enquiries, enquiryEvents } from "@/lib/db/schema";
import { STATUSES, type EnquiryStatus } from "./enquiries";

export const PAGE_SIZE = 25;

export type EnquiryFilters = {
  status?: EnquiryStatus | "open";
  kind?: "Trip" | "Contact";
  assigned?: "me" | "none";
  q?: string;
  page: number;
};

/** Read filters from the URL. Anything unexpected is ignored. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): EnquiryFilters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const status = one("status");
  const kind = one("kind");
  const assigned = one("assigned");
  const q = one("q")?.trim().slice(0, 80);
  const page = Math.min(Math.max(1, Number.parseInt(one("page") ?? "1", 10) || 1), 1000);
  return {
    status: status === "open" || (STATUSES as readonly string[]).includes(status ?? "") ? (status as EnquiryFilters["status"]) : undefined,
    kind: kind === "Trip" || kind === "Contact" ? kind : undefined,
    assigned: assigned === "me" || assigned === "none" ? assigned : undefined,
    q: q || undefined,
    page,
  };
}

/** Escape LIKE wildcards so a search for "50%" means the text "50%". */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

function where(f: EnquiryFilters, staffId: string): SQL | undefined {
  const parts: SQL[] = [];
  if (f.status === "open") parts.push(or(eq(enquiries.status, "New"), eq(enquiries.status, "Contacted"), eq(enquiries.status, "Quoted"))!);
  else if (f.status) parts.push(eq(enquiries.status, f.status));
  if (f.kind) parts.push(eq(enquiries.kind, f.kind));
  if (f.assigned === "me") parts.push(eq(enquiries.assignedTo, staffId));
  if (f.assigned === "none") parts.push(isNull(enquiries.assignedTo));
  if (f.q) {
    const like = `%${likeEscape(f.q)}%`;
    parts.push(or(ilike(enquiries.name, like), ilike(enquiries.email, like), ilike(enquiries.ref, like), ilike(enquiries.phone, like), ilike(enquiries.subject, like))!);
  }
  return parts.length ? and(...parts) : undefined;
}

export async function listEnquiries(f: EnquiryFilters, staffId: string) {
  const w = where(f, staffId);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: enquiries.id,
        ref: enquiries.ref,
        kind: enquiries.kind,
        status: enquiries.status,
        name: enquiries.name,
        country: enquiries.country,
        subject: enquiries.subject,
        tourTitle: enquiries.tourTitle,
        createdAt: enquiries.createdAt,
        assignedName: user.name,
      })
      .from(enquiries)
      .leftJoin(user, eq(user.id, enquiries.assignedTo))
      .where(w)
      .orderBy(desc(enquiries.createdAt))
      .limit(PAGE_SIZE)
      .offset((f.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(enquiries).where(w),
  ]);
  return { rows, total };
}

export type EnquiryListRow = Awaited<ReturnType<typeof listEnquiries>>["rows"][number];

export async function getEnquiry(ref: string) {
  if (!/^GW-[A-Z0-9]{4,12}$/.test(ref)) return null;
  const [row] = await db.select().from(enquiries).where(eq(enquiries.ref, ref)).limit(1);
  if (!row) return null;
  const events = await db
    .select({
      id: enquiryEvents.id,
      type: enquiryEvents.type,
      body: enquiryEvents.body,
      fromStatus: enquiryEvents.fromStatus,
      toStatus: enquiryEvents.toStatus,
      createdAt: enquiryEvents.createdAt,
      actorName: user.name,
    })
    .from(enquiryEvents)
    .leftJoin(user, eq(user.id, enquiryEvents.actorId))
    .where(eq(enquiryEvents.enquiryId, row.id))
    .orderBy(desc(enquiryEvents.createdAt));
  return { ...row, events };
}

export type EnquiryDetail = NonNullable<Awaited<ReturnType<typeof getEnquiry>>>;

/** Staff who can work enquiries (for the "Assigned to" list). */
export async function assignableStaff() {
  return db
    .select({ id: user.id, name: user.name, role: user.role })
    .from(user)
    .where(and(or(eq(user.banned, false), isNull(user.banned)), or(eq(user.role, "super_admin"), eq(user.role, "admin"), eq(user.role, "consultant"))))
    .orderBy(asc(user.name));
}

export async function statusCounts() {
  const rows = await db.select({ status: enquiries.status, n: count() }).from(enquiries).groupBy(enquiries.status);
  const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<EnquiryStatus, number>;
  for (const r of rows) out[r.status] = r.n;
  return out;
}
