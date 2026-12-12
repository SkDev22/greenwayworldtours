import "server-only";
import { z } from "zod";

/**
 * Server-side environment. Importing this file from a Client Component fails
 * the build (`server-only`), so secrets can never be bundled for the browser.
 *
 * Every integration is optional so the site runs locally with zero config:
 *  - no DATABASE_URL → a local PGlite database in development; built-in content in production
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

  /** Neon PostgreSQL connection string (pooled). Optional locally: a PGlite database is used. */
  DATABASE_URL: optional,
  /** Signs staff sessions and encrypts two-factor secrets. Required in production with a database. */
  BETTER_AUTH_SECRET: optional.pipe(z.string().min(32, "must be at least 32 characters").optional()),
  /** The site's public address, e.g. https://www.greenwayworldtours.lk (defaults to NEXT_PUBLIC_SITE_URL). */
  BETTER_AUTH_URL: optional.pipe(z.url().optional()),
  /** Protects the daily clean-up job (/api/cron/daily). */
  CRON_SECRET: optional.pipe(z.string().min(32, "must be at least 32 characters").optional()),

  RESEND_API_KEY: optional,
  /** Fallback staff inbox(es), comma-separated; Admin → Settings → Notifications takes priority. */
  ENQUIRY_TO_EMAIL: optional,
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
  email: Boolean(env.RESEND_API_KEY && env.ENQUIRY_FROM_EMAIL),
  turnstile: Boolean(env.TURNSTILE_SECRET_KEY && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
};
