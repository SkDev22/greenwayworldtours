import "server-only";
import { randomBytes } from "node:crypto";
import { deliverEnquiry as deliver } from "@/lib/enquiries/store";
import type { Enquiry } from "./schema";

/** Human-friendly, unguessable reference, e.g. GW-7K2Q9M. */
export function newReference(): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O/1/I/L
  const bytes = randomBytes(6);
  return "GW-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/** The trip answers as label/value rows (team email and the console). */
export function tripRows(e: Enquiry, tourTitle: string | null): [string, string][] {
  const when = e.dateMode === "exact" ? `${e.from} → ${e.to}` : `Flexible · ${e.month}`;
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

/** Save a Plan Your Trip enquiry and notify the team. Returns false when nothing could be delivered. */
export async function deliverEnquiry(e: Enquiry, ref: string, tourTitle: string | null): Promise<boolean> {
  const rows = tripRows(e, tourTitle);
  return deliver(
    {
      ref,
      kind: "Trip",
      name: e.name,
      email: e.email,
      cc: e.cc,
      phone: e.phone,
      country: e.country,
      subject: e.dest,
      tourSlug: e.tour || null,
      tourTitle,
      replyVia: null,
      message: e.msg,
      details: {
        service: e.service ?? null,
        dateMode: e.dateMode,
        from: e.from,
        to: e.to,
        month: e.month,
        adults: e.adults,
        children: e.children,
        styles: e.styles,
        budget: e.budget,
        hotel: e.hotel,
      },
    },
    rows,
    {
      teamSubject: `New trip enquiry ${ref} — ${e.dest}${tourTitle ? ` · ${tourTitle}` : ""}`,
      visitorSubject: `We've received your enquiry (${ref}) — Greenway World Tours`,
      visitorLine: "Thank you for planning your journey with Greenway World Tours. A travel designer will reply within 24 hours with your tailored itinerary.",
      visitorRows: rows.slice(0, 8),
    },
  );
}
