import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * Field names match the website's domain types (src/content/types.ts), so
 * GROQ projections map 1:1. Change both together.
 */

const order = defineField({ name: "order", title: "Display order", type: "number", initialValue: 10 });

/** Photo with alt text. `slot` keeps the local-file fallback working. */
export const photo = defineType({
  name: "photo",
  title: "Photo",
  type: "object",
  fields: [
    defineField({ name: "image", type: "image", options: { hotspot: true } }),
    defineField({ name: "alt", title: "Alt text (describe the photo)", type: "string", validation: (r) => r.required().max(160) }),
    defineField({ name: "label", title: "Short caption", type: "string", validation: (r) => r.max(60) }),
    defineField({ name: "slot", title: "Local image slot (advanced)", type: "string", description: "e.g. tours/nature/1 — used if no image is uploaded." }),
    defineField({ name: "c1", title: "Placeholder colour 1", type: "string", initialValue: "#C9D8B4" }),
    defineField({ name: "c2", title: "Placeholder colour 2", type: "string", initialValue: "#4C7A55" }),
  ],
  preview: { select: { title: "alt", media: "image" } },
});

const airport = defineType({
  name: "airport",
  type: "object",
  fields: [
    defineField({ name: "code", title: "Code (e.g. CMB)", type: "string", validation: (r) => r.required().max(6) }),
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
  ],
});

export const tour = defineType({
  name: "tour",
  title: "Tour",
  type: "document",
  groups: [
    { name: "main", title: "Main", default: true },
    { name: "itinerary", title: "Itinerary & map" },
    { name: "details", title: "Inclusions, stays & FAQ" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({ name: "title", type: "string", group: "main", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", group: "main", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({ name: "titleEmphasis", title: "Words in italic (from the title)", type: "string", group: "main" }),
    defineField({ name: "code", title: "Tour code (e.g. GW 101)", type: "string", group: "main", validation: (r) => r.required() }),
    defineField({ name: "days", type: "number", group: "main", validation: (r) => r.required().min(1) }),
    defineField({ name: "nights", type: "number", group: "main", validation: (r) => r.required().min(0) }),
    defineField({
      name: "category",
      type: "string",
      group: "main",
      options: { list: ["Culture", "Romantic", "Spiritual", "Nature", "Discovery"] },
      validation: (r) => r.required(),
    }),
    defineField({ name: "className", title: "Class label (e.g. Culture & Adventure)", type: "string", group: "main" }),
    defineField({ name: "from", type: "airport", group: "main" }),
    defineField({ name: "to", type: "airport", group: "main" }),
    defineField({ name: "via", title: "Via codes (e.g. SIG·KDY·ELLA)", type: "string", group: "main" }),
    defineField({
      name: "regions",
      type: "array",
      group: "main",
      of: [{ type: "string" }],
      options: { list: ["Cultural Triangle", "Hill Country", "South Coast", "East Coast", "North", "Wildlife Parks"] },
    }),
    defineField({ name: "popularity", title: "Popularity (1 = most popular)", type: "number", group: "main", initialValue: 10 }),
    defineField({ name: "priceFrom", title: "Price from (USD per person)", type: "number", group: "main", description: "Leave empty to show “From USD —”." }),
    defineField({ name: "summary", title: "Card summary", type: "text", rows: 2, group: "main", validation: (r) => r.max(200) }),
    defineField({ name: "description", title: "Overview", type: "text", rows: 4, group: "main" }),
    defineField({
      name: "overviewHeading",
      type: "object",
      group: "main",
      fields: [
        { name: "text", type: "string" },
        { name: "emphasis", title: "Italic part", type: "string" },
      ],
    }),
    defineField({
      name: "facts",
      type: "object",
      group: "main",
      fields: [
        { name: "boardsAt", title: "Starts at", type: "string" },
        { name: "landsAt", title: "Ends at", type: "string" },
        { name: "style", type: "string" },
      ],
    }),
    defineField({ name: "highlights", type: "array", group: "main", of: [{ type: "string" }] }),
    defineField({ name: "gallery", title: "Photos (first is the card image)", type: "array", group: "main", of: [{ type: "photo" }] }),
    defineField({
      name: "itinerary",
      type: "array",
      group: "itinerary",
      of: [
        defineArrayMember({
          type: "object",
          name: "step",
          fields: [
            { name: "days", title: "Days [first, last]", type: "array", of: [{ type: "number" }], validation: (r) => r.required().length(2) },
            { name: "code", title: "Route code (e.g. SIG → KDY)", type: "string" },
            { name: "title", type: "string" },
            { name: "summary", type: "text", rows: 3 },
            { name: "details", type: "array", of: [{ type: "string" }] },
          ],
          preview: { select: { title: "title", subtitle: "code" } },
        }),
      ],
    }),
    defineField({
      name: "stops",
      title: "Map stops",
      type: "array",
      group: "itinerary",
      of: [
        defineArrayMember({
          type: "object",
          name: "stop",
          fields: [
            { name: "name", type: "string" },
            { name: "location", type: "geopoint" },
            { name: "step", title: "Itinerary step number", type: "number" },
            { name: "hideLabel", type: "boolean" },
            { name: "side", title: "Label side", type: "string", options: { list: ["l", "r"] } },
          ],
          preview: { select: { title: "name", subtitle: "step" } },
        }),
      ],
    }),
    defineField({
      name: "stays",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "object", name: "stay", fields: [{ name: "where", type: "string" }, { name: "nights", type: "number" }] })],
    }),
    defineField({ name: "inclusions", type: "array", group: "details", of: [{ type: "string" }] }),
    defineField({ name: "exclusions", type: "array", group: "details", of: [{ type: "string" }] }),
    defineField({
      name: "faqs",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "object", name: "faq", fields: [{ name: "q", title: "Question", type: "string" }, { name: "a", title: "Answer", type: "text" }] })],
    }),
    defineField({
      name: "seo",
      type: "object",
      group: "seo",
      fields: [
        { name: "title", type: "string", validation: (r) => r.max(70) },
        { name: "description", type: "text", rows: 2, validation: (r) => r.max(160) },
      ],
    }),
  ],
  preview: { select: { title: "title", subtitle: "code", media: "gallery.0.image" } },
});

