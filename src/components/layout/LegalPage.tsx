import type { ReactNode } from "react";
import type { SiteSettings } from "@/content/types";
import { CompactFooter } from "./SiteFooter";

/** Simple long-form page shell for legal content. */
export function LegalPage({ title, updated, site, children }: { title: string; updated: string; site: SiteSettings; children: ReactNode }) {
  return (
    <div className="relative min-h-screen bg-ivory">
      <main id="main">
        <section className="bg-[radial-gradient(80%_90%_at_80%_20%,#1F4537_0%,#10281F_50%,#0B1A15_100%)] px-[clamp(20px,4vw,56px)] pb-16 pt-[clamp(140px,18vh,190px)] text-ivory">
          <div className="site-container flex flex-col gap-4">
            <span className="font-mono text-xs font-medium tracking-[.22em] text-lime">LAST UPDATED · {updated}</span>
            <h1 className="m-0 font-serif text-[clamp(48px,6vw,96px)] font-normal leading-none tracking-[-.02em]">{title}</h1>
          </div>
        </section>
        <article className="mx-auto max-w-[760px] px-[clamp(20px,4vw,56px)] py-16 text-[17px] leading-[1.7] [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-[32px] [&_h2]:font-normal [&_h2]:leading-tight [&_li]:mb-1.5 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </article>
      </main>
      <CompactFooter site={site} heading="Questions?" emphasis="We're one message away." />
    </div>
  );
}
