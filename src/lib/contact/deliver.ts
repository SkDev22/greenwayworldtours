import "server-only";
import { Resend } from "resend";
import { env, features, isProd } from "@/lib/env";
import { writeClient } from "@/lib/sanity/client";
import { escapeHtml } from "@/lib/security/request";
import type { ContactMessage } from "./schema";

function rows(m: ContactMessage): [string, string][] {
  return [
    ["Topic", m.topic],
    ["Name", m.name],
    ["Email", m.email],
    ["Phone / WhatsApp", m.phone ? `${m.cc} ${m.phone}` : "—"],
    ["Reply via", m.replyVia],
    ["Message", m.message],
  ];
}

function htmlTable(r: [string, string][]): string {
  return `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${r
    .map(
      ([k, v]) =>
        `<tr><td style="color:#4A5E55;vertical-align:top;white-space:nowrap"><strong>${escapeHtml(k)}</strong></td><td style="color:#17352D;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

/**
 * Deliver a contact message: store it in Sanity ("Contact messages" inbox)
 * and email the team, plus a short confirmation to the sender. Succeeds if
 * at least one channel works; returns false when nothing could be delivered.
 */
export async function deliverContact(m: ContactMessage, ref: string, ipHash: string): Promise<boolean> {
  const r = rows(m);
  const results: boolean[] = [];

  const sanity = writeClient();
  if (sanity) {
    results.push(
      await sanity
        .create({ _type: "contactMessage", reference: ref, status: "new", receivedAt: new Date().toISOString(), ...m, ipHash })
        .then(() => true)
        .catch((err: Error) => {
          console.error(`[contact ${ref}] Sanity store failed:`, err.message);
          return false;
        }),
    );
  }

  if (features.email) {
    const resend = new Resend(env.RESEND_API_KEY);
    const team = await resend.emails
      .send({
        from: env.ENQUIRY_FROM_EMAIL!,
        to: env.ENQUIRY_TO_EMAIL!,
        replyTo: m.email,
        subject: `New message ${ref} — ${m.topic}`,
        html: `<h2 style="font-family:Arial,sans-serif;color:#17352D">Contact form · ${escapeHtml(ref)}</h2>${htmlTable(r)}`,
        text: r.map(([k, v]) => `${k}: ${v}`).join("\n"),
      })
      .then((x) => !x.error)
      .catch(() => false);
    if (!team) console.error(`[contact ${ref}] Team email failed.`);
    results.push(team);

    const first = m.name.split(/\s+/)[0];
    await resend.emails
      .send({
        from: env.ENQUIRY_FROM_EMAIL!,
        to: m.email,
        subject: `We've received your message (${ref}) — Greenway World Tours`,
        html: `<div style="font-family:Arial,sans-serif;color:#17352D;font-size:15px;line-height:1.6"><p>Hi ${escapeHtml(first)},</p><p>Thanks for getting in touch. A member of our team will reply within 24 hours.</p><p>Your reference: <strong>${escapeHtml(ref)}</strong></p><p>— Greenway World Tours</p></div>`,
        text: `Hi ${first},\n\nThanks for getting in touch. We'll reply within 24 hours.\nReference: ${ref}\n\n— Greenway World Tours`,
      })
      .catch(() => null);
  }

  if (results.length === 0) {
    if (!isProd) {
      console.info(`[contact ${ref}] (dev) Not delivered — configure Resend and/or Sanity. Topic: ${m.topic}.`);
      return true;
    }
    console.error(`[contact ${ref}] No delivery channel configured.`);
    return false;
  }
  return results.some(Boolean);
}
