import "server-only";
import { db, hasDb } from "@/lib/db";
import { enquiries, enquiryEvents } from "@/lib/db/schema";
import { getContent } from "@/lib/content";
import { appUrl, emailConfigured, sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/security/request";

/*
 * Saving website enquiries (Plan Your Trip and the contact form) and telling the team.
 * An enquiry counts as delivered when it's saved in the database or the team email is sent,
 * so a lead is never lost when one of the two is down.
 */

export type NewEnquiry = {
  ref: string;
  kind: "Trip" | "Contact";
  name: string;
  email: string;
  /** Dial code and number as typed, e.g. "+94" and "077 123 4567"; number may be empty */
  cc: string;
  phone: string;
  country?: string;
  subject: string;
  tourSlug?: string | null;
  tourTitle?: string | null;
  replyVia?: string | null;
  message: string;
  details?: Record<string, unknown> | null;
};

/** "+94" + "077 123 4567" → "94771234567" (the trunk 0 is dropped), for WhatsApp links. */
export function phoneDigits(cc: string, phone: string): string {
  const local = phone.replace(/\D/g, "");
  if (!local) return "";
  return cc.replace(/\D/g, "") + local.replace(/^0+/, "");
}

async function save(e: NewEnquiry): Promise<boolean> {
  if (!hasDb) return false;
  try {
    const [row] = await db
      .insert(enquiries)
      .values({
        ref: e.ref,
        kind: e.kind,
        name: e.name,
        email: e.email,
        phone: e.phone ? `${e.cc} ${e.phone}` : "",
        phoneDigits: phoneDigits(e.cc, e.phone),
        country: e.country ?? "",
        subject: e.subject,
        tourSlug: e.tourSlug || null,
        tourTitle: e.tourTitle || null,
        replyVia: e.replyVia || null,
        message: e.message,
        details: e.details ?? null,
      })
      .returning({ id: enquiries.id });
    await db.insert(enquiryEvents).values({ enquiryId: row.id, type: "created", body: "Received from the website" });
    return true;
  } catch (err) {
    console.error(`[enquiry ${e.ref}] could not be saved:`, (err as Error).message);
    return false;
  }
}

/** Who gets new enquiries: Admin → Settings → Notifications, else ENQUIRY_TO_EMAIL. */
export async function staffRecipients(): Promise<string[]> {
  const saved = (await getContent("notifications")).emails;
  if (saved.length) return saved;
  return (process.env.ENQUIRY_TO_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function table(rows: [string, string][]): string {
  return `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#4A5E55;vertical-align:top;white-space:nowrap"><strong>${escapeHtml(k)}</strong></td><td style="color:#17352D;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

/**
 * Save the enquiry, email the team (Reply goes straight to the visitor) and send the visitor a
 * confirmation. `rows` are the details shown in the team email; `visitorRows` (optional) are
 * repeated in the confirmation. Returns false when nothing could be delivered.
 */
export async function deliverEnquiry(
  e: NewEnquiry,
  rows: [string, string][],
  mail: { teamSubject: string; visitorSubject: string; visitorLine: string; visitorRows?: [string, string][] },
): Promise<boolean> {
  const saved = await save(e);
  let emailed = false;

  if (emailConfigured()) {
    const to = await staffRecipients();
    const link = `${appUrl()}/admin/enquiries?ref=${encodeURIComponent(e.ref)}`;
    if (to.length) {
      emailed = await sendEmail({
        to,
        replyTo: e.email,
        subject: mail.teamSubject,
        html: `<h2 style="font-family:Arial,sans-serif;color:#17352D">${escapeHtml(e.kind === "Trip" ? "New trip enquiry" : "New message")} ${escapeHtml(e.ref)}</h2>${table(rows)}${saved ? `<p style="font-family:Arial,sans-serif;font-size:14px"><a href="${escapeHtml(link)}">Open in the staff console</a></p>` : ""}`,
        text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") + (saved ? `\n\nOpen in the staff console: ${link}` : ""),
      });
    } else {
      console.warn(`[enquiry ${e.ref}] no staff email: add recipients in Admin → Settings → Notifications or set ENQUIRY_TO_EMAIL.`);
    }

    // The visitor's confirmation is best-effort and doesn't affect success.
    const first = e.name.split(/\s+/)[0];
    await sendEmail({
      to: e.email,
      subject: mail.visitorSubject,
      html: `<div style="font-family:Arial,sans-serif;color:#17352D;font-size:15px;line-height:1.6"><p>Hi ${escapeHtml(first)},</p><p>${escapeHtml(mail.visitorLine)}</p><p>Your reference: <strong>${escapeHtml(e.ref)}</strong></p>${mail.visitorRows ? table(mail.visitorRows) : ""}<p>— Greenway World Tours</p></div>`,
      text: `Hi ${first},\n\n${mail.visitorLine}\nReference: ${e.ref}\n\n— Greenway World Tours`,
    });
  }

  if (saved || emailed) return true;
  if (process.env.NODE_ENV !== "production" && !hasDb && !emailConfigured()) {
    console.info(`[enquiry ${e.ref}] (dev) not delivered: no database and no email configured.`);
    return true;
  }
  console.error(`[enquiry ${e.ref}] could not be saved or emailed.`);
  return false;
}
