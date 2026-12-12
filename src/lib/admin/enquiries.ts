import type { BadgeTone } from "@/components/admin/ui";

/** Shared by the inbox (browser) and server code. */
export const STATUSES = ["New", "Contacted", "Quoted", "Booked", "Closed"] as const;
export type EnquiryStatus = (typeof STATUSES)[number];

export const STATUS_TONE: Record<EnquiryStatus, BadgeTone> = {
  New: "lime",
  Contacted: "teal",
  Quoted: "amber",
  Booked: "forest",
  Closed: "muted",
};

export const STATUS_HELP: Record<EnquiryStatus, string> = {
  New: "Nobody has replied yet",
  Contacted: "We've replied or called",
  Quoted: "A price or itinerary has been sent",
  Booked: "The traveller confirmed",
  Closed: "Finished: travelled, not going ahead, or a duplicate",
};

export const CLOSED_REASONS = ["Travelled", "Not interested", "Booked elsewhere", "No reply", "Duplicate", "Spam"] as const;
