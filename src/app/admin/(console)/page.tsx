import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { enquiries, newsletterSubscribers, tours } from "@/lib/db/schema";
import { requirePermission } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card, Empty, Notice, PageHeader, Stat, buttonClass, mono, timeAgo } from "@/components/admin/ui";
import { STATUS_TONE } from "@/lib/admin/enquiries";

export const metadata: Metadata = { title: "Dashboard" };

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", hour: "numeric", hour12: false }).format(new Date()));
  return h < 12 ? "Good morning," : h < 17 ? "Good afternoon," : "Good evening,";
};

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const staff = await requirePermission("dashboard.view");
  const sp = await searchParams;
  const seeEnquiries = can(staff.role, "enquiries.view");
  const seeContent = can(staff.role, "tours.manage");

  const [stats, recent, tourCount, subs] = await Promise.all([
    seeEnquiries
      ? Promise.all([
          db.select({ n: count() }).from(enquiries).where(eq(enquiries.status, "New")),
          db.select({ n: count() }).from(enquiries).where(gte(enquiries.createdAt, sql`now() - interval '7 days'`)),
          db.select({ n: count() }).from(enquiries).where(and(eq(enquiries.assignedTo, staff.id), eq(enquiries.status, "New"))),
          db.select({ n: count() }).from(enquiries).where(eq(enquiries.status, "Booked")),
        ]).then((r) => r.map(([x]) => x.n))
      : null,
    seeEnquiries
      ? db
          .select({ ref: enquiries.ref, kind: enquiries.kind, status: enquiries.status, name: enquiries.name, subject: enquiries.subject, tourTitle: enquiries.tourTitle, createdAt: enquiries.createdAt })
          .from(enquiries)
          .orderBy(desc(enquiries.createdAt))
          .limit(6)
      : [],
    seeContent ? db.select({ n: count() }).from(tours).where(eq(tours.status, "published")) : null,
    can(staff.role, "newsletter.view") ? db.select({ n: count() }).from(newsletterSubscribers).where(eq(newsletterSubscribers.status, "active")) : null,
  ]);

  return (
    <>
      <PageHeader code="GW 001 · DASHBOARD" title={greeting()} emphasis={`${staff.name.split(/\s+/)[0]}.`} description="Here's what's waiting for you today." />
      {sp.denied === "1" && (
        <Notice tone="warn" className="mb-5">
          Your role doesn&apos;t include that section. Ask an admin if you need access.
        </Notice>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
        {stats && (
          <>
            <Stat tone="dark" label="NEW ENQUIRIES" value={String(stats[0]).padStart(2, "0")} note="Waiting for a first reply" />
            <Stat label="LAST 7 DAYS" value={String(stats[1]).padStart(2, "0")} note="Enquiries received" />
            <Stat label="ASSIGNED TO YOU" value={String(stats[2]).padStart(2, "0")} note="New, assigned to you" />
            <Stat label="BOOKED" value={String(stats[3]).padStart(2, "0")} note="Trips confirmed" />
          </>
        )}
        {!stats && tourCount && <Stat tone="dark" label="LIVE TOURS" value={String(tourCount[0].n).padStart(2, "0")} note="Published on the website" />}
        {!stats && subs && <Stat label="SUBSCRIBERS" value={String(subs[0].n).padStart(2, "0")} note="Confirmed newsletter sign-ups" />}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 min-[1100px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {seeEnquiries ? (
          <Card
            code="ARRIVALS"
            title="Latest enquiries"
            actions={
              <Link href="/admin/enquiries" className={buttonClass("outline", "sm")}>
                Open inbox
              </Link>
            }
          >
            {recent.length === 0 ? (
              <Empty icon="mail" title="No enquiries yet">
                Trip requests from Plan Your Trip and messages from the contact page will land here.
              </Empty>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {recent.map((e) => (
                  <li key={e.ref} className="border-t border-forest/10 first:border-t-0">
                    <Link href={`/admin/enquiries?ref=${e.ref}`} className="flex items-center gap-3 py-3 hover:bg-forest/[.03]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage">
                        <Icon name={e.kind === "Trip" ? "flight_takeoff" : "chat"} className="text-[20px] text-moss" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <strong className="truncate text-[15px]">{e.name}</strong>
                        <span className="truncate text-[13px] text-muted">
                          {e.kind === "Trip" ? `${e.subject}${e.tourTitle ? ` · ${e.tourTitle}` : " · Tailor-made"}` : e.subject}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1.5">
                        <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
                        <span className={`${mono} text-[9px] text-muted`}>{timeAgo(e.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : (
          <Card code="WELCOME" title="Your sections">
            <p className="m-0 text-sm text-muted">Use the menu to edit tours, website content and settings.</p>
          </Card>
        )}

        <Card code="QUICK LINKS" title="Jump to">
          <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0">
            {[
              seeEnquiries && { href: "/admin/enquiries?status=New", icon: "mail", label: "Reply to new enquiries" },
              seeContent && { href: "/admin/tours", icon: "route", label: "Edit tours and prices" },
              can(staff.role, "content.manage") && { href: "/admin/content", icon: "table_rows", label: "Update website content" },
              can(staff.role, "settings.manage") && { href: "/admin/settings", icon: "schedule", label: "Office hours and contact details" },
              { href: "/admin/account", icon: "lock", label: "My account and two-factor" },
            ]
              .filter((x): x is { href: string; icon: string; label: string } => Boolean(x))
              .map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="flex items-center gap-3 rounded-2xl border border-forest/10 px-4 py-3 text-sm font-semibold hover:border-forest/30">
                    <Icon name={l.icon} className="text-[20px] text-moss" />
                    <span className="flex-1">{l.label}</span>
                    <Icon name="arrow_forward" className="text-[18px] text-muted" />
                  </Link>
                </li>
              ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
