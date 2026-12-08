import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/content";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Terms of Use", alternates: { canonical: "/terms" } };

/** [DRAFT — replace with your booking terms and conditions before launch.] */
export default async function TermsPage() {
  const site = await getSiteSettings();
  return (
    <LegalPage title="Terms of Use" updated="DRAFT" site={site}>
      <p className="rounded-xl bg-amber/20 p-4 text-sm">
        [Draft for review] Replace this page with your booking terms: payments, deposits, cancellations, refunds, liability and insurance.
      </p>
      <h2>Using this website</h2>
      <p>
        The tours, itineraries and prices on this website are for information and may change. Sending an enquiry does not create a booking; a
        booking is confirmed only when you accept our written quote.
      </p>
      <h2>Prices</h2>
      <p>Prices are per person in US dollars unless stated otherwise, and depend on dates, group size and hotel class.</p>
      <h2>Contact</h2>
      <p>
        Questions about these terms: <a className="underline" href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </LegalPage>
  );
}
