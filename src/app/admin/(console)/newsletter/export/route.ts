import { asc, eq } from "drizzle-orm";
import { logActivity } from "@/lib/audit";
import { getStaff, pendingSetup } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { csvResponse, toCsv } from "@/lib/admin/csv";

/** GET /admin/newsletter/export — confirmed subscribers only (managers only, logged). */
export async function GET() {
  const staff = await getStaff();
  if (!staff || !can(staff.role, "newsletter.export")) return new Response("Forbidden", { status: 403 });
  const setup = pendingSetup(staff);
  if (setup.password || setup.twoFactor) return new Response("Forbidden", { status: 403 });

  const rows = await db
    .select({ email: newsletterSubscribers.email, confirmedAt: newsletterSubscribers.confirmedAt, source: newsletterSubscribers.source })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.status, "active"))
    .orderBy(asc(newsletterSubscribers.confirmedAt));

  const body = toCsv(["Email", "Confirmed", "Signed up from"], rows.map((r) => [r.email, r.confirmedAt, r.source]));
  await logActivity({ actorId: staff.id, action: "newsletter.export", summary: `Downloaded the newsletter list (${rows.length} subscribers) as CSV`, security: true });
  return csvResponse(body, `greenway-newsletter-${new Date().toISOString().slice(0, 10)}.csv`);
}
