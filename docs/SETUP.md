# Setup & deployment

Everything below is needed for **production**. Locally the site runs without any of it:
`pnpm dev` starts its own database (see the README).

## 1. Environment variables

Copy `.env.example` to `.env.local` for local work. On Netlify, add the same keys
under *Site configuration → Environment variables*. Never commit real values.

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical links, sitemap, emails | `https://www.greenwayworldtours.lk` |
| `DATABASE_URL` | Content, tours, enquiries, staff, newsletter | Neon **pooled** connection string |
| `BETTER_AUTH_SECRET` | Staff sign-in | 32+ random characters. Changing it signs everyone out |
| `BETTER_AUTH_URL` | Staff sign-in | The public address. Defaults to `NEXT_PUBLIC_SITE_URL` |
| `CRON_SECRET` | Nightly privacy clean-up | 32+ random characters |
| `RESEND_API_KEY`, `ENQUIRY_FROM_EMAIL` | All email | Sender domain must be verified in Resend |
| `ENQUIRY_TO_EMAIL` | New-enquiry alerts | Fallback only: Admin → Settings → Enquiry alerts overrides it |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Bot protection | **Required in production.** Without them, enquiries are refused |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

An enquiry is accepted only if it can be **saved in the database or emailed**. Configure
both, so leads are never lost.

## 2. Database (Neon)

1. Create a project at <https://neon.tech>. Choose the **Singapore** region (closest to Sri Lanka).
2. *Connect* → copy the **pooled** connection string and set it as `DATABASE_URL`.
3. Create the tables, from the project root:
   ```bash
   ENV_FILE=.env.production.local pnpm db:migrate
   ```
   (`ENV_FILE` points at a local file holding the production `DATABASE_URL`. Keep that file out of git.)
4. Create the first super admin:
   ```bash
   ENV_FILE=.env.production.local pnpm admin create you@greenwayworldtours.lk "Your Name"
   ```
   It prints a temporary password. Sign in at `/admin`, choose your own password and set up
   two-step sign-in with an authenticator app.

When the schema changes later: edit `src/lib/db/schema.ts`, run `pnpm db:generate`, commit the
new file in `drizzle/`, and run `pnpm db:migrate` against Neon **before** deploying. Locally,
`pnpm dev` applies new migrations itself.

Until staff save something in the console, the website shows the built-in content in
`src/content/seed/`, so a fresh database never leaves pages empty.

## 3. Email (Resend)

1. Create an account at <https://resend.com> and **verify the domain** `greenwayworldtours.lk` (it adds DNS records).
2. Create an API key and set `RESEND_API_KEY`.
3. Set `ENQUIRY_FROM_EMAIL`, e.g. `Greenway World Tours <enquiries@greenwayworldtours.lk>`.
4. In Admin → Settings → Enquiry alerts, list who receives new enquiries.

Staff receive each enquiry with *Reply-To* set to the traveller. The traveller gets an automatic
confirmation. Email also carries newsletter confirmations and security alerts (repeated failed
staff sign-ins).

## 4. Cloudflare Turnstile

At <https://dash.cloudflare.com>, open *Turnstile → Add site*, add your domain (plus
`localhost` for testing) and choose **Managed**. Copy the site key and secret key into the two
variables. It protects the public forms and the staff sign-in.

## 5. Deploy to Netlify

1. Push this folder to a Git repository (GitHub or GitLab).
2. In Netlify, choose *Add new site → Import from Git* and pick the repository. The
   settings come from `netlify.toml` (build `pnpm build`, Node 22).
3. Add the environment variables, then deploy.
4. The nightly clean-up (`netlify/functions/daily-cleanup.mts`) is picked up automatically and
   runs at 00:05 Sri Lanka time. Check it under *Logs → Functions*.
5. *Domain management:* keep `greenwayworldtours.lk` on this site, so the old React app is replaced.
6. After launch, submit `https://www.greenwayworldtours.lk/sitemap.xml` in Google Search Console.

## 6. Content to confirm before launch

All of this can be edited in the console (`/admin`):

- Prices (`Price from`). Cards show "From USD —" until a price is set.
- Inclusions, exclusions, overnight stops and hotels for each tour.
- Payment terms (FAQ), office address, opening hours, social media links.
- The departures-board numbers (travellers, years).
- Real reviews to replace the sample traveller stories.
- Legal review of `/privacy` and `/terms`.
- Photos: upload them in the console, or see `public/images/README.md`.
