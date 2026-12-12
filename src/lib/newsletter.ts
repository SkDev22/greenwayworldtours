import "server-only";
import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { eq } from "drizzle-orm";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { appUrl, sendEmail } from "@/lib/email";

/*
 * Newsletter with double opt-in:
 *   sign up → "pending" + confirmation email → they press "Yes, subscribe me" → "active"
 * The same token is used in their unsubscribe link. The form always gives the same reply
 * ("check your inbox"), so it never reveals whether an address is already subscribed.
 */

const CONFIRM_LINK_DAYS = 7;
/** Don't resend a confirmation to the same address more often than this */
const RESEND_AFTER_MS = 10 * 60 * 1000;

const newToken = () => randomBytes(24).toString("base64url");

export const confirmUrl = (token: string) => `${appUrl()}/newsletter/confirm?token=${encodeURIComponent(token)}`;
export const unsubscribeUrl = (token: string) => `${appUrl()}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;

/** Headers for newsletter emails (one-click unsubscribe in Gmail and Yahoo, RFC 8058). */
export const listUnsubscribeHeaders = (token: string) => ({
  "List-Unsubscribe": `<${appUrl()}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

async function sendConfirmation(email: string, token: string) {
  const link = confirmUrl(token);
  await sendEmail({
    to: email,
    subject: "Please confirm your subscription — Greenway World Tours",
    text: [
      "Hello,",
      "",
      "Someone (hopefully you) asked to receive travel ideas and offers from Greenway World Tours.",
      "Open this link and press “Yes, subscribe me” to confirm:",
      link,
      "",
      `The link works for ${CONFIRM_LINK_DAYS} days. If you didn't ask for this, ignore this email and nothing will happen.`,
      "",
      "— Greenway World Tours",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#17352D;font-size:15px;line-height:1.6"><p>Hello,</p><p>Someone (hopefully you) asked to receive travel ideas and offers from Greenway World Tours.</p><p><a href="${link}" style="display:inline-block;background:#B7DF62;color:#17352D;font-weight:bold;padding:12px 22px;border-radius:999px;text-decoration:none">Confirm my subscription</a></p><p style="font-size:13px;color:#4A5E55">The link works for ${CONFIRM_LINK_DAYS} days. If you didn't ask for this, ignore this email and nothing will happen.</p><p>— Greenway World Tours</p></div>`,
  });
}

/** Sign up (or re-subscribe). Sends the confirmation email after the response. */
export async function subscribe(rawEmail: string, source = "footer") {
  const email = rawEmail.trim().toLowerCase();
  const [existing] = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, email)).limit(1);
  const now = new Date();

  if (!existing) {
    const token = newToken();
    await db.insert(newsletterSubscribers).values({ email, token, source, confirmationSentAt: now }).onConflictDoNothing();
    after(() => sendConfirmation(email, token));
    return;
  }
  if (existing.status === "active") return;

  // Pending (not confirmed yet) or unsubscribed (wants back in): a new link, but not too often
  const recentlySent = existing.confirmationSentAt && now.getTime() - existing.confirmationSentAt.getTime() < RESEND_AFTER_MS;
  if (existing.status === "pending" && recentlySent) return;
  const token = existing.status === "unsubscribed" ? newToken() : existing.token;
  await db
    .update(newsletterSubscribers)
    .set({ status: "pending", token, confirmationSentAt: now, unsubscribedAt: null, source })
    .where(eq(newsletterSubscribers.id, existing.id));
  after(() => sendConfirmation(email, token));
}

async function findByToken(token: string) {
  if (!token || token.length > 100 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  const [row] = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.token, token)).limit(1);
  return row ?? null;
}

export type ConfirmResult = "confirmed" | "already" | "expired" | "invalid";

export async function confirm(token: string): Promise<ConfirmResult> {
  const row = await findByToken(token);
  if (!row || row.status === "unsubscribed") return "invalid";
  if (row.status === "active") return "already";
  const sent = row.confirmationSentAt ?? row.createdAt;
  if (Date.now() - sent.getTime() > CONFIRM_LINK_DAYS * 86_400_000) return "expired";
  await db.update(newsletterSubscribers).set({ status: "active", confirmedAt: new Date() }).where(eq(newsletterSubscribers.id, row.id));
  return "confirmed";
}

export async function unsubscribe(token: string): Promise<"unsubscribed" | "invalid"> {
  const row = await findByToken(token);
  if (!row) return "invalid";
  if (row.status !== "unsubscribed") {
    await db.update(newsletterSubscribers).set({ status: "unsubscribed", unsubscribedAt: new Date() }).where(eq(newsletterSubscribers.id, row.id));
    await logActivity({ actorId: null, action: "newsletter.unsubscribe", summary: "A subscriber unsubscribed", entityType: "newsletter_subscriber", entityId: row.id });
  }
  return "unsubscribed";
}
