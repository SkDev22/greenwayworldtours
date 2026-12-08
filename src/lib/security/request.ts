import "server-only";
import { createHash } from "node:crypto";
import { siteUrl } from "@/lib/seo";

/** Best-effort client IP (Netlify sets x-nf-client-connection-ip). */
export function clientIp(h: Headers): string {
  return (
    h.get("x-nf-client-connection-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/** One-way hash so raw IPs are never stored or logged. */
export function hashIp(ip: string): string {
  return createHash("sha256").update(`gwt:${ip}`).digest("hex").slice(0, 16);
}

/**
 * CSRF defence for JSON endpoints: only accept requests whose Origin is this
 * site. Browsers always send Origin on cross-site POSTs.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const o = new URL(origin);
    const allowed = new Set([new URL(siteUrl()).host, req.headers.get("host") ?? ""]);
    return allowed.has(o.host);
  } catch {
    return false;
  }
}

/** Parse a JSON body with a hard size cap. Returns null if invalid/too large. */
export async function readJson(req: Request, maxBytes = 16_384): Promise<unknown | null> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  const raw = await req.text();
  if (raw.length > maxBytes) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Escape text for safe inclusion in HTML emails. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
