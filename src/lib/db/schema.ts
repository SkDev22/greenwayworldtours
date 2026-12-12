import { boolean, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Tour } from "../../content/types";
import { user } from "./auth-schema";

/*
 * Database schema for the website and the staff console (/admin).
 *
 * After changing this file:
 *   pnpm db:generate   → writes a SQL migration into drizzle/ (read it, commit it)
 *   pnpm db:migrate    → applies it to the database in DATABASE_URL
 * The local development database (PGlite) applies new migrations by itself on start.
 */

/* ---------- Enquiries ---------- */

/** Trip = Plan Your Trip wizard · Contact = the contact page form */
export const enquiryKind = pgEnum("enquiry_kind", ["Trip", "Contact"]);
/** The journey from first message to travel. "Closed" carries a reason (travelled, not interested, …). */
export const enquiryStatus = pgEnum("enquiry_status", ["New", "Contacted", "Quoted", "Booked", "Closed"]);
export const enquiryEventType = pgEnum("enquiry_event_type", ["created", "status", "note", "assigned"]);

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Reference shown to the visitor, e.g. GW-7K2Q9M */
    ref: text("ref").notNull().unique(),
    kind: enquiryKind("kind").notNull(),
    status: enquiryStatus("status").notNull().default("New"),

    name: text("name").notNull(),
    email: text("email").notNull(),
    /** With dial code, as typed, e.g. "+94 77 123 4567"; empty when not given */
    phone: text("phone").notNull().default(""),
    /** Digits only with country code, for WhatsApp links, e.g. "94771234567" */
    phoneDigits: text("phone_digits").notNull().default(""),
    country: text("country").notNull().default(""),
    /** Trip: destination ("Sri Lanka", "Maldives", …) · Contact: topic */
    subject: text("subject").notNull(),
    tourSlug: text("tour_slug"),
    tourTitle: text("tour_title"),
    replyVia: text("reply_via"),
    message: text("message").notNull().default(""),
    /** Trip wizard answers (dates, travellers, styles, budget, hotel) */
    details: jsonb("details").$type<Record<string, unknown>>(),

    assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
    closedReason: text("closed_reason"),
    firstContactedAt: timestamp("first_contacted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [
    index("enquiries_created_idx").on(t.createdAt),
    index("enquiries_status_created_idx").on(t.status, t.createdAt),
    index("enquiries_email_idx").on(t.email),
  ],
);

/** Timeline of each enquiry: received, status changes, notes, assignments. */
export const enquiryEvents = pgTable(
  "enquiry_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    enquiryId: uuid("enquiry_id")
      .notNull()
      .references(() => enquiries.id, { onDelete: "cascade" }),
    type: enquiryEventType("type").notNull(),
    body: text("body"),
    fromStatus: enquiryStatus("from_status"),
    toStatus: enquiryStatus("to_status"),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("enquiry_events_enquiry_idx").on(t.enquiryId, t.createdAt)],
);

export type EnquiryRow = typeof enquiries.$inferSelect;

/* ---------- Security ---------- */

/**
 * Form rate limiting shared by every server instance: one row per (form + hashed IP, time window).
 * Only a one-way hash of the IP is stored; the daily job deletes rows older than a day.
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);

/**
 * Activity log: who changed what, and when (Admin → Activity).
 * `security` rows (sign-ins, failed sign-ins, password and 2FA changes) are visible to super admins only.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    security: boolean("security").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt), index("audit_log_security_created_idx").on(t.security, t.createdAt)],
);

/* ---------- Website content ---------- */

/**
 * Editable settings and content lists, one row per key ("site", "hours", "notifications", "system",
 * "testimonials", "destinations", …). Each value is checked against the Zod schema for its key
 * (src/lib/cms/schemas.ts) before saving and again when read; a missing or invalid row falls back
 * to the built-in content in src/content/seed.
 */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const tourStatus = pgEnum("tour_status", ["draft", "published"]);

/**
 * Island tours. `data` holds the whole tour (itinerary, route map stops, stays, FAQs, photos) in
 * the shape of the `Tour` type, checked with tourSchema before saving. Until the first tour is
 * saved here, the website shows the built-in tours in src/content/seed/tours.ts.
 */
export const tours = pgTable(
  "tours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    status: tourStatus("status").notNull().default("draft"),
    sortOrder: integer("sort_order").notNull().default(0),
    data: jsonb("data").$type<Tour>().notNull(),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [index("tours_status_order_idx").on(t.status, t.sortOrder)],
);

/**
 * Uploaded photos, stored in the database after being rotated, resized to fit 2000×2000 and
 * converted to WebP (roughly 100–400 KB each). Served publicly from /media/<id>.
 */
export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Base64-encoded image bytes */
    data: text("data").notNull(),
    contentType: text("content_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    bytes: integer("bytes").notNull(),
    alt: text("alt").notNull().default(""),
    filename: text("filename"),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_created_idx").on(t.createdAt)],
);

/* ---------- Newsletter ---------- */

export const subscriberStatus = pgEnum("subscriber_status", ["pending", "active", "unsubscribed"]);

/**
 * Newsletter sign-ups (double opt-in): "pending" until the person confirms from the email.
 * The token is used in their confirm and unsubscribe links.
 */
export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    status: subscriberStatus("status").notNull().default("pending"),
    token: text("token").notNull().unique(),
    source: text("source").notNull().default("footer"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    confirmationSentAt: timestamp("confirmation_sent_at", { withTimezone: true }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  },
  (t) => [index("newsletter_status_idx").on(t.status, t.createdAt)],
);
