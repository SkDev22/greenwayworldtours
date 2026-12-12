import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
import { db, hasDb } from "@/lib/db";
import { rateLimit, session, verification } from "@/lib/db/auth-schema";
import { auditLog, enquiries, newsletterSubscribers, rateLimits } from "@/lib/db/schema";
import { getContent } from "@/lib/content";
import { deleteUnusedMedia } from "@/lib/media";
import { logActivity } from "@/lib/audit";

/*
 * Daily housekeeping (privacy and tidy storage). Runs from the scheduled Netlify function
 * (netlify/functions/daily-cleanup.mts → /api/cron/daily) and from Admin → System.
 *
 * - Closed enquiries: deleted N months after their last update (Admin → System, default 24)
 * - Newsletter sign-ups never confirmed: deleted after 7 days
 * - Activity log: kept for 12 months
 * - Expired sign-ins, one-time codes and rate-limit counters
 * - Uploaded photos no longer used anywhere (older than a day)
 */

export type CleanupReport = {
  enquiries: number;
  subscribers: number;
  activity: number;
  sessions: number;
  rateLimits: number;
  photos: number;
};

export async function runCleanup(actorId: string | null = null): Promise<CleanupReport> {
  if (!hasDb) return { enquiries: 0, subscribers: 0, activity: 0, sessions: 0, rateLimits: 0, photos: 0 };
  const { retentionMonths } = await getContent("system");
  const months = Math.max(6, Math.min(84, Math.round(retentionMonths)));

  const closed = await db
    .delete(enquiries)
    .where(and(eq(enquiries.status, "Closed"), lt(enquiries.updatedAt, sql`now() - make_interval(months => ${months})`)))
    .returning({ id: enquiries.id });

  const subscribers = await db
    .delete(newsletterSubscribers)
    .where(and(eq(newsletterSubscribers.status, "pending"), lt(newsletterSubscribers.createdAt, sql`now() - interval '7 days'`)))
    .returning({ id: newsletterSubscribers.id });

  const activity = await db.delete(auditLog).where(lt(auditLog.createdAt, sql`now() - interval '12 months'`)).returning({ id: auditLog.id });

  const sessions = await db.delete(session).where(lt(session.expiresAt, sql`now()`)).returning({ id: session.id });
  await db.delete(verification).where(lt(verification.expiresAt, sql`now()`));

  const ours = await db.delete(rateLimits).where(lt(rateLimits.windowStart, sql`now() - interval '1 day'`)).returning({ key: rateLimits.key });
  const theirs = await db.delete(rateLimit).where(lt(rateLimit.lastRequest, Date.now() - 24 * 60 * 60 * 1000)).returning({ id: rateLimit.id });

  const photos = await deleteUnusedMedia();

  const report: CleanupReport = {
    enquiries: closed.length,
    subscribers: subscribers.length,
    activity: activity.length,
    sessions: sessions.length,
    rateLimits: ours.length + theirs.length,
    photos,
  };
  const removed = report.enquiries + report.subscribers + report.photos;
  if (actorId || removed > 0) {
    await logActivity({
      actorId,
      action: "system.cleanup",
      summary: `Clean-up: ${report.enquiries} closed enquiries, ${report.subscribers} unconfirmed sign-ups and ${report.photos} unused photos removed`,
      details: report,
    });
  }
  return report;
}
