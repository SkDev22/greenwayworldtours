import { desc, eq } from "drizzle-orm";
import { logActivity } from "@/lib/audit";
import { getStaff, pendingSetup } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { enquiries } from "@/lib/db/schema";
import { csvResponse, toCsv } from "@/lib/admin/csv";

/** GET /admin/enquiries/export — every enquiry as a CSV file (managers only, logged). */
export async function GET() {
  const staff = await getStaff();
  if (!staff || !can(staff.role, "enquiries.export")) return new Response("Forbidden", { status: 403 });
  const setup = pendingSetup(staff);
  if (setup.password || setup.twoFactor) return new Response("Forbidden", { status: 403 });

  const rows = await db
    .select({ e: enquiries, assigned: user.name })
    .from(enquiries)
    .leftJoin(user, eq(user.id, enquiries.assignedTo))
    .orderBy(desc(enquiries.createdAt));

  const header = ["Reference", "Received", "Type", "Status", "Closed reason", "Name", "Email", "Phone", "Country", "Destination / topic", "Tour", "Reply via", "Details", "Message", "Assigned to", "First contacted"];
  const body = toCsv(
    header,
    rows.map(({ e, assigned }) => [
      e.ref,
      e.createdAt,
      e.kind,
      e.status,
      e.closedReason,
      e.name,
      e.email,
      e.phone,
      e.country,
      e.subject,
      e.tourTitle,
      e.replyVia,
      e.details ? JSON.stringify(e.details) : "",
      e.message,
      assigned,
      e.firstContactedAt,
    ]),
  );
  await logActivity({ actorId: staff.id, action: "enquiry.export", summary: `Downloaded all enquiries (${rows.length}) as CSV`, security: true });
  const day = new Date().toISOString().slice(0, 10);
  return csvResponse(body, `greenway-enquiries-${day}.csv`);
}
