import { NextResponse, type NextRequest } from "next/server";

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
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https://cdn.sanity.io`,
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
