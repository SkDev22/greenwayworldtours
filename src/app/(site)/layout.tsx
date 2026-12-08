import { getSiteSettings } from "@/lib/content";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CookieNotice } from "@/components/layout/Floating";

/** Shared chrome for the marketing pages (home, tours, tour detail, legal). */
export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const site = await getSiteSettings();
  return (
    <>
      <SiteHeader whatsapp={site.whatsappNumber} phoneDisplay={site.phoneDisplay} />
      {children}
      <CookieNotice />
    </>
  );
}
