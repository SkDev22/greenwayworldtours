import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { tours } from "@/lib/db/schema";
import { tourSchema } from "@/lib/cms/schemas";
import { Icon } from "@/components/ui/Icon";
import { TourEditor } from "@/components/admin/TourEditor";
import { TourEditorActions } from "@/components/admin/TourControls";
import { Badge, Notice, PageHeader, formatDateTime } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit tour" };

export default async function EditTourPage({ params }: PageProps<"/admin/tours/[id]">) {
  await requirePermission("tours.manage");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [row] = await db.select().from(tours).where(eq(tours.id, id)).limit(1);
  if (!row) notFound();
  const valid = tourSchema.safeParse(row.data).success;

  return (
    <>
      <Link href="/admin/tours" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-muted hover:text-forest">
        <Icon name="arrow_back" className="text-[17px]" /> All tours
      </Link>
      <PageHeader
        code={`03 · TOURS · ${row.data.code}`}
        title={row.data.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={row.status === "published" ? "lime" : "neutral"}>{row.status === "published" ? "On the website" : "Draft"}</Badge>
            <span>Last saved {formatDateTime(row.updatedAt)}</span>
            {row.status === "published" && (
              <a href={`/tours/${row.slug}`} target="_blank" rel="noopener" className="font-semibold text-forest underline underline-offset-4">
                View on website
              </a>
            )}
          </span>
        }
        actions={<TourEditorActions id={row.id} slug={row.slug} status={row.status} />}
      />
      {!valid && (
        <Notice tone="warn" className="mb-4">
          Some fields don’t pass the current rules{row.status === "published" ? ", so this tour is hidden from the website" : ""}. Press Save to see which.
        </Notice>
      )}
      <TourEditor key={row.id}id={row.id} tour={row.data} />
    </>
  );
}
