import { Resend } from "resend";

/*
 * Sending email through Resend. Not "server-only" (src/lib/auth imports the security alerts that use it),
 * but only ever import it from server code.
 *
 *   RESEND_API_KEY      – without it, emails are skipped and logged
 *   ENQUIRY_FROM_EMAIL  – sender on a domain verified in Resend, e.g.
 *                         "Greenway World Tours <enquiries@greenwayworldtours.lk>"
 *   ENQUIRY_TO_EMAIL    – fallback staff inbox; Admin → Settings → Notifications takes priority
 */

let client: Resend | null = null;

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.ENQUIRY_FROM_EMAIL);
}

export type Mail = { to: string | string[]; subject: string; text: string; html?: string; replyTo?: string };

/** Send one email. Returns true when Resend accepted it. Never throws. */
export async function sendEmail(mail: Mail): Promise<boolean> {
  if (!emailConfigured()) {
    console.info(`[email] skipped (Resend is not configured): ${mail.subject}`);
    return false;
  }
  client ??= new Resend(process.env.RESEND_API_KEY);
  try {
    const { error } = await client.emails.send({
      from: process.env.ENQUIRY_FROM_EMAIL!,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      ...(mail.html ? { html: mail.html } : {}),
      ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    });
    if (error) console.error(`[email] "${mail.subject}" failed:`, error.message);
    return !error;
  } catch (e) {
    console.error(`[email] "${mail.subject}" failed:`, (e as Error).message);
    return false;
  }
}

/** Public site address without a trailing slash, for links in emails. */
export function appUrl(): string {
  return (process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