export const destination = defineType({
  name: "destination",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "name" } }),
    defineField({ name: "scope", type: "string", options: { list: ["sri-lanka", "world"] }, initialValue: "sri-lanka" }),
    defineField({ name: "tag", type: "string" }),
    defineField({ name: "coord", title: "Coordinates text", type: "string" }),
    defineField({ name: "bestTime", title: "Best time (e.g. JAN–APR)", type: "string" }),
    defineField({ name: "image", type: "photo" }),
    order,
  ],
});

export const service = defineType({
  name: "service",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "icon", title: "Icon name (Material Symbols)", type: "string" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    order,
  ],
});

export const experience = defineType({
  name: "experience",
  type: "document",
  fields: [defineField({ name: "name", type: "string" }), defineField({ name: "where", type: "string" }), defineField({ name: "image", type: "photo" }), order],
});

export const testimonial = defineType({
  name: "testimonial",
  title: "Travel story",
  type: "document",
  fields: [
    defineField({ name: "published", title: "Show on website", type: "boolean", initialValue: false, description: "Only publish real, verified reviews." }),
    defineField({ name: "name", type: "string" }),
    defineField({ name: "country", type: "string" }),
    defineField({ name: "countryCode", title: "Country code (e.g. GB)", type: "string" }),
    defineField({ name: "tour", type: "string" }),
    defineField({ name: "date", title: "Date (e.g. 03·2026)", type: "string" }),
    defineField({ name: "rating", type: "number", initialValue: 5, validation: (r) => r.min(1).max(5) }),
    defineField({ name: "quote", type: "text", rows: 3 }),
    defineField({ name: "image", type: "photo" }),
    order,
  ],
});

