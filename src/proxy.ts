import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Strict Content-Security-Policy with a fresh nonce on every request.
 *
 * - Scripts: only this site's bundles and inline scripts carrying the nonce
 *   ('strict-dynamic' lets those load their own chunks, e.g. Turnstile).
 * - Styles: 'unsafe-inline' is required for React `style` attributes; style
 *   injection is far lower risk than script injection.
 * - No plugins, no framing by other sites, forms may only post to this site.
 */
export function proxy(request: NextRequest) {
  // Staff console: send visitors without a session cookie straight to the login page.
  // A convenience, NOT the security check: every console page and action verifies the session itself.
  const { pathname, search } = request.nextUrl;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  // (Leaving a tour preview must work even after the sign-in has ended.)
  const isPreviewExit = pathname === "/admin/tours/preview" && request.method === "POST";
  if (isAdmin && !pathname.startsWith("/admin/login") && !isPreviewExit && !getSessionCookie(request)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self' https://challenges.cloudflare.com${isDev ? " ws:" : ""}`,
    `frame-src https://challenges.cloudflare.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `manifest-src 'self'`,
    `worker-src 'self' blob:`,
    isDev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (isAdmin) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    // Personal data: never store console pages in shared or browser caches.
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only — skip API routes, static assets and prefetches.
      source: "/((?!api|_next/static|_next/image|images|fonts|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|manifest.webmanifest).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
