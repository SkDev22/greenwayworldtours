import "server-only";

/**
 * Simple sliding-window rate limiter.
 *
 * Note: serverless functions keep memory only while warm and per instance,
 * so this is a first line of defence, not a guarantee. Cloudflare Turnstile
 * (verified server-side) is the main bot protection. For strict global
 * limits, swap this for a shared store (e.g. Upstash Redis or Netlify Blobs)
 * behind the same interface.
 */
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  // Keep memory bounded.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}
