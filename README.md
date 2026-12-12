# Greenway World Tours — website

The new greenwayworldtours.lk: a cinematic, flight-themed travel site built from
the Claude Design handoff in [`design/`](design/), with its own staff console at `/admin`.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · native Web
Animations (canvas globe, scroll-drawn flight path) · Postgres (Neon) with Drizzle ·
Better Auth · Resend email · Cloudflare Turnstile · Netlify.

## Quick start

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

No configuration is needed to run locally. `pnpm dev` starts a local database in
`.data/pglite` (git-ignored) next to the website, and enquiries are logged to the terminal
instead of being emailed. Open <http://localhost:3000/admin> and the first visit lets you
create a local super admin.

| Command | What it does |
|---|---|
| `pnpm dev` | Local database + development server |
| `pnpm build` / `pnpm start` | Production build / serve it locally |
| `pnpm lint` / `pnpm typecheck` | Code checks |
| `pnpm images` | Re-scan `public/images` after adding photos |
| `pnpm db:generate` | Create a migration after changing `src/lib/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations to `DATABASE_URL` (Neon) |
| `pnpm admin create <email> "<Name>"` | Create a super admin (also `reset-password`, `reset-2fa`) |
| `pnpm geo` | Rebuild map data (rarely needed) |

## Pages

| Route | Design file |
|---|---|
| `/` | `Home.dc.html` |
| `/tours` | `Tours.dc.html` |
| `/tours/[slug]` | `Tour Detail.dc.html` |
| `/plan-your-trip` | `Plan Your Trip.dc.html` |
| `/about`, `/group`, `/contact` | Built in the same style |
| `/privacy`, `/terms`, 404, newsletter confirm/unsubscribe | Not in the design (built in the same style) |
| `/admin` | Staff console (see [docs/BACKEND.md](docs/BACKEND.md)) |

## Where things live

```
src/
  app/
    (site)/            public pages
    admin/             staff console (login + signed-in pages)
    api/               enquiry, contact, newsletter, auth, daily clean-up
    media/[id]/        uploaded photos
  components/
    home/ tours/ tour/ plan/   page sections
    admin/             console UI, form builder, editors
    motion/            globe, flight path, preloader, cursor, transitions…
    layout/ ui/        header, footers, buttons, photo placeholders
  content/
    types.ts           content model
    seed/              built-in content (used until staff edit it)
  lib/
    content/           the only place pages read content from (database, else seed)
    cms/               validation for everything staff can edit
    db/                database schema and connection
    auth/              staff sign-in, roles and permissions
    enquiries/         saving enquiries and alert emails
    security/          rate limit, Turnstile, origin checks
    motion/            animation engine (ported from design/gw-motion.js)
  proxy.ts             per-request Content-Security-Policy, console sign-in redirect
drizzle/               database migrations
netlify/functions/     nightly clean-up schedule
public/images/         drop photos here (see the README inside)
```

## Next steps before launch

See **[docs/SETUP.md](docs/SETUP.md)**. In short:

1. Create the Neon database, Resend account and Turnstile keys, then set the environment variables.
2. Run the migrations and create the first super admin.
3. Add photos (in the console or in `public/images/`) and confirm the placeholder content.
4. Replace the sample reviews with real ones, and have the Privacy and Terms pages reviewed.
5. Deploy to Netlify and point the domain.

Also read: [docs/BACKEND.md](docs/BACKEND.md) · [docs/SECURITY.md](docs/SECURITY.md) · [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md)
