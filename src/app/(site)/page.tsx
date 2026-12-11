import type { Metadata } from "next";
import { getHomeContent, getSiteSettings, getTours } from "@/lib/content";
import { defaultOgImage, organizationLd } from "@/lib/seo";
import { MotionScope } from "@/components/motion/MotionScope";
import { FlightPath } from "@/components/motion/FlightPath";
import { Preloader } from "@/components/motion/Preloader";
import { JsonLd } from "@/components/ui/JsonLd";
import { WhatsAppFab } from "@/components/layout/Floating";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WindowHero } from "@/components/home/WindowHero";
import { GlobeJourney } from "@/components/home/GlobeJourney";
import { Clouds } from "@/components/home/Clouds";
import { Philosophy } from "@/components/home/Philosophy";
import { WhyGreenway } from "@/components/home/WhyGreenway";
import { FeaturedTours } from "@/components/home/FeaturedTours";
import { Services } from "@/components/home/Services";
import { Experiences } from "@/components/home/Experiences";
import { StatsBoard } from "@/components/home/StatsBoard";
import { Stories } from "@/components/home/Stories";
import { Gallery } from "@/components/home/Gallery";
import { FinalCta } from "@/components/home/FinalCta";

export const metadata: Metadata = {
  title: { absolute: "Greenway World Tours — Travel beyond the ordinary" },
  alternates: { canonical: "/" },
  openGraph: { url: "/", images: [{ url: defaultOgImage(), width: 1200, height: 630 }] },
};

export default async function HomePage() {
  const [site, tours, home] = await Promise.all([getSiteSettings(), getTours(), getHomeContent()]);
  // The view through the hero window: one signature photo per tour, then the coast.
  const heroShots = [
    // Window-seat views: aerials first.
    tours[0]?.gallery[0], // Sigiriya from the air
    tours[0]?.gallery[4], // South coast from above
    tours[1]?.gallery[0], // Tea estates in mist
    tours[0]?.gallery[1], // Nine Arch Bridge
    tours[0]?.gallery[3], // Stilt fishermen
  ].filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <MotionScope className="relative overflow-x-clip bg-ivory">
      <JsonLd data={organizationLd(site)} />
      <Preloader />
      <main id="main">
        <WindowHero shots={heroShots} />
        <GlobeJourney
          destinations={home.destinations}
          tours={tours.map((t) => ({ slug: t.slug, code: t.code, title: t.title, days: t.days, stops: t.stops.map((s) => [s.lon, s.lat] as [number, number]) }))}
        />
        <Clouds variant="hero" />
        <Philosophy />
        <WhyGreenway />
        <FeaturedTours tours={tours} destinations={home.destinations} />
        <Services services={home.services} />
        <Experiences experiences={home.experiences} />
        <StatsBoard stats={home.stats} />
        <Stories stories={home.testimonials} />
        <Gallery items={home.gallery} />
        <Clouds variant="cta" />
        <FinalCta whatsapp={site.whatsappNumber} />
      </main>
      <SiteFooter site={site} services={home.services} />
      <WhatsAppFab number={site.whatsappNumber} />
      <FlightPath />
    </MotionScope>
  );
}
