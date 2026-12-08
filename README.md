# Greenway World Tours — website

The new greenwayworldtours.lk: a cinematic, flight-themed travel site built from
the Claude Design handoff in [`design/`](design/).

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · native Web
Animations (canvas globe, scroll-drawn flight path) · Sanity CMS · Resend email
· Cloudflare Turnstile · Netlify.

## Quick start

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

No configuration is needed to run locally. Without Sanity it uses the built-in
content in `src/content/seed/`, and enquiries are logged to the terminal instead of
being emailed.

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build / serve it locally |
| `pnpm lint` / `pnpm typecheck` | Code checks |
| `pnpm images` | Re-scan `public/images` after adding photos |
| `pnpm seed:sanity` | Copy the seed content into a Sanity dataset |
| `pnpm geo` | Rebuild map data (rarely needed) |

## Pages

| Route | Design file |
|---|---|
| `/` | `Home.dc.html` |
| `/tours` | `Tours.dc.html` |
| `/tours/[slug]` (all 5 tours) | `Tour Detail.dc.html` |
| `/plan-your-trip` | `Plan Your Trip.dc.html` |
| `/privacy`, `/terms`, 404 | Not in the design (built in the same style) |

## Where things live

```
src/
  app/                 routes, API (enquiry, newsletter, revalidate), SEO files
  components/
    home/ tours/ tour/ plan/   page sections
    motion/            globe, flight path, preloader, cursor, transitions…
    layout/ ui/        header, footers, buttons, photo placeholders
  content/
    types.ts           content model (CMS-independent)
    seed/              current content (tours, destinations, …)
  lib/
    content/           the only place that reads content (Sanity or seed)
    enquiry/           validation schema + delivery (Sanity + email)
    security/          rate limit, Turnstile, origin checks
    motion/            animation engine (ported from design/gw-motion.js)
  proxy.ts             per-request Content-Security-Policy
studio/                Sanity Studio (separate app)
public/images/         drop photos here (see the README inside)
```

## Next steps before launch

See **[docs/SETUP.md](docs/SETUP.md)**. In short:

1. Add photos to `public/images/`. The README in that folder lists every file name.
2. Create the Sanity project, Resend account and Turnstile keys, then set the environment variables.
3. Confirm the placeholder content: prices, inclusions, hotels, office address, social links, stats.
4. Replace the sample reviews with real ones, and have the Privacy and Terms pages reviewed.
5. Deploy to Netlify and point the domain.

Also read: [docs/SECURITY.md](docs/SECURITY.md) · [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md)
