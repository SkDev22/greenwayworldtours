# Security overview

## Browser protections

| Protection | Where |
|---|---|
| **Strict Content-Security-Policy** with a fresh nonce on every request: only this site's scripts run; no third-party scripts except Turnstile; no framing; forms post only to this site | `src/proxy.ts` |
| HSTS (2 years, preload), `nosniff`, `X-Frame-Options: DENY`, strict Referrer-Policy, Permissions-Policy (camera, mic, location and more turned off), COOP | `next.config.ts` |
| No `X-Powered-By` header. **No public source maps** (the old site leaked its full source code this way) | `next.config.ts` |
| Fonts, icons and map data are self-hosted, so pages make no requests to Google or other CDNs | `src/app/fonts.ts`, `scripts/build-geo.mjs` |
| JSON-LD is escaped so CMS text can't break out of its `<script>` | `src/lib/seo.ts` |
| Every external link uses `rel="noopener noreferrer"` | components |

## Enquiry and newsletter endpoints

Checks run in this order (`src/app/api/enquiry/route.ts`):

1. **Same-origin check**: requests from other websites are rejected (CSRF).
2. **Body size cap** (16 KB) and `application/json` only.
3. **Rate limit**: 5 per 10 minutes per client.
4. **Honeypot field** and **minimum fill time** (4 s). Bots get a fake success, so they don't retry.
5. **Cloudflare Turnstile**, verified server-side. In production it **fails closed** if not configured.
6. **Strict schema** (zod), shared with the form: allow-listed values, length limits, real dates, and no control characters.
7. **Tour allow-list**: only known tour slugs are accepted.
8. Error responses never echo input or internal errors. Logs contain no personal data, and client IPs are stored only as one-way hashes.

Emails escape all user text before it goes into HTML (`src/lib/enquiry/deliver.ts`).

## Secrets

- `src/lib/env.ts` is `server-only` and validates every variable. Secrets can't be bundled into browser code.
- The Sanity write token is used only to *create* enquiry and subscriber documents.
- `.env*` files are git-ignored (except `.env.example`).
- The CMS (Studio) is a separate app on Sanity's hosting, so the public site has no admin login to attack.

## Known limits and options

- The rate limiter is in-memory per serverless instance. Turnstile is the main defence. For strict
  global limits, back `src/lib/security/rate-limit.ts` with Upstash Redis or Netlify Blobs.
- `style-src` allows inline styles, which React `style` attributes need. Style injection is low risk, and script execution stays locked down.
- Pages render per request because of the CSP nonce. Content is cached, so this stays fast.

## Routine upkeep

- Run `pnpm outdated` monthly and update Next.js promptly when security releases ship.
- Rotate the Resend, Sanity and Turnstile keys if anyone with access leaves.
