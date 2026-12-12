import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { runCleanup } from "@/lib/cleanup";

/**
 * POST /api/cron/daily — the daily clean-up (src/lib/cleanup.ts).
 * Called by netlify/functions/daily-cleanup.mts with `Authorization: Bearer <CRON_SECRET>`.
 * Without CRON_SECRET set, it is switched off.
 */
export const dynamic = "force-dynamic";

function authorised(header: string | null): boolean {
  const secret = env.CRON_SECRET;
  if (!secret || !header?.startsWith("Bearer ")) return false;
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorised(req.headers.get("authorization"))) return new Response("Unauthorized", { status: 401 });
  try {
    const report = await runCleanup();
    return Response.json({ ok: true, report });
  } catch (e) {
    console.error("[cron] clean-up failed", (e as Error).message);
    return Response.json({ ok: false }, { status: 500 });
  }
}
