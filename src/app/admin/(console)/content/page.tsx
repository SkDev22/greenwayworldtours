import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/guard";
import { getContentForEdit } from "@/lib/admin/content-server";
import type { ContentKey } from "@/lib/cms/schemas";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { SectionNav } from "@/components/admin/SectionNav";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Website content" };

const SECTIONS: { key: ContentKey; label: string; code: string }[] = [
  { key: "destinations", label: "Destinations", code: "01" },
  { key: "abroad", label: "Trips abroad", code: "02" },
  { key: "services", label: "Services", code: "03" },
  { key: "experiences", label: "Experiences", code: "04" },
  { key: "gallery", label: "Gallery", code: "05" },
  { key: "testimonials", label: "Traveller stories", code: "06" },
  { key: "stats", label: "Departures board", code: "07" },
  { key: "contactFaqs", label: "Contact questions", code: "08" },
  { key: "group", label: "Our Group", code: "09" },
];

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  await requirePermission("content.manage");
  const { s } = await searchParams;
  const section = SECTIONS.find((x) => x.key === s) ?? SECTIONS[0];
  const data = await getContentForEdit(section.key);

  return (
    <>
      <PageHeader code="04 · WEBSITE CONTENT" title="Website" emphasis="content" description="Edit the home page sections, stories and the Our Group page. Changes go live as soon as you save. Tours have their own page." />
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-[220px_minmax(0,1fr)]">
        <SectionNav items={SECTIONS} current={section.key} base="/admin/content" />
        <div className="flex min-w-0 flex-col gap-4">
          {data.invalid && <Notice tone="warn">The saved version of this section doesn’t pass the current rules, so the website is showing the built-in version. Saving again fixes it.</Notice>}
          <ContentEditor key={section.key} contentKey={section.key} initial={data.value} customised={data.customised} updated={data.updated} />
        </div>
      </div>
    </>
  );
}
