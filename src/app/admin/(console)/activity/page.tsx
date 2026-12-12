import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { requirePermission } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { auditLog } from "@/lib/db/schema";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card, Empty, PageHeader, buttonClass, control, cx, formatDateTime, mono } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Activity" };

const PAGE_SIZE = 50;

const AREAS: { value: string; label: string }[] = [
  { value: "enquiry", label: "Enquiries" },
  { value: "tour", label: "Tours" },
  { value: "content", label: "Content & settings" },
  { value: "staff", label: "Staff" },
  { value: "newsletter", label: "Newsletter" },
  { value: "system", label: "System" },
];

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const staff = await requirePermission("activity.view");
  const showSecurity = can(staff.role, "activity.security");
  const sp = await searchParams;
  const view = showSecurity && sp.view === "security" ? "security" : "work";
  const area = typeof sp.area === "string" && AREAS.some((a) => a.value === sp.area) ? sp.area : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));

  const where: SQL[] = [eq(auditLog.security, view === "security")];
  if (area) where.push(ilike(auditLog.action, `${area}.%`));
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(or(ilike(auditLog.summary, like), ilike(user.name, like))!);
  }
  const cond = and(...where);

  const [rows, [{ n: total }]] = await Promise.all([
    db
      .select({ id: auditLog.id, action: auditLog.action, summary: auditLog.summary, details: auditLog.details, createdAt: auditLog.createdAt, actor: user.name })
      .from(auditLog)
      .leftJoin(user, eq(user.id, auditLog.actorId))
      .where(cond)
      .orderBy(desc(auditLog.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(auditLog).leftJoin(user, eq(user.id, auditLog.actorId)).where(cond),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (over: Record<string, string | number | undefined>) => {
    const m = { view: view === "security" ? "security" : undefined, area: area || undefined, q: q || undefined, page: undefined as number | undefined, ...over };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(m)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) p.set(k, String(v));
    const s = p.toString();
    return `/admin/activity${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        code="08 · ACTIVITY"
        title="Activity"
        emphasis="log"
        description={view === "security" ? "Sign-ins, failed sign-ins, password and two-step changes. Only super admins see this." : "Who changed what in the console. Entries are kept for a year."}
      />

      {showSecurity && (
        <div className="mb-4 flex gap-1.5">
          {(["work", "security"] as const).map((v) => (
            <Link key={v} href={v === "work" ? "/admin/activity" : "/admin/activity?view=security"} aria-current={view === v ? "page" : undefined} className={cx("flex h-10 items-center rounded-full px-4 text-sm font-bold", view === v ? "bg-forest text-ivory" : "bg-paper text-forest hover:bg-forest/[.06]")}>
              {v === "work" ? "Changes" : "Security"}
            </Link>
          ))}
        </div>
      )}

      <Card>
        <form method="get" action="/admin/activity" className="mb-4 flex flex-col gap-2 min-[700px]:flex-row">
          {view === "security" && <input type="hidden" name="view" value="security" />}
          <input name="q" defaultValue={q} placeholder="Search by person or what happened" aria-label="Search activity" className={control} />
          {view === "work" && (
            <select name="area" defaultValue={area} aria-label="Area" className={cx(control, "min-[700px]:w-56")}>
              <option value="">Everything</option>
              {AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          )}
          <button type="submit" className={buttonClass("dark")}>
            <Icon name="search" className="text-[1.25em]" /> Search
          </button>
        </form>

        {rows.length === 0 ? (
          <Empty icon="schedule" title="Nothing here yet">
            {q || area ? "Nothing matches that search." : "Changes made in the console will appear here."}
          </Empty>
        ) : (
          <ol className="m-0 flex list-none flex-col divide-y divide-forest/10 p-0">
            {rows.map((r) => {
              const ip = r.details && typeof r.details.ip === "string" ? r.details.ip : null;
              return (
                <li key={r.id} className="flex flex-col gap-1 py-3 min-[700px]:flex-row min-[700px]:items-baseline min-[700px]:gap-4">
                  <span className="w-[150px] shrink-0 font-mono text-[12px] text-muted">{formatDateTime(r.createdAt)}</span>
                  <span className="min-w-0 flex-1 text-[14.5px] leading-snug">
                    <strong>{r.actor ?? (r.action.startsWith("auth.") || r.action.startsWith("system.") ? "System" : "Former staff")}</strong> · {r.summary}
                    {ip && <span className="ml-2 font-mono text-[12px] text-muted">{ip}</span>}
                  </span>
                  <Badge tone={r.action.includes("fail") || r.action.includes("delete") ? "amber" : "neutral"} className={cx(mono, "shrink-0 self-start text-[9px]")}>
                    {r.action}
                  </Badge>
                </li>
              );
            })}
          </ol>
        )}

        {pages > 1 && (
          <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-2 border-t border-forest/10 pt-4">
            {page > 1 ? (
              <Link href={href({ page: page - 1 })} className={buttonClass("outline", "sm")}>
                Newer
              </Link>
            ) : (
              <span />
            )}
            <span className="text-[13px] text-muted">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={href({ page: page + 1 })} className={buttonClass("outline", "sm")}>
                Older
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </Card>
    </>
  );
}
