import { z } from "zod";
import { isProd } from "@/lib/env";
import { writeClient } from "@/lib/sanity/client";
import { clientIp, hashIp, isSameOrigin, json, readJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: z.string().max(200).optional().nullable(),
});

/** POST /api/newsletter — store a subscriber (Sanity). Same defences as enquiries. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ error: "Forbidden." }, 403);
  const ipHash = hashIp(clientIp(req.headers));
  if (!rateLimit(`news:${ipHash}`, 5, 10 * 60_000).ok) return json({ error: "Too many attempts. Please try later." }, 429);

  const parsed = schema.safeParse(await readJson(req, 2048));
  if (!parsed.success) return json({ error: "Please enter a valid email address." }, 422);
  if (parsed.data.company) return json({ ok: true }); // honeypot

  const client = writeClient();
  if (!client) {
    if (isProd) return json({ error: "Signup is unavailable right now." }, 503);
    console.info("[newsletter] (dev) Not stored — configure Sanity write token.");
    return json({ ok: true });
  }
  // Deterministic ID makes re-subscribing idempotent without revealing whether an email exists.
  const id = `subscriber.${Buffer.from(parsed.data.email).toString("base64url").slice(0, 100)}`;
  try {
    await client.createIfNotExists({ _id: id, _type: "subscriber", email: parsed.data.email, subscribedAt: new Date().toISOString() });
  } catch (err) {
    console.error("[newsletter] store failed:", (err as Error).message);
    return json({ error: "Signup failed. Please try again." }, 502);
  }
  return json({ ok: true });
}
