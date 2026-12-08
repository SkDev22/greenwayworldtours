import { whatsappHref } from "@/lib/site";
import { Cta } from "@/components/ui/Cta";
import { Icon } from "@/components/ui/Icon";
import { RunwayScene } from "@/components/motion/RunwayScene";
import { Clouds } from "./Clouds";

/**
 * "Gate open · final call" — the closing call to action, set over an animated
 * night runway (lights streaming past, a plane taking off at the far end).
 */
export function FinalCta({ whatsapp }: { whatsapp: string }) {
  return (
    <section
      data-fp
      aria-labelledby="cta-title"
      className="relative grid min-h-[min(92vh,960px)] place-items-center overflow-hidden bg-[linear-gradient(180deg,#0B1A15_0%,#10261E_55%,#0B1A15_100%)] px-[clamp(20px,4vw,56px)] pb-[clamp(220px,30vh,320px)] pt-[clamp(120px,12vw,180px)] text-ivory"
    >
      <RunwayScene className="absolute inset-0" />
      {/* Soft scrim behind the text so it always reads over the scene. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_42%_at_50%_42%,rgba(11,26,21,.7)_0%,rgba(11,26,21,0)_100%)]" />
      <Clouds variant="cta" />
      <div className="relative z-[2] flex max-w-[1000px] flex-col items-center gap-7 text-center">
        <span data-reveal className="font-mono text-xs font-medium leading-none tracking-[.3em] text-amber">GATE OPEN · FINAL CALL</span>
        <h2
          id="cta-title"
          data-reveal
          className="m-0 font-serif text-[clamp(42px,8.4vw,140px)] font-normal leading-[.92] tracking-[-.025em] text-balance"
        >
          Your next adventure <em className="italic text-lime">starts here.</em>
        </h2>
        <p data-reveal className="m-0 max-w-[46ch] text-[clamp(15px,1.3vw,19px)] leading-[1.6] text-ivory/80">
          Journeys with meaning. Experiences with purpose. Tell us where you&apos;d like to go — we&apos;ll take care of the rest.
        </p>
        <div data-reveal className="flex flex-wrap justify-center gap-3">
          <Cta href="/plan-your-trip" route="CMB → YOUR TRIP" size="xl">
            Plan My Trip
          </Cta>
          <a
            href={whatsappHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            data-magnetic
            className="inline-flex h-16 items-center gap-2.5 rounded-full border border-ivory/35 bg-night/40 px-7 text-base font-semibold text-ivory backdrop-blur-sm hover:bg-ivory/[.08]"
          >
            <Icon name="chat" className="text-xl" />
            WhatsApp us
          </a>
        </div>
      </div>
    </section>
  );
}
