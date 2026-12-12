import { and, count, eq, gte, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { auditLog } from "@/lib/db/schema";
import { logActivity } from "@/lib/audit";
import { appUrl, sendEmail } from "@/lib/email";

/*
 * When one email address has 5 failed sign-ins within 15 minutes, every super admin gets an
 * email (once per burst: on exactly the 5th failure), and it's recorded in the security log.
 */

const THRESHOLD = 5;

export async function checkFailedSignIns(email: string) {
  try {
    const [{ n }] = await db
      .select({ n: count() })
      .from(auditLog)
      .where(
        and(
          eq(auditLog.action, "auth.sign_in_failed"),
          sql`${auditLog.details}->>'email' = ${email}`,
          gte(auditLog.createdAt, sql`now() - interval '15 minutes'`),
        ),
      );
    if (n !== THRESHOLD) return;

    await logActivity({ actorId: null, action: "auth.alert", summary: `${THRESHOLD} failed sign-ins for ${email} within 15 minutes`, security: true, details: { email } });

    const admins = await db
      .select({ email: user.email })
      .from(user)
      .where(and(eq(user.role, "super_admin"), or(eq(user.banned, false), isNull(user.banned))));
    if (admins.length === 0) return;

    await sendEmail({
      to: admins.map((a) => a.email),
      subject: `Security alert: ${THRESHOLD} failed sign-ins on the staff console`,
      text: [
        `There were ${THRESHOLD} failed sign-in attempts for ${email} in the last 15 minutes.`,
        "",
        "If this wasn't a staff member who forgot their password, someone may be trying to guess it.",
        "Sign-in is rate-limited and protected by two-factor authentication, but you may want to:",
        "  • check Activity → Sign-ins & security",
        "  • ask the staff member to change their password, or disable the account in Staff",
        "",
        `${appUrl()}/admin/activity?view=security`,
      ].join("\n"),
    });
  } catch (e) {
    console.error("[security] failed sign-in check failed", (e as Error).message);
  }
}
