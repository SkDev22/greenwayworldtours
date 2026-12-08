import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

/** 404 — "Looks like this flight got lost". */
export default function NotFound() {
  return (
    <main
      id="main"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(90%_80%_at_50%_110%,#1F4537_0%,#0B1A15_65%)] px-6 py-24 text-center text-ivory"
    >
      <div aria-hidden="true" className="stars absolute inset-0 opacity-20" />
      <div className="relative flex max-w-[640px] flex-col items-center gap-6">
        <div aria-hidden="true" className="relative grid h-40 w-40 place-items-center">
          <span className="absolute inset-0 rounded-full border-[1.5px] border-dashed border-lime/50 motion-safe:animate-[spin_12s_linear_infinite]">
            <Icon name="flight" className="absolute -top-3 left-1/2 -translate-x-1/2 rotate-90 text-[28px] text-lime" />
          </span>
          <Icon name="public" className="text-[64px] text-ivory/80" />
        </div>
        <span className="font-mono text-xs font-medium tracking-[.3em] text-amber">ERROR 404 · ROUTE NOT FOUND</span>
        <h1 className="m-0 font-serif text-[clamp(44px,6vw,84px)] font-normal leading-[.95] tracking-[-.02em]">
          Looks like this flight <em className="italic text-lime">got lost.</em>
        </h1>
        <p className="m-0 text-ivory/80">The page you&apos;re looking for has moved or never existed.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-[58px] items-center rounded-full bg-lime px-7 font-extrabold text-forest">
            Return to Home Base
          </Link>
          <Link href="/tours" className="inline-flex h-[58px] items-center rounded-full border border-ivory/35 px-7 font-semibold">
            Browse tours
          </Link>
        </div>
      </div>
    </main>
  );
}
