import { z } from "zod";
import { DIAL_CODES } from "@/lib/enquiry/schema";

/**
 * Contact form validation — shared by the /contact form (instant feedback)
 * and /api/contact (the real security boundary). Strict types, lengths and
 * allow-lists on every field.
 */

export const TOPICS = [
  "Sri Lanka tour",
  "Flights",
  "Hotels",
  "Visa assistance",
  "Group & corporate",
  "Feedback",
  "Something else",
] as const;

export const REPLY_VIA = ["Email", "Phone call", "WhatsApp"] as const;

/** No control characters (blocks header/log injection); trims whitespace. */
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v), "Contains invalid characters.");

export const contactSchema = z
  .object({
    name: text(100).pipe(z.string().min(2, "Please enter your name.")),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email, e.g. name@example.com.")),
    cc: z.enum(DIAL_CODES),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^[0-9 ()-]*$/, "Use digits only.")
      .refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "Enter at least 7 digits — or leave it empty.")
      .refine((v) => v.replace(/\D/g, "").length <= 15, "That number looks too long.")
      .default(""),
    topic: z.enum(TOPICS, { error: "Choose what your message is about." }),
    replyVia: z.enum(REPLY_VIA),
    message: text(2000).pipe(z.string().min(10, "Tell us a little more (at least 10 characters).")),
  })
  .superRefine((v, ctx) => {
    if (v.replyVia !== "Email" && !v.phone) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: `Add a number so we can reply by ${v.replyVia === "WhatsApp" ? "WhatsApp" : "phone"}.` });
    }
  });

export type ContactMessage = z.infer<typeof contactSchema>;
