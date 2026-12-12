# Staff console (`/admin`)

The website's own back office. Staff sign in at `/admin` to answer enquiries and edit the site.
There is no outside CMS: everything is stored in Postgres (Neon) and changes go live as soon as
they're saved.

## Sections and roles

| Section | What it does | Super admin | Admin | Travel consultant | Content editor |
|---|---|:-:|:-:|:-:|:-:|
| Dashboard | Today's numbers, latest enquiries | ✓ | ✓ | ✓ | ✓ |
| Enquiries | Inbox for trip requests and contact messages: status, notes, assignment, reply by email / WhatsApp / phone | ✓ | ✓ | ✓ | |
| ↳ CSV export, delete | | ✓ | ✓ | | |
| Tours | Create, edit, reorder, publish, preview drafts | ✓ | ✓ | | ✓ |
| Website content | Destinations, trips abroad, services, experiences, gallery, stories, departures board, contact FAQ, Our Group | ✓ | ✓ | | ✓ |
| Settings | Contact details, opening hours | ✓ | ✓ | | ✓ |
| ↳ Enquiry alerts | Who is emailed about new enquiries | ✓ | ✓ | | |
| Newsletter | Subscriber list | ✓ | ✓ | | ✓ |
| ↳ CSV export, delete | | ✓ | ✓ | | |
| Staff | Add staff, roles, reset passwords / two-step, disable, remove | ✓ | ✓ (not admins) | | |
| Activity | Who changed what | ✓ | ✓ | | |
| ↳ Security log | Sign-ins, failed sign-ins, exports | ✓ | | | |
| System | Service status, data retention, run the clean-up | ✓ | | | |

The rules live in `src/lib/auth/roles.ts`. Every page and every server action checks them on the
server; hiding a button in the browser is only a convenience.

## How content works

- Pages read content only through `src/lib/content/index.ts`.
- Each editable section is one row in `site_content` (key → JSON), checked with the schemas in
  `src/lib/cms/schemas.ts` when saved **and** when read. A row that fails the check is ignored and
  the built-in version from `src/content/seed/` is shown instead, so a bad value can't break a page.
- Tours are rows in `tours` (the whole tour as JSON, plus slug, status and order). Until the
  first tour is saved, the website shows the built-in tours. The first change copies them in.
- Reads are cached under the tag `content`. Saving expires it, so changes appear straight away.
- "Reset to built-in" deletes the saved row for that section.
- Forms are generated from `src/components/admin/form/configs.ts`. To add a field: add it to the
  type in `src/content/types.ts`, the seed, the schema and the form config.

### Photos

Uploads (JPEG, PNG or WebP, up to 4 MB; the browser shrinks bigger phone photos first) are
rotated upright, stripped of metadata (including GPS location), resized to fit 2000 px and saved
as WebP in the `media` table. They're served from `/media/<id>` with a one-year cache. Photos no
longer used anywhere are deleted by the nightly clean-up a day after they stop being used.

Files in `public/images/` still work as before; an upload replaces the file for that one spot.

### Previewing tours

*Preview* in the tour editor opens the real tour page in draft mode (a cookie only that browser
gets, and only for staff with tours access). It shows the saved version, drafts included, with
an amber bar to exit. Save before previewing.

## Sign-in security

- Better Auth with email + password (12+ characters). No public sign-up: staff are added by an admin.
- New staff get a one-time temporary password and must choose their own at first sign-in.
- Two-step sign-in (authenticator app) is **required** for admins and super admins, optional for others.
- Sessions end at midnight Sri Lanka time. Repeated failed sign-ins are rate-limited and, after
  5 in 15 minutes, super admins get an email.
- Turnstile protects the sign-in form when its keys are set.
- At least one active super admin always remains; nobody can change or remove their own account
  from the Staff page.
- Locked out? From a machine with the production `DATABASE_URL`:
  `pnpm admin reset-password <email>` or `pnpm admin reset-2fa <email>`.

## Privacy clean-up

`src/lib/cleanup.ts` runs nightly (Netlify scheduled function → `POST /api/cron/daily` with
`CRON_SECRET`) and on demand from Admin → System:

| Data | Removed after |
|---|---|
| Closed enquiries | The retention setting (Admin → System, default 24 months, 6–84) |
| Newsletter sign-ups never confirmed | 7 days |
| Activity log | 12 months |
| Expired sign-ins, one-time codes, rate-limit counters | When expired / after a day |
| Unused uploaded photos | 1 day |

Open enquiries are never deleted automatically. The privacy page shows the retention setting.

## Local development

`pnpm dev` (`scripts/dev.mjs`) starts PGlite (Postgres compiled to WebAssembly) in `.data/pglite`,
applies the migrations in `drizzle/`, serves it on `127.0.0.1:54329` and then starts Next.js. On
first visit, `/admin/login` offers to create a local super admin (only in development, only with
the local database, and only when no staff exist yet).

To start again from an empty database, stop the dev server and delete the `.data` folder.

Set `DATABASE_URL` in `.env.local` to work against a Neon branch instead.

## Costs

Neon's free plan (0.5 GB) holds years of enquiries and a few hundred photos. Resend's free plan
sends 3,000 emails a month. Turnstile is free. Netlify's free plan covers a site this size.
