import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, type SQL } from "drizzle-orm";
import { requirePermission } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";
import { features } from "@/lib/env";
import { Icon } from "@/components/ui/Icon";
import { SubscriberRemove } from "@/components/admin/SubscriberRemove";
import { Badge, Card, Empty, Notice, PageHeader, Stat, buttonClass, control, cx, formatDate, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Newsletter" };

const PAGE_SIZE = 50;
const STATUSES = ["active", "pending", "unsubscribed"] as const;
const LABEL = { active: "Subscribed", pending: "Not confirmed", unsubscribed: "Unsubscribed" } as const;

export default async function NewsletterPage({ searchParams }: PageProps<"/admin/newsletter">) {
  const staff = await requirePermission("newsletter.view");
  const manager = can(staff.role, "newsletter.export");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status) ?? "active";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 80) : "";
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));

  const where: SQL[] = [eq(newsletterSubscribers.status, status)];
  if (q) where.push(ilike(newsletterSubscribers.email, `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`));

  const [counts, rows, [{ n: total }]] = await Promise.all([
    db.select({ status: newsletterSubscribers.status, n: count() }).from(newsletterSubscribers).groupBy(newsletterSubscribers.status),
    db
      .select()
      .from(newsletterSubscribers)
      .where(and(...where))
      .orderBy(desc(newsletterSubscribers.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(newsletterSubscribers).where(and(...where)),
  ]);
  const n = (s: (typeof STATUSES)[number]) => counts.find((c) => c.status === s)?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (over: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    const st = over.status ?? status;
    if (st !== "active") p.set("status", st);
    if (q && !over.status) p.set("q", q);
    if (over.page && over.page > 1) p.set("page", String(over.page));
    const s = p.toString();
    return `/admin/newsletter${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        code="06 · NEWSLETTER"
        title="Newsletter"
        emphasis="list"
        description="People who signed up in the website footer. They're only counted once they press the button in the confirmation email, and every email you send them must include an unsubscribe link."
        actions={
          manager && (
            <a href="/admin/newsletter/export" className={buttonClass("dark")}>
              <Icon name="table_rows" className="text-[1.25em]" /> Download subscribers (CSV)
            </a>
          )
        }
      />
      {!features.email && <Notice tone="warn" className="mb-4">Email sending isn’t set up yet (RESEND_API_KEY), so confirmation emails aren’t sent and nobody can finish signing up.</Notice>}

      <div className="mb-5 grid grid-cols-1 gap-3 min-[700px]:grid-cols-3">
        <Stat label="Subscribed" value={n("active")} note="Confirmed their email" />
        <Stat label="Not confirmed" value={n("pending")} note="Deleted after 7 days" />
        <Stat label="Unsubscribed" value={n("unsubscribed")} note="Never email these" />
      </div>

      <Card>
        <div className="mb-4 flex flex-col gap-3 min-[860px]:flex-row min-[860px]:items-center min-[860px]:justify-between">
          <div className="flex gap-1.5 overflow-x-auto">
            {STATUSES.map((s) => (
              <Link key={s} href={href({ status: s })} aria-current={s === status ? "page" : undefined} className={cx("flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-bold", s === status ? "bg-forest text-ivory" : "bg-ivory text-forest hover:bg-forest/[.06]")}>
                {LABEL[s]} · {n(s)}
              </Link>
            ))}
          </div>
          <form method="get" action="/admin/newsletter" className="flex gap-2">
            {status !== "active" && <input type="hidden" name="status" value={status} />}
            <input name="q" defaultValue={q} placeholder="Search email" aria-label="Search email" className={cx(control, "py-2 min-[860px]:w-64")} />
            <button type="submit" className={buttonClass("outline", "md")} aria-label="Search">
              <Icon name="search" className="text-[1.25em]" />
            </button>
          </form>
        </div>

        {rows.length === 0 ? (
          <Empty icon="email" title={q ? "No matches" : "Nobody here yet"}>
            {q ? "Try a different search." : "Sign-ups from the website footer appear here."}
          </Empty>
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-forest/10 p-0">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="flex min-w-0 flex-col gap-1">
                  <strong className="truncate text-[14.5px]">{r.email}</strong>
                  <span className="text-[12.5px] text-muted">
                    Signed up {formatDateTime(r.createdAt)}
                    {r.confirmedAt && ` · confirmed ${formatDate(r.confirmedAt)}`}
                    {r.unsubscribedAt && ` · left ${formatDate(r.unsubscribedAt)}`}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Badge tone={r.status === "active" ? "lime" : r.status === "pending" ? "amber" : "neutral"}>{LABEL[r.status]}</Badge>
                  {manager && <SubscriberRemove id={r.id} email={r.email} />}
                </span>
              </li>
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-4 flex items-center justify-between border-t border-forest/10 pt-4">
            {page > 1 ? <Link href={href({ page: page - 1 })} className={buttonClass("outline", "sm")}>Previous</Link> : <span />}
            <span className="text-[13px] text-muted">
              Page {page} of {pages}
            </span>
            {page < pages ? <Link href={href({ page: page + 1 })} className={buttonClass("outline", "sm")}>Next</Link> : <span />}
          </nav>
        )}
      </Card>
    </>
  );
}
