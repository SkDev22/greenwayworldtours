import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/guard";
import { can } from "@/lib/auth/roles";
import { getContentForEdit } from "@/lib/admin/content-server";
import type { ContentKey } from "@/lib/cms/schemas";
import { features } from "@/lib/env";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { SectionNav } from "@/components/admin/SectionNav";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const staff = await requirePermission("settings.manage");
  const sections: { key: ContentKey; label: string; code: string }[] = [
    { key: "site", label: "Contact details", code: "01" },
    { key: "hours", label: "Opening hours", code: "02" },
    ...(can(staff.role, "settings.notifications") ? [{ key: "notifications" as const, label: "Enquiry alerts", code: "03" }] : []),
  ];
  const { s } = await searchParams;
  const section = sections.find((x) => x.key === s) ?? sections[0];
  const data = await getContentForEdit(section.key);

  return (
    <>
      <PageHeader code="05 · SETTINGS" title="Company" emphasis="settings" description="Contact details, opening hours and who is told about new enquiries." />
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-[220px_minmax(0,1fr)]">
        <SectionNav items={sections} current={section.key} base="/admin/settings" />
        <div className="flex min-w-0 flex-col gap-4">
          {section.key === "notifications" && !features.email && (
            <Notice tone="warn">Email sending isn’t set up yet (RESEND_API_KEY), so no alerts are sent. Enquiries are still saved in the inbox.</Notice>
          )}
          {section.key === "notifications" && (
            <Notice>If this list is empty, alerts go to the address in the ENQUIRY_TO_EMAIL setting on the server.</Notice>
          )}
          {data.invalid && <Notice tone="warn">The saved version doesn’t pass the current rules, so the website is showing the built-in version. Saving again fixes it.</Notice>}
          <ContentEditor key={section.key} contentKey={section.key} initial={data.value} customised={data.customised} updated={data.updated} />
        </div>
      </div>
    </>
  );
}
