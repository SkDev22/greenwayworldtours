import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { requirePermission } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { tours } from "@/lib/db/schema";
import { tourSchema } from "@/lib/cms/schemas";
import { seedTours } from "@/content/seed/tours";
import { ImportToursButton, NewTourButton, TourRowControls } from "@/components/admin/TourControls";
import { Badge, Card, Notice, PageHeader, cx, mono, timeAgo } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Tours" };

const fare = (n: number | null) => (n ? `USD ${n.toLocaleString("en-US")}` : "Price not shown");

export default async function ToursPage() {
  await requirePermission("tours.manage");
  const rows = await db
    .select({ id: tours.id, slug: tours.slug, status: tours.status, data: tours.data, updatedAt: tours.updatedAt })
    .from(tours)
    .orderBy(asc(tours.sortOrder), asc(tours.createdAt));

  return (
    <>
      <PageHeader
        code="03 · TOURS"
        title="Island"
        emphasis="tours"
        description="Itineraries, route maps, prices and photos. Drafts are only visible to staff (use Preview). The order here is the order on the website."
        actions={<NewTourButton />}
      />

      {rows.length === 0 ? (
        <Card code="BUILT-IN" title="The website is showing the built-in tours" description="These came with the website. Make them editable to change, reorder or unpublish them. They stay on the website exactly as they are.">
          <ul className="m-0 mb-5 flex list-none flex-col divide-y divide-forest/10 p-0">
            {seedTours.map((t) => (
              <li key={t.slug} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="flex items-center gap-3">
                  <span className={cx(mono, "w-14 text-[9px] text-muted")}>{t.code}</span>
                  <strong className="text-[15px]">{t.title}</strong>
                </span>
                <span className="text-[13px] text-muted">
                  {t.days} days · {fare(t.priceFrom)}
                </span>
              </li>
            ))}
          </ul>
          <ImportToursButton />
        </Card>
      ) : (
        <Card>
          <ol className="m-0 flex list-none flex-col divide-y divide-forest/10 p-0">
            {rows.map((r, i) => {
              const valid = tourSchema.safeParse(r.data).success;
              return (
                <li key={r.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 min-[860px]:flex-row min-[860px]:items-center min-[860px]:justify-between">
                  <Link href={`/admin/tours/${r.id}`} className="group flex min-w-0 items-start gap-3.5">
                    <span className={cx(mono, "mt-1 w-14 shrink-0 text-[9px] text-muted")}>{r.data.code}</span>
                    <span className="flex min-w-0 flex-col gap-1.5">
                      <strong className="text-[16px] leading-tight text-forest group-hover:underline group-hover:underline-offset-4">{r.data.title}</strong>
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
                        <Badge tone={r.status === "published" ? "lime" : "neutral"}>{r.status === "published" ? "On the website" : "Draft"}</Badge>
                        {!valid && <Badge tone="amber">Needs attention</Badge>}
                        <span>
                          {r.data.days} days · {fare(r.data.priceFrom)}
                        </span>
                        <span className="font-mono text-[12px]">/tours/{r.slug}</span>
                        <span>edited {timeAgo(r.updatedAt)}</span>
                      </span>
                    </span>
                  </Link>
                  <TourRowControls id={r.id} status={r.status} first={i === 0} last={i === rows.length - 1} />
                </li>
              );
            })}
          </ol>
        </Card>
      )}
      {rows.length > 0 && rows.every((r) => r.status === "draft") && (
        <Notice tone="warn" className="mt-4">
          No tours are published, so the Tours page on the website is empty.
        </Notice>
      )}
    </>
  );
}
