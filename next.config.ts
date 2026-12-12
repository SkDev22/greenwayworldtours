import type { NextConfig } from "next";

/**
 * Security headers applied to every response. The Content-Security-Policy is
 * NOT set here: it needs a fresh nonce per request, so it lives in
 * `src/proxy.ts`.
 */
const securityHeaders = [
  // Force HTTPS for two years, including subdomains (domain is HTTPS-only).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Stop MIME-type sniffing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Never allow this site to be framed (clickjacking). CSP frame-ancestors also covers this.
  { key: "X-Frame-Options", value: "DENY" },
  // Only send the origin to other sites, never full URLs.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Turn off browser features the site never uses.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()",
  },
  // Isolate the browsing context from cross-origin windows.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework.
  poweredByHeader: false,
  // Never publish browser source maps (the old site leaked its full source this way).
  productionBrowserSourceMaps: false,
  reactStrictMode: true,

  // Postgres driver for the local development database: loaded by Node directly, not bundled.
  serverExternalPackages: ["pg"],

  // Photo uploads in the staff console (the browser shrinks anything bigger than ~3 MB first).
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },

  // Tailwind CSS v4 is compiled through Turbopack.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    formats: ["image/avif", "image/webp"],
    // Only this site's own images: files in public/ and uploads served from /media/<id>.
    remotePatterns: [],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
