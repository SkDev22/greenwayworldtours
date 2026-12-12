import { z } from "zod";
import { hasDb } from "@/lib/db";
import { isProd } from "@/lib/env";
import { subscribe } from "@/lib/newsletter";
import { clientIp, hashIp, isSameOrigin, json, readJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: z.string().max(200).optional().nullable(),
});

/**
 * POST /api/newsletter — newsletter sign-up (double opt-in, src/lib/newsletter.ts).
 * Same-origin check, rate limit, size cap, honeypot. The reply is the same whether or not the
 * address is already on the list.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ error: "Forbidden." }, 403);
  const ipHash = hashIp(clientIp(req.headers));
  if (!(await rateLimit(`news:${ipHash}`, 5, 10 * 60_000)).ok) return json({ error: "Too many attempts. Please try later." }, 429);

  const parsed = schema.safeParse(await readJson(req, 2048));
  if (!parsed.success) return json({ error: "Please enter a valid email address." }, 422);
  if (parsed.data.company) return json({ ok: true }); // honeypot

  if (!hasDb) {
    if (isProd) return json({ error: "Signup is unavailable right now." }, 503);
    console.info("[newsletter] (dev) not stored: no database.");
    return json({ ok: true });
  }
  try {
    await subscribe(parsed.data.email, "footer");
  } catch (err) {
    console.error("[newsletter] sign-up failed:", (err as Error).message);
    return json({ error: "Signup failed. Please try again." }, 502);
  }
  return json({ ok: true });
}

export function GET() {
  return json({ error: "Method not allowed." }, 405);
}
