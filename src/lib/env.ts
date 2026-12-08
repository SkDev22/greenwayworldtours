import "server-only";
import { z } from "zod";

/**
 * Server-side environment. Importing this file from a Client Component fails
 * the build (`server-only`), so secrets can never be bundled for the browser.
 *
 * Every integration is optional so the site runs locally with zero config:
 *  - no Sanity  → seed content from src/content/seed
 *  - no Resend  → enquiries are logged (dev) or rejected (production)
 *  - no Turnstile → bot check skipped (dev only; required in production)
 */
const optional = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),

  SANITY_PROJECT_ID: optional.pipe(z.string().regex(/^[a-z0-9-]+$/).optional()),
  SANITY_DATASET: z.string().regex(/^[a-z0-9_-]+$/).default("production"),
  SANITY_API_VERSION: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default("2026-01-01"),
  /** Read token — only needed if the dataset is private. */
  SANITY_READ_TOKEN: optional,
  /** Write token (Editor role) — used ONLY to store enquiries/subscribers. */
  SANITY_WRITE_TOKEN: optional,
  /** Shared secret for the Sanity → /api/revalidate webhook. */
  SANITY_WEBHOOK_SECRET: optional,

  RESEND_API_KEY: optional,
  ENQUIRY_TO_EMAIL: optional.pipe(z.email().optional()),
  ENQUIRY_FROM_EMAIL: optional,

  TURNSTILE_SECRET_KEY: optional,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Fail fast with a readable message — never print the values themselves.
  const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(`Invalid environment variables: ${fields}. See .env.example.`);
}

export const env = parsed.data;

export const isProd = env.NODE_ENV === "production";

export const features = {
  sanity: Boolean(env.SANITY_PROJECT_ID),
  sanityWrite: Boolean(env.SANITY_PROJECT_ID && env.SANITY_WRITE_TOKEN),
  email: Boolean(env.RESEND_API_KEY && env.ENQUIRY_TO_EMAIL && env.ENQUIRY_FROM_EMAIL),
  turnstile: Boolean(env.TURNSTILE_SECRET_KEY && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
};
