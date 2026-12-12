import "server-only";
import { sql } from "drizzle-orm";
import { db, hasDb } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";

/**
 * Rate limiter for the public forms.
 *
 * With a database, the count is shared by every server instance (fixed windows, one row per
 * hashed IP and window, a single upsert per request; the daily job deletes old rows).
 * Without one (local work), it falls back to a per-instance memory counter.
 * Cloudflare Turnstile remains the main bot protection.
 */
const buckets = new Map<string, number[]>();

function memoryLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfter: number }> {
  if (!hasDb) return memoryLimit(key, limit, windowMs);
  const now = Date.now();
  const start = Math.floor(now / windowMs) * windowMs;
  try {
    const [row] = await db
      .insert(rateLimits)
      .values({ key, windowStart: new Date(start), count: 1 })
      .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.windowStart], set: { count: sql`${rateLimits.count} + 1` } })
      .returning({ count: rateLimits.count });
    if (row.count > limit) return { ok: false, retryAfter: Math.ceil((start + windowMs - now) / 1000) };
    return { ok: true, retryAfter: 0 };
  } catch (err) {
    // Don't turn a database hiccup into an outage for the forms: fall back to memory.
    console.error("[rate-limit] database check failed:", (err as Error).message);
    return memoryLimit(key, limit, windowMs);
  }
}
