import "server-only";
import { env, features, isProd } from "@/lib/env";

/**
 * Verify a Cloudflare Turnstile token server-side.
 * - Not configured in development → allowed (so local dev works).
 * - Not configured in production  → rejected (fail closed).
 */
export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  if (!features.turnstile) return !isProd;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY!, response: token });
    if (ip !== "unknown") body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
