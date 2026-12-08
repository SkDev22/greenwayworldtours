import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { env } from "@/lib/env";
import { CONTENT_TAG } from "@/lib/content";
import { json } from "@/lib/security/request";

/**
 * POST /api/revalidate — called by a Sanity webhook on publish so edits go
 * live within seconds. Requires header `x-webhook-secret` matching
 * SANITY_WEBHOOK_SECRET (constant-time comparison).
 */
export async function POST(req: Request) {
  const secret = env.SANITY_WEBHOOK_SECRET;
  const given = req.headers.get("x-webhook-secret") ?? "";
  if (!secret) return json({ error: "Not configured." }, 404);
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return json({ error: "Unauthorized." }, 401);
  revalidateTag(CONTENT_TAG, "max");
  return json({ ok: true, revalidated: CONTENT_TAG });
}
