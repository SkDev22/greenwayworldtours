import { z } from "zod";

/**
 * Trip enquiry validation — shared by the Plan Your Trip form (instant
 * feedback) and the /api/enquiry route (the real security boundary).
 * Every field has a strict type, length and allow-list.
 */

export const DESTINATIONS = ["Sri Lanka", "Maldives", "India", "Other"] as const;
export const STYLES = ["Culture", "Nature & Wildlife", "Beach", "Spiritual", "Romantic", "Adventure"] as const;
export const HOTELS = ["Comfort", "Superior", "Luxury", "Boutique"] as const;
export const DIAL_CODES = ["+94", "+44", "+91", "+49", "+61", "+1", "+971", "+81", "+33", "+86", "+7", "+31"] as const;
/** Short labels for the dial-code pickers. */
export const DIAL_LABEL: Record<(typeof DIAL_CODES)[number], string> = {
  "+94": "LK +94", "+44": "UK +44", "+91": "IN +91", "+49": "DE +49", "+61": "AU +61", "+1": "US +1",
  "+971": "AE +971", "+81": "JP +81", "+33": "FR +33", "+86": "CN +86", "+7": "RU +7", "+31": "NL +31",
};
export const COUNTRIES = [
  "Sri Lanka",
  "United Kingdom",
  "India",
  "Germany",
  "Australia",
  "United States",
  "United Arab Emirates",
  "Japan",
  "France",
  "China",
  "Russia",
  "Netherlands",
  "Other",
] as const;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.");
/** No control characters (blocks header/log injection); trims whitespace. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v), "Contains invalid characters.");

export const enquirySchema = z
  .object({
    dest: z.enum(DESTINATIONS, { error: "Choose a destination to continue." }),
    tour: z.string().max(60).regex(/^[a-z0-9-]*$/).default(""),
    service: text(60).optional(),
    dateMode: z.enum(["exact", "flex"]),
    from: isoDate.or(z.literal("")).default(""),
    to: isoDate.or(z.literal("")).default(""),
    month: z.string().regex(/^([A-Z]{3} \d{2})?$/).default(""),
    adults: z.number().int().min(1).max(30),
    children: z.number().int().min(0).max(20),
    styles: z.array(z.enum(STYLES)).min(1, "Pick at least one travel style.").max(STYLES.length),
    budget: z.number().int().min(500).max(10000),
    hotel: z.enum(HOTELS),
    name: text(100).pipe(z.string().min(2, "Please enter your full name.")),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email, e.g. name@example.com.")),
    cc: z.enum(DIAL_CODES),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^[0-9 ()-]*$/, "Use digits only.")
      .refine((v) => v.replace(/\D/g, "").length >= 7, "Enter a phone or WhatsApp number (at least 7 digits).")
      .refine((v) => v.replace(/\D/g, "").length <= 15, "That number looks too long."),
    country: z.enum(COUNTRIES, { error: "Select your country of residence." }),
    msg: text(2000).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.dateMode === "exact") {
      if (!v.from || !v.to) {
        ctx.addIssue({ code: "custom", path: ["date"], message: "Add both departure and return dates — or switch to a flexible month." });
      } else {
        const today = new Date().toISOString().slice(0, 10);
        if (v.from < today) ctx.addIssue({ code: "custom", path: ["date"], message: "Your departure date is in the past." });
        else if (v.to <= v.from) ctx.addIssue({ code: "custom", path: ["date"], message: "Your return date needs to be after departure." });
      }
    } else if (!v.month) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Pick the month you would like to travel." });
    }
  });

export type Enquiry = z.infer<typeof enquirySchema>;

/** Extra anti-abuse fields sent alongside the enquiry (never stored). */
export const envelopeSchema = z.object({
  enquiry: z.unknown(),
  /** Honeypot — must be empty. */
  company: z.string().max(200).optional(),
  /** When the form was opened (ms). Submissions faster than a human are rejected. */
  startedAt: z.number().int().positive(),
  turnstileToken: z.string().max(2048).optional(),
});

/** Which fields belong to which wizard step (for per-step validation). */
export const STEP_FIELDS: (keyof Enquiry | "date")[][] = [
  ["dest", "tour"],
  ["dateMode", "from", "to", "month", "date", "adults", "children"],
  ["styles", "budget", "hotel"],
  ["name", "email", "cc", "phone", "country", "msg"],
  [],
];

/** Flatten zod issues to { field: firstMessage }. */
export function fieldErrors(issues: z.core.$ZodIssue[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}
