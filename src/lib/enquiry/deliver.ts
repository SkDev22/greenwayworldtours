import "server-only";
import { randomBytes } from "node:crypto";
import { Resend } from "resend";
import { env, features, isProd } from "@/lib/env";
import { writeClient } from "@/lib/sanity/client";
import { escapeHtml } from "@/lib/security/request";
import type { Enquiry } from "./schema";

/** Human-friendly, unguessable reference, e.g. GW-7K2Q9M. */
export function newReference(): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O/1/I/L
  const bytes = randomBytes(6);
  return "GW-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function summaryRows(e: Enquiry, tourTitle: string | null): [string, string][] {
  const when =
    e.dateMode === "exact" ? `${e.from} → ${e.to}` : `Flexible · ${e.month}`;
  return [
    ["Destination", e.dest],
    ["Tour", tourTitle ?? "Tailor-made"],
    ...(e.service ? ([["Service", e.service]] as [string, string][]) : []),
    ["Dates", when],
    ["Travellers", `${e.adults} adult(s)${e.children ? `, ${e.children} child(ren)` : ""}`],
    ["Style", e.styles.join(", ")],
    ["Budget (pp)", `USD ${e.budget.toLocaleString("en-US")}${e.budget >= 10000 ? "+" : ""}`],
    ["Hotel class", e.hotel],
    ["Name", e.name],
    ["Email", e.email],
    ["Phone / WhatsApp", `${e.cc} ${e.phone}`],
    ["Country", e.country],
    ["Message", e.msg || "—"],
  ];
}

function htmlTable(rows: [string, string][]): string {
  return `<table cellpadding="8" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#4A5E55;vertical-align:top;white-space:nowrap"><strong>${escapeHtml(k)}</strong></td><td style="color:#17352D;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

/**
 * Deliver an enquiry: store it in Sanity and email the team (plus a
 * confirmation to the traveller). Succeeds if at least one channel works.
 * Returns false when nothing could be delivered.
 */
export async function deliverEnquiry(e: Enquiry, ref: string, tourTitle: string | null, ipHash: string): Promise<boolean> {
  const rows = summaryRows(e, tourTitle);
  const results: boolean[] = [];

  // 1) Store in Sanity (read-only "Enquiries" inbox in the Studio).
  const sanity = writeClient();
  if (sanity) {
    results.push(
      await sanity
        .create({
          _type: "enquiry",
          reference: ref,
          status: "new",
          receivedAt: new Date().toISOString(),
          ...e,
          tourTitle: tourTitle ?? "",
          ipHash,
        })
        .then(() => true)
        .catch((err: Error) => {
          console.error(`[enquiry ${ref}] Sanity store failed:`, err.message);
          return false;
        }),
    );
  }

  // 2) Email the team + confirmation to the traveller.
  if (features.email) {
    const resend = new Resend(env.RESEND_API_KEY);
    const team = await resend.emails
      .send({
        from: env.ENQUIRY_FROM_EMAIL!,
        to: env.ENQUIRY_TO_EMAIL!,
        replyTo: e.email,
        subject: `New trip enquiry ${ref} — ${e.dest}${tourTitle ? ` · ${tourTitle}` : ""}`,
        html: `<h2 style="font-family:Arial,sans-serif;color:#17352D">New enquiry ${escapeHtml(ref)}</h2>${htmlTable(rows)}`,
        text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      })
      .then((r) => !r.error)
      .catch(() => false);
    if (!team) console.error(`[enquiry ${ref}] Team email failed.`);
    results.push(team);

    // Confirmation is best-effort and doesn't affect success.
    const first = e.name.split(/\s+/)[0];
    await resend.emails
      .send({
        from: env.ENQUIRY_FROM_EMAIL!,
        to: e.email,
        subject: `We've received your enquiry (${ref}) — Greenway World Tours`,
        html: `<div style="font-family:Arial,sans-serif;color:#17352D;font-size:15px;line-height:1.6"><p>Hi ${escapeHtml(first)},</p><p>Thank you for planning your journey with Greenway World Tours. A travel designer will reply within 24 hours with your tailored itinerary.</p><p>Your reference: <strong>${escapeHtml(ref)}</strong></p>${htmlTable(rows.slice(0, 8))}<p>— Greenway World Tours</p></div>`,
        text: `Hi ${first},\n\nThank you for your enquiry. We'll reply within 24 hours.\nReference: ${ref}\n\n— Greenway World Tours`,
      })
      .catch(() => null);
  }

  if (results.length === 0) {
    // Nothing configured. Fine in development; never silently drop leads in production.
    if (!isProd) {
      console.info(`[enquiry ${ref}] (dev) Not delivered — configure Resend and/or Sanity. Destination: ${e.dest}.`);
      return true;
    }
    console.error(`[enquiry ${ref}] No delivery channel configured.`);
    return false;
  }
  return results.some(Boolean);
}
