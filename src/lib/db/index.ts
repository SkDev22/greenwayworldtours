import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as appSchema from "./schema";
import * as authSchema from "./auth-schema";

/*
 * The database connection. Only import this from server code (server actions, route handlers,
 * server components, scripts). Not "server-only" so the scripts/ folder can use it.
 *
 *  - DATABASE_URL set (Neon)      → Neon over HTTP: fast one-off queries on serverless. No interactive
 *                                   transactions: keep each change to one statement.
 *  - Development, no DATABASE_URL → the local PGlite database that `pnpm dev` serves on
 *                                   127.0.0.1:54329 (scripts/dev.mjs), over a normal Postgres connection.
 *  - Production, no DATABASE_URL  → no database: the website shows its built-in content and the
 *                                   console explains what to set up (`hasDb` is false).
 */

export const schema = { ...appSchema, ...authSchema };
export type Db = NeonHttpDatabase<typeof schema>;

const remoteUrl = process.env.DATABASE_URL?.trim() || "";
const localUrl =
  process.env.NODE_ENV === "production"
    ? ""
    : process.env.LOCAL_DATABASE_URL?.trim() || `postgres://postgres:postgres@127.0.0.1:${process.env.LOCAL_DB_PORT || 54329}/postgres`;

type Holder = { __gwtLocalPool?: Pool };

function connect(): Db | null {
  if (remoteUrl) return drizzleNeon({ client: neon(remoteUrl), schema });
  if (localUrl) {
    // One pool per process, kept across hot reloads.
    const g = globalThis as Holder;
    g.__gwtLocalPool ??= new Pool({ connectionString: localUrl, max: 4, connectionTimeoutMillis: 4000 });
    return drizzlePg({ client: g.__gwtLocalPool, schema }) as unknown as Db;
  }
  return null;
}

const instance = connect();

/** False when no database is configured (production without DATABASE_URL). */
export const hasDb = instance !== null;

/** "neon" for the real database, "local" for the development database. */
export const dbKind: "neon" | "local" | "none" = !instance ? "none" : remoteUrl ? "neon" : "local";

export class NoDatabaseError extends Error {
  constructor() {
    super("No database is configured. Set DATABASE_URL (see .env.example).");
  }
}

/** Use `hasDb` to check first; any query without a database throws NoDatabaseError. */
export const db: Db =
  instance ??
  (new Proxy({} as Db, {
    get() {
      throw new NoDatabaseError();
    },
  }) as Db);
