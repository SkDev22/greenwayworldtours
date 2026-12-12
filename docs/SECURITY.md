# Security overview

## Browser protections

| Protection | Where |
|---|---|
| **Strict Content-Security-Policy** with a fresh nonce on every request: only this site's scripts run; no third-party scripts except Turnstile; no framing; forms post only to this site | `src/proxy.ts` |
| HSTS (2 years, preload), `nosniff`, `X-Frame-Options: DENY`, strict Referrer-Policy, Permissions-Policy (camera, mic, location and more turned off), COOP | `next.config.ts` |
| No `X-Powered-By` header. **No public source maps** (the old site leaked its full source code this way) | `next.config.ts` |
| Fonts, icons and map data are self-hosted, so pages make no requests to Google or other CDNs | `src/app/fonts.ts`, `scripts/build-geo.mjs` |
| JSON-LD is escaped so content text can't break out of its `<script>` | `src/lib/seo.ts` |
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

Newsletter sign-ups use double opt-in: nobody is subscribed until they press the button on the
confirmation page (a button, not just the link, so email security scanners that open links can't
confirm or unsubscribe people).

## Staff console (`/admin`)

Details in [BACKEND.md](BACKEND.md).

| Protection | Where |
|---|---|
| Every console page and server action checks the staff member's role on the server | `src/lib/auth/guard.ts`, `roles.ts` |
| Passwords hashed by Better Auth (scrypt), 12+ characters; no public sign-up | `src/lib/auth/auth.ts` |
| Two-step sign-in required for admins and super admins; temporary passwords must be changed | `src/lib/auth/guard.ts` |
| Sessions end at midnight Sri Lanka time; secure, HTTP-only cookies in production | `src/lib/auth/staff-session.ts` |
| Sign-in rate limits stored in the database; email alert after repeated failures | `src/lib/auth/security-alerts.ts` |
| `/admin` is `noindex`, `no-store`, and redirects to sign-in without a session | `src/proxy.ts` |
| Activity log of every change; sign-ins, failed sign-ins and exports visible to super admins only | `src/lib/audit.ts` |
| CSV exports escape cells that spreadsheets would run as formulas | `src/lib/admin/csv.ts` |
| Everything staff save is validated (lengths, formats, https-only links, no control characters) and checked again when read | `src/lib/cms/schemas.ts` |
| Uploads: JPEG/PNG/WebP only, 4 MB and 50 MP caps, re-encoded to WebP (drops metadata and anything hidden in the file), served with `sandbox` CSP and `nosniff` | `src/lib/media.ts`, `src/app/media/[id]/route.ts` |
| Nightly clean-up deletes data past its retention period | `src/lib/cleanup.ts` |

## Secrets

- `src/lib/env.ts` is `server-only` and validates every variable. Secrets can't be bundled into browser code.
- The database connection string, `BETTER_AUTH_SECRET` and `CRON_SECRET` are server-only.
- `/api/cron/daily` compares `CRON_SECRET` in constant time and is off when it isn't set.
- `.env*` files are git-ignored (except `.env.example`).

## Known limits and options

- Form rate limits are stored in the database (fixed windows per hashed client IP). If the
  database is unreachable they fall back to in-memory limits per serverless instance. Turnstile
  is the main defence against bots.
- `style-src` allows inline styles, which React `style` attributes need. Style injection is low risk, and script execution stays locked down.
- Pages render per request because of the CSP nonce. Content is cached, so this stays fast.

## Routine upkeep

- Run `pnpm outdated` monthly and update Next.js promptly when security releases ship.
- Rotate the Resend, Turnstile and Neon credentials, and `BETTER_AUTH_SECRET`, if anyone with access leaves.
- Disable or remove staff accounts the day someone leaves (Admin → Staff).
- Glance at Admin → Activity → Security now and then for failed sign-ins.
