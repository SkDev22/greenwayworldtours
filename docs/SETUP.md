# Setup & deployment

Everything below is needed for **production**. Locally the site runs without any of it.

## 1. Environment variables

Copy `.env.example` to `.env.local` for local work. On Netlify, add the same keys
under *Site configuration → Environment variables*. Never commit real values.

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical links, sitemap | `https://www.greenwayworldtours.lk` |
| `SANITY_PROJECT_ID`, `SANITY_DATASET` | CMS content | Without these the seed content is used |
| `SANITY_WRITE_TOKEN` | Storing enquiries and subscribers | **Editor** role token. Server-only |
| `SANITY_READ_TOKEN` | Only if the dataset is private | **Viewer** role |
| `SANITY_WEBHOOK_SECRET` | Instant updates after publishing | Long random string |
| `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` | Enquiry emails | Sender domain must be verified in Resend |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Bot protection | **Required in production.** Without them, enquiries are refused |

In production an enquiry is accepted only if it can be **stored in Sanity or
emailed**. Configure both, so leads are never lost.

## 2. Sanity CMS

1. Create a free project at <https://www.sanity.io/manage>. Note the **Project ID**,
   and use the dataset `production`.
2. Under *API → CORS origins*, add `http://localhost:3333` and your Studio URL.
3. Under *API → Tokens*, create an **Editor** token and set it as `SANITY_WRITE_TOKEN`.
4. Run the Studio:
   ```bash
   cd studio
   pnpm install
   SANITY_STUDIO_PROJECT_ID=<id> pnpm dev     # http://localhost:3333
   SANITY_STUDIO_PROJECT_ID=<id> pnpm deploy  # hosts it at https://<name>.sanity.studio
   ```
5. Fill the dataset with the current content (run from the project root):
   ```bash
   SANITY_PROJECT_ID=<id> SANITY_WRITE_TOKEN=<token> pnpm seed:sanity
   ```
   Sample reviews are imported **unpublished**. Tick *Show on website* only for real reviews.
6. **Instant updates.** Under *API → Webhooks*, add a webhook:
   - URL: `https://www.greenwayworldtours.lk/api/revalidate`
   - Trigger on: create, update, delete
   - HTTP header: `x-webhook-secret: <SANITY_WEBHOOK_SECRET>`

   Without the webhook, changes still appear within 10 minutes.

New enquiries appear in the Studio under **Enquiries**, where staff can update their status.

> **Changing CMS later:** components only use `src/lib/content/index.ts`, which
> returns the types in `src/content/types.ts`. A different CMS needs only a new
> version of that one file.

## 3. Email (Resend)

1. Create an account at <https://resend.com> and **verify the domain** `greenwayworldtours.lk` (it adds DNS records).
2. Create an API key and set `RESEND_API_KEY`.
3. Set `ENQUIRY_FROM_EMAIL`, e.g. `Greenway World Tours <enquiries@greenwayworldtours.lk>`, and `ENQUIRY_TO_EMAIL`.

Your team receives each enquiry, with *Reply-To* set to the traveller. The traveller gets an automatic confirmation.

## 4. Cloudflare Turnstile

At <https://dash.cloudflare.com>, open *Turnstile → Add site*, add your domain (plus
`localhost` for testing) and choose **Managed**. Copy the site key and secret key into the two variables.

## 5. Deploy to Netlify

1. Push this folder to a Git repository (GitHub or GitLab).
2. In Netlify, choose *Add new site → Import from Git* and pick the repository. The
   settings come from `netlify.toml` (build `pnpm build`, Node 22).
3. Add the environment variables, then deploy.
4. *Domain management:* keep `greenwayworldtours.lk` on this site, so the old React app is replaced.
5. After launch, submit `https://www.greenwayworldtours.lk/sitemap.xml` in Google Search Console.

## 6. Content to confirm before launch

These are marked `[Placeholder]` in the code or the CMS:

- Prices (`priceFrom`). Cards show "From USD —" until a price is set.
- Inclusions, exclusions, overnight stops and hotels for each tour.
- Payment terms (FAQ), office address, social media links.
- The "by the numbers" stats (travellers, years).
- Real reviews to replace the sample travel stories.
- Legal review of `/privacy` and `/terms`.
- All photos: see `public/images/README.md`.
