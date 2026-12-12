import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { STATUSES, STATUS_TONE } from "@/lib/admin/enquiries";
import { PAGE_SIZE, assignableStaff, getEnquiry, listEnquiries, parseFilters, statusCounts, type EnquiryDetail, type EnquiryFilters } from "@/lib/admin/enquiries-server";
import { CopyButton, EnquiryControls } from "@/components/admin/EnquiryPanel";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card, Empty, PageHeader, buttonClass, control, cx, formatDateTime, mono, timeAgo } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Enquiries" };

/** Build an inbox URL, keeping the current filters unless overridden. */
function href(f: EnquiryFilters, over: Partial<EnquiryFilters> & { ref?: string | null } = {}) {
  const m = { ...f, ...over };
  const sp = new URLSearchParams();
  if (m.status) sp.set("status", m.status);
  if (m.kind) sp.set("kind", m.kind);
  if (m.assigned) sp.set("assigned", m.assigned);
  if (m.q) sp.set("q", m.q);
  if (m.page > 1) sp.set("page", String(m.page));
  if (over.ref) sp.set("ref", over.ref);
  const s = sp.toString();
  return `/admin/enquiries${s ? `?${s}` : ""}`;
}

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const staff = await requirePermission("enquiries.view");
  const sp = await searchParams;
  const f = parseFilters(sp);
  const ref = typeof sp.ref === "string" ? sp.ref.toUpperCase().slice(0, 16) : null;

  const [{ rows, total }, counts, detail, team] = await Promise.all([listEnquiries(f, staff.id), statusCounts(), ref ? getEnquiry(ref) : null, assignableStaff()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const open = counts.New + counts.Contacted + counts.Quoted;

  const tabs: { label: string; value: EnquiryFilters["status"]; n?: number }[] = [
    { label: "Open", value: "open", n: open },
    ...STATUSES.map((s) => ({ label: s, value: s, n: counts[s] })),
    { label: "All", value: undefined },
  ];

  return (
    <>
      <PageHeader
        code="GW 002 · ARRIVALS"
        title="Enquiries"
        emphasis="inbox."
        description="Trip requests from Plan Your Trip and messages from the contact page. Move each one along as you reply, quote and book."
        actions={
          can(staff.role, "enquiries.export") ? (
            <a href="/admin/enquiries/export" className={buttonClass("outline", "sm")}>
              Download CSV
            </a>
          ) : undefined
        }
      />

      <nav aria-label="Filter by status" className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const on = f.status === t.value;
          return (
            <Link
              key={t.label}
              href={href(f, { status: t.value, page: 1 })}
              aria-current={on ? "page" : undefined}
              className={cx("flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[13px] font-bold", on ? "border-forest bg-forest text-ivory" : "border-forest/15 bg-paper hover:border-forest/40")}
            >
              {t.label}
              {t.n !== undefined && <span className={cx("font-mono text-[11px]", on ? "text-lime" : "text-muted")}>{t.n}</span>}
            </Link>
          );
        })}
      </nav>

      <form action="/admin/enquiries" className="mb-5 flex flex-wrap items-end gap-2">
        {f.status && <input type="hidden" name="status" value={f.status} />}
        <label className="flex min-w-[220px] flex-[2] flex-col gap-1.5">
          <span className="text-[13px] font-bold">Search</span>
          <input name="q" defaultValue={f.q} placeholder="Name, email, phone or GW-reference" maxLength={80} className={control} />
        </label>
        <label className="flex min-w-[150px] flex-1 flex-col gap-1.5">
          <span className="text-[13px] font-bold">Type</span>
          <select name="kind" defaultValue={f.kind ?? ""} className={control}>
            <option value="">Trips and messages</option>
            <option value="Trip">Trip requests</option>
            <option value="Contact">Contact messages</option>
          </select>
        </label>
        <label className="flex min-w-[150px] flex-1 flex-col gap-1.5">
          <span className="text-[13px] font-bold">Assigned</span>
          <select name="assigned" defaultValue={f.assigned ?? ""} className={control}>
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="none">Nobody yet</option>
          </select>
        </label>
        <button type="submit" className={buttonClass("dark")}>
          <Icon name="search" className="text-[18px]" />
          Find
        </button>
      </form>

      <div className={cx("grid grid-cols-1 items-start gap-5", detail && "min-[1200px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
        <div className={cx(detail && "max-[1199px]:hidden")}>
          {rows.length === 0 ? (
            <Empty icon="mail" title={f.q || f.kind || f.assigned || f.status ? "Nothing matches these filters" : "No enquiries yet"}>
              {f.q || f.kind || f.assigned || f.status ? (
                <Link href="/admin/enquiries" className="font-semibold text-forest underline underline-offset-4">
                  Show all enquiries
                </Link>
              ) : (
                "Trip requests and contact messages from the website will land here."
              )}
            </Empty>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {rows.map((e) => {
                const on = detail?.id === e.id;
                return (
                  <li key={e.id}>
                    <Link
                      href={href(f, { ref: e.ref })}
                      scroll={false}
                      aria-current={on ? "true" : undefined}
                      className={cx(
                        "flex items-start gap-3 rounded-[18px] border p-3.5 transition-colors",
                        on ? "border-forest bg-paper shadow-[0_10px_30px_-20px_rgba(23,53,45,.5)]" : "border-forest/10 bg-paper hover:border-forest/30",
                      )}
                    >
                      <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", e.status === "New" ? "bg-lime" : "bg-sage")}>
                        <Icon name={e.kind === "Trip" ? "flight_takeoff" : "chat"} className="text-[19px] text-forest" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex items-center gap-2">
                          <strong className={cx("truncate text-[15px]", e.status === "New" && "font-extrabold")}>{e.name}</strong>
                          {e.country && <span className="truncate text-[12px] text-muted">· {e.country}</span>}
                        </span>
                        <span className="truncate text-[13px] text-muted">
                          {e.kind === "Trip" ? `${e.subject} · ${e.tourTitle ?? "Tailor-made"}` : e.subject}
                        </span>
                        <span className={cx(mono, "text-[9px] text-muted")}>
                          {e.ref} · {e.assignedName ? e.assignedName.toUpperCase() : "UNASSIGNED"}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1.5">
                        <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
                        <span className="text-[12px] text-muted">{timeAgo(e.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm">
              {f.page > 1 ? (
                <Link href={href(f, { page: f.page - 1 })} className={buttonClass("outline", "sm")}>
                  Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Page {f.page} of {pages} · {total} enquiries
              </span>
              {f.page < pages ? (
                <Link href={href(f, { page: f.page + 1 })} className={buttonClass("outline", "sm")}>
                  Older
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </div>

        {ref && !detail && (
          <Empty icon="search" title={`${ref} wasn't found`}>
            It may have been deleted.{" "}
            <Link href={href(f)} className="font-semibold underline">
              Back to the inbox
            </Link>
          </Empty>
        )}

        {detail && (
          <EnquiryView
            e={detail}
            backHref={href(f)}
            staff={team}
            canDelete={can(staff.role, "enquiries.delete")}
          />
        )}
      </div>
    </>
  );
}

const DETAIL_LABELS: Record<string, string> = {
  service: "Service",
  dates: "Dates",
  travellers: "Travellers",
  styles: "Travel style",
  budget: "Budget per person",
  hotel: "Hotel class",
};

/** Trip answers as readable rows. */
function tripRows(d: Record<string, unknown> | null): [string, string][] {
  if (!d) return [];
  const rows: [string, string][] = [];
  if (d.service) rows.push([DETAIL_LABELS.service, String(d.service)]);
  rows.push([DETAIL_LABELS.dates, d.dateMode === "exact" ? `${d.from} → ${d.to}` : `Flexible · ${d.month || "—"}`]);
  rows.push([DETAIL_LABELS.travellers, `${d.adults} adult(s)${Number(d.children) ? `, ${d.children} child(ren)` : ""}`]);
  if (Array.isArray(d.styles)) rows.push([DETAIL_LABELS.styles, d.styles.join(", ")]);
  if (typeof d.budget === "number") rows.push([DETAIL_LABELS.budget, `USD ${d.budget.toLocaleString("en-US")}${d.budget >= 10000 ? "+" : ""}`]);
  if (d.hotel) rows.push([DETAIL_LABELS.hotel, String(d.hotel)]);
  return rows;
}

function EnquiryView({ e, backHref, staff, canDelete }: { e: EnquiryDetail; backHref: string; staff: { id: string; name: string }[]; canDelete: boolean }) {
  const first = e.name.split(/\s+/)[0];
  const mail = `mailto:${e.email}?subject=${encodeURIComponent(`Your ${e.kind === "Trip" ? "trip enquiry" : "message"} ${e.ref} · Greenway World Tours`)}&body=${encodeURIComponent(`Hi ${first},\n\n`)}`;
  const wa = e.phoneDigits ? `https://wa.me/${e.phoneDigits}?text=${encodeURIComponent(`Hi ${first}, this is Greenway World Tours about your enquiry ${e.ref}.`)}` : null;
  const rows = e.kind === "Trip" ? tripRows(e.details ?? null) : [];

  return (
    <article aria-label={`Enquiry ${e.ref}`} className="overflow-hidden rounded-[22px] border border-forest/10 bg-paper shadow-[0_10px_30px_-24px_rgba(23,53,45,.45)] min-[1200px]:sticky min-[1200px]:top-6">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-night px-5 py-3 text-ivory">
        <span className={cx(mono, "flex items-center gap-2")}>
          <Link href={backHref} scroll={false} className="grid size-7 place-items-center rounded-full border border-ivory/25 min-[1200px]:hidden" aria-label="Back to the list">
            <Icon name="arrow_back" className="text-[16px]" />
          </Link>
          {e.kind === "Trip" ? "TRIP REQUEST" : "CONTACT MESSAGE"} · {e.ref}
        </span>
        <span className={cx(mono, "text-amber")}>{formatDateTime(e.createdAt)}</span>
      </header>

      <div className="flex flex-col gap-6 p-5 min-[700px]:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 font-serif text-[34px] font-normal leading-none">{e.name}</h2>
            <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
          </div>
          <p className="m-0 text-[15px] text-muted">
            {e.kind === "Trip" ? (
              <>
                {e.subject} · <strong className="text-forest">{e.tourTitle ?? "Tailor-made"}</strong>
              </>
            ) : (
              <>
                About: <strong className="text-forest">{e.subject}</strong>
                {e.replyVia && <> · prefers {e.replyVia}</>}
              </>
            )}
            {e.country && <> · lives in {e.country}</>}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={mail} className={buttonClass("primary", "sm")}>
              <Icon name="mail" className="text-[17px]" />
              Reply by email
            </a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={buttonClass("dark", "sm")}>
                <Icon name="chat" className="text-[17px]" />
                WhatsApp
              </a>
            )}
            {e.phoneDigits && (
              <a href={`tel:+${e.phoneDigits}`} className={buttonClass("outline", "sm")}>
                <Icon name="call" className="text-[17px]" />
                Call
              </a>
            )}
          </div>
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Email</dt>
            <dd className="m-0 flex min-w-0 items-center gap-1">
              <span className="truncate">{e.email}</span>
              <CopyButton value={e.email} label="Copy" />
            </dd>
            <dt className="text-muted">Phone</dt>
            <dd className="m-0 flex min-w-0 items-center gap-1">
              <span className="truncate">{e.phone || "—"}</span>
              {e.phone && <CopyButton value={e.phone} label="Copy" />}
            </dd>
          </dl>
        </div>

        {rows.length > 0 && (
          <Card code="TRIP DETAILS" className="!bg-ivory !p-4 !shadow-none">
            <dl className="m-0 grid grid-cols-1 gap-x-5 gap-y-3 min-[560px]:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-1">
                  <dt className={cx(mono, "text-[9px] text-muted")}>{k}</dt>
                  <dd className="m-0 text-[15px] font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          <span className={cx(mono, "text-muted")}>MESSAGE</span>
          <p className="m-0 whitespace-pre-wrap rounded-2xl bg-ivory p-4 text-[15px] leading-relaxed">{e.message || <span className="text-muted">No message.</span>}</p>
        </div>

        <EnquiryControls id={e.id} refCode={e.ref} status={e.status} closedReason={e.closedReason} assignedTo={e.assignedTo} staff={staff} canDelete={canDelete} />

        <div className="flex flex-col gap-3">
          <span className={cx(mono, "text-muted")}>TIMELINE</span>
          <ol className="m-0 flex list-none flex-col gap-0 p-0">
            {e.events.map((ev) => (
              <li key={ev.id} className="relative flex gap-3 pb-4 pl-1 last:pb-0">
                <span aria-hidden="true" className="relative mt-1.5 flex flex-col items-center">
                  <span className={cx("size-2.5 rounded-full", ev.type === "note" ? "bg-amber" : ev.type === "status" ? "bg-moss" : "bg-forest/40")} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-[13px] text-muted">
                    <strong className="text-forest">{ev.actorName ?? (ev.type === "created" ? "Website" : "Someone")}</strong> ·{" "}
                    {ev.type === "status" ? (
                      <>
                        {ev.fromStatus} → <strong className="text-forest">{ev.toStatus}</strong>
                        {ev.body ? ` (${ev.body})` : ""}
                      </>
                    ) : ev.type === "note" ? (
                      "added a note"
                    ) : (
                      ev.body
                    )}{" "}
                    · {formatDateTime(ev.createdAt)}
                  </span>
                  {ev.type === "note" && <p className="m-0 whitespace-pre-wrap rounded-xl bg-amber/10 px-3 py-2 text-sm">{ev.body}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </article>
  );
}
