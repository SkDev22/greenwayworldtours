import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings, getTours } from "@/lib/content";
import { DESTINATIONS, type Enquiry } from "@/lib/enquiry/schema";
import { whatsappHref } from "@/lib/site";
import type { TourCategory } from "@/content/types";
import { Logo } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/Icon";
import { MotionScope } from "@/components/motion/MotionScope";
import { PlanWizard, type PlanPrefill, type TourOption } from "@/components/plan/PlanWizard";

export const metadata: Metadata = {
  title: "Plan Your Trip",
  description: "Tell us where, when and how you like to travel — a Greenway travel designer replies within 24 hours with a tailored itinerary. No payment needed.",
  alternates: { canonical: "/plan-your-trip" },
};

const CATEGORY_STYLE: Record<TourCategory, TourOption["styles"]> = {
  Culture: ["Culture"],
  Romantic: ["Romantic", "Beach"],
  Spiritual: ["Spiritual", "Culture"],
  Nature: ["Nature & Wildlife", "Adventure"],
  Discovery: ["Culture", "Nature & Wildlife"],
};

const str = (v: string | string[] | undefined, max = 80) => (typeof v === "string" ? v.slice(0, max) : undefined);

export default async function PlanPage({ searchParams }: PageProps<"/plan-your-trip">) {
  const [tours, site, sp] = await Promise.all([getTours(), getSiteSettings(), searchParams]);

  // URL parameters are untrusted: accept only known values and sane ranges.
  const destParam = str(sp.dest);
  const dest = (DESTINATIONS as readonly string[]).includes(destParam ?? "")
    ? (destParam as Enquiry["dest"])
    : destParam
      ? "Other"
      : undefined;
  const adults = Number(str(sp.adults, 3));
  const date = str(sp.date, 10);
  const when = str(sp.when, 40)?.replace(/[^\w\s·,./-]/g, "");
  const service = str(sp.service, 60)?.replace(/[^\w\s&-]/g, "");
  const notes = [
    destParam && dest === "Other" ? `Destination: ${destParam.replace(/[^\w\s-]/g, "")}` : "",
    when ? `Preferred dates: ${when}` : "",
    service ? `Interested in: ${service}` : "",
  ].filter(Boolean);

  const prefill: PlanPrefill = {
    tour: tours.some((t) => t.slug === sp.tour) ? (sp.tour as string) : undefined,
    dest,
    adults: Number.isInteger(adults) && adults >= 1 && adults <= 30 ? adults : undefined,
    from: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    service,
    note: notes.join("\n") || undefined,
  };

  const options: TourOption[] = tours.map((t) => ({ slug: t.slug, title: t.title, styles: CATEGORY_STYLE[t.category] }));

  return (
    <MotionScope className="relative flex min-h-screen flex-col overflow-x-clip bg-ivory">
      <header className="sticky top-0 z-30 border-b border-forest/8 bg-ivory/85 backdrop-blur-[16px]">
        <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-[clamp(16px,3vw,40px)] py-3 text-forest">
          <Logo size="sm" />
          <span className="flex-1" />
          <a
            href={whatsappHref(site.whatsappNumber, "Hi Greenway, I need help planning a trip")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[42px] shrink-0 items-center gap-2 rounded-full border border-forest/20 px-4 text-sm font-bold"
          >
            <Icon name="chat" className="text-lg" />
            <span className="max-[559px]:hidden">Need help? WhatsApp</span>
            <span className="min-[560px]:hidden">Help</span>
          </a>
          <Link href="/" data-route="→ HOME BASE" aria-label="Exit planner" className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full border border-forest/20">
            <Icon name="close" className="text-xl" />
          </Link>
        </div>
      </header>
      <PlanWizard
        tours={options}
        prefill={prefill}
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined}
        whatsapp={site.whatsappNumber}
      />
    </MotionScope>
  );
}
