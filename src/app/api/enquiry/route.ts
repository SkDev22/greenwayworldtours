import { getTours } from "@/lib/content";
import { deliverEnquiry, newReference } from "@/lib/enquiry/deliver";
import { enquirySchema, envelopeSchema, fieldErrors } from "@/lib/enquiry/schema";
import { clientIp, hashIp, isSameOrigin, json, readJson } from "@/lib/security/request";
import { rateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstile } from "@/lib/security/turnstile";

/**
 * POST /api/enquiry — receives Plan Your Trip submissions.
 *
 * Defences, in order: same-origin check (CSRF) → body size cap → rate limit
 * per IP → envelope validation → honeypot → minimum fill time → Turnstile
 * bot check → strict schema validation → tour allow-list → delivery.
 * Responses never echo submitted data or internal errors.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ error: "Forbidden." }, 403);

  const ip = clientIp(req.headers);
  const ipHash = hashIp(ip);
  const limit = rateLimit(`enquiry:${ipHash}`, 5, 10 * 60_000);
  if (!limit.ok) return json({ error: "Too many enquiries. Please try again shortly or message us on WhatsApp." }, 429);

  const body = await readJson(req);
  const envelope = envelopeSchema.safeParse(body);
  if (!envelope.success) return json({ error: "Invalid request." }, 400);
  const { company, startedAt, turnstileToken, enquiry } = envelope.data;

  // Bots fill hidden fields and submit instantly. Pretend success so they don't retry.
  const tooFast = Date.now() - startedAt < 4000;
  if (company || tooFast) return json({ ok: true, ref: newReference() });

  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return json({ error: "We couldn't verify you're human. Please refresh and try again." }, 400);
  }

  const parsed = enquirySchema.safeParse(enquiry);
  if (!parsed.success) return json({ error: "Please check the highlighted fields.", fields: fieldErrors(parsed.error.issues) }, 422);
  const data = parsed.data;

  // Only accept known tours.
  const tours = await getTours();
  const tour = data.tour ? tours.find((t) => t.slug === data.tour) : undefined;
  if (data.tour && !tour) return json({ error: "Unknown tour." }, 422);

  const ref = newReference();
  const ok = await deliverEnquiry(data, ref, tour?.title ?? null, ipHash);
  if (!ok) return json({ error: "Your enquiry didn't send. Please try again, or message us on WhatsApp." }, 502);
  return json({ ok: true, ref });
}

export function GET() {
  return json({ error: "Method not allowed." }, 405);
}