export const galleryItem = defineType({
  name: "galleryItem",
  type: "document",
  fields: [
    defineField({ name: "caption", type: "string" }),
    defineField({ name: "aspect", type: "string", options: { list: ["4/5", "1/1", "3/4", "5/4"] }, initialValue: "4/5" }),
    defineField({ name: "image", type: "photo" }),
    order,
  ],
});

export const stat = defineType({
  name: "stat",
  type: "document",
  fields: [
    defineField({ name: "flight", type: "string" }),
    defineField({ name: "label", type: "string" }),
    defineField({ name: "value", type: "string" }),
    defineField({ name: "status", type: "string", options: { list: ["ON TIME", "BOARDING", "LANDED"] } }),
    order,
  ],
});

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", initialValue: "Greenway World Tours" }),
    defineField({ name: "phoneDisplay", type: "string" }),
    defineField({ name: "phoneE164", title: "Phone (international, e.g. +94377100170)", type: "string" }),
    defineField({ name: "whatsappNumber", title: "WhatsApp number (digits only)", type: "string" }),
    defineField({ name: "email", type: "string" }),
    defineField({ name: "address", type: "array", of: [{ type: "string" }] }),
    defineField({
      name: "socials",
      type: "array",
      of: [defineArrayMember({ type: "object", name: "social", fields: [{ name: "label", type: "string" }, { name: "href", type: "url" }] })],
    }),
  ],
});

/** Created by the website's /api/enquiry. Read-only except the status. */
export const enquiry = defineType({
  name: "enquiry",
  type: "document",
  readOnly: ({ currentUser }) => !currentUser?.roles.some((r) => r.name === "administrator"),
  fields: [
    defineField({ name: "status", type: "string", options: { list: ["new", "contacted", "quoted", "booked", "closed"] }, readOnly: false }),
    defineField({ name: "reference", type: "string" }),
    defineField({ name: "receivedAt", type: "datetime" }),
    ...["dest", "tour", "tourTitle", "service", "dateMode", "from", "to", "month", "hotel", "name", "email", "cc", "phone", "country", "ipHash"].map((n) =>
      defineField({ name: n, type: "string" }),
    ),
    defineField({ name: "adults", type: "number" }),
    defineField({ name: "children", type: "number" }),
    defineField({ name: "budget", type: "number" }),
    defineField({ name: "styles", type: "array", of: [{ type: "string" }] }),
    defineField({ name: "msg", title: "Message", type: "text" }),
  ],
  preview: { select: { title: "name", subtitle: "reference", status: "status" } },
});

/** Created by the website's /api/contact. Read-only except the status. */
export const contactMessage = defineType({
  name: "contactMessage",
  title: "Contact message",
  type: "document",
  readOnly: ({ currentUser }) => !currentUser?.roles.some((r) => r.name === "administrator"),
  fields: [
    defineField({ name: "status", type: "string", options: { list: ["new", "replied", "closed"] }, readOnly: false }),
    defineField({ name: "reference", type: "string" }),
    defineField({ name: "receivedAt", type: "datetime" }),
    ...["topic", "name", "email", "cc", "phone", "replyVia", "ipHash"].map((n) => defineField({ name: n, type: "string" })),
    defineField({ name: "message", type: "text" }),
  ],
  preview: { select: { title: "name", subtitle: "topic" } },
});

export const subscriber = defineType({
  name: "subscriber",
  type: "document",
  readOnly: true,
  fields: [defineField({ name: "email", type: "string" }), defineField({ name: "subscribedAt", type: "datetime" })],
});

export const schemaTypes = [photo, airport, tour, destination, service, experience, testimonial, galleryItem, stat, siteSettings, enquiry, contactMessage, subscriber];
