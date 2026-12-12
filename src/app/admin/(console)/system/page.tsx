import type { Metadata } from "next";
import { count, sql } from "drizzle-orm";
import { requirePermission } from "@/lib/auth/guard";
import { db, dbKind } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { auditLog, enquiries, media, newsletterSubscribers, tours } from "@/lib/db/schema";
import { env, features } from "@/lib/env";
import { getContentForEdit } from "@/lib/admin/content-server";
import { Icon } from "@/components/ui/Icon";
import { CleanupButton } from "@/components/admin/CleanupButton";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { Card, PageHeader, Stat, cx } from "@/components/admin/ui";

export const metadata: Metadata = { title: "System" };

function Check({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <Icon name={ok ? "check_circle" : "error"} className={cx("mt-px shrink-0 text-[20px]", ok ? "text-olive" : "text-rust")} />
      <span className="flex flex-col gap-0.5">
        <strong className="text-sm">{label}</strong>
        <span className="text-[13px] leading-relaxed text-muted">{detail}</span>
      </span>
    </li>
  );
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default async function SystemPage() {
  await requirePermission("system.manage");
  const [[e], [t], [s], [u], [a], [m], retention] = await Promise.all([
    db.select({ n: count() }).from(enquiries),
    db.select({ n: count() }).from(tours),
    db.select({ n: count() }).from(newsletterSubscribers),
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(auditLog),
    db.select({ n: count(), bytes: sql<number>`coalesce(sum(${media.bytes}), 0)::bigint` }).from(media),
    getContentForEdit("system"),
  ]);

  return (
    <>
      <PageHeader code="09 · SYSTEM" title="System" emphasis="status" description="Services the console depends on, storage, and the privacy clean-up." />

      <div className="mb-5 grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        <Stat label="Enquiries" value={e.n} />
        <Stat label="Tours" value={t.n} />
        <Stat label="Photos" value={m.n} note={mb(Number(m.bytes))} />
        <Stat label="Staff" value={u.n} note={`${s.n} newsletter · ${a.n} log entries`} />
      </div>

      <div className="grid grid-cols-1 gap-5 min-[1000px]:grid-cols-2">
        <Card code="SERVICES" title="Connections">
          <ul className="m-0 flex list-none flex-col divide-y divide-forest/10 p-0">
            <Check
              ok={dbKind === "neon"}
              label="Database"
              detail={dbKind === "neon" ? "Neon Postgres (DATABASE_URL)." : dbKind === "local" ? "Local development database (.data/pglite). Set DATABASE_URL for the live site." : "Not configured."}
            />
            <Check ok={features.email} label="Email (Resend)" detail={features.email ? `Sending from ${env.ENQUIRY_FROM_EMAIL}.` : "RESEND_API_KEY and ENQUIRY_FROM_EMAIL are not set: no enquiry alerts, newsletter confirmations or security alerts."} />
            <Check ok={features.turnstile} label="Bot protection (Turnstile)" detail={features.turnstile ? "Forms and staff sign-in are protected." : "Turnstile keys are not set. Forms still use rate limits and a hidden field."} />
            <Check ok={Boolean(env.BETTER_AUTH_SECRET)} label="Sign-in secret" detail={env.BETTER_AUTH_SECRET ? "BETTER_AUTH_SECRET is set." : "BETTER_AUTH_SECRET is missing. Set it before going live."} />
            <Check ok={Boolean(env.CRON_SECRET)} label="Daily clean-up" detail={env.CRON_SECRET ? "Runs every night at 00:05 Sri Lanka time (Netlify scheduled function)." : "CRON_SECRET is not set, so the nightly clean-up is off. You can still run it here."} />
          </ul>
        </Card>

        <div className="flex flex-col gap-5">
          <ContentEditor contentKey="system" initial={retention.value} customised={retention.customised} updated={retention.updated} />
          <Card code="CLEAN-UP" title="Privacy clean-up" description="Removes closed enquiries older than the setting above, newsletter sign-ups never confirmed after 7 days, activity older than 12 months, expired sign-ins and photos no longer used anywhere.">
            <CleanupButton />
          </Card>
        </div>
      </div>
    </>
  );
}
