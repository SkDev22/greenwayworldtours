import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

/*
 * drizzle-kit runs outside Next.js, so it loads the env file itself (default .env.local;
 * set ENV_FILE to use another, e.g. ENV_FILE=.env.production.local).
 *
 *   pnpm db:generate  → writes SQL migrations into drizzle/ from src/lib/db/*.ts (no database needed)
 *   pnpm db:migrate   → applies them to the Neon database in DATABASE_URL
 *
 * The local development database applies new migrations itself when `pnpm dev` starts.
 */
const envFile = process.env.ENV_FILE || ".env.local";
config({ path: envFile, quiet: true });

const url = process.env.DATABASE_URL?.trim() ?? "";

export default defineConfig({
  schema: ["./src/lib/db/schema.ts", "./src/lib/db/auth-schema.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  ...(url ? { dbCredentials: { url } } : {}),
  strict: true,
  verbose: true,
});
