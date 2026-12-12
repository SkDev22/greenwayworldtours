import type { Metadata } from "next";
import { getContent, getSiteSettings } from "@/lib/content";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

/**
 * [DRAFT — have this reviewed by a legal adviser before launch.]
 * It describes exactly what this website does with personal data.
 */
export default async function PrivacyPage() {
  const [site, { retentionMonths }] = await Promise.all([getSiteSettings(), getContent("system")]);
  return (
    <LegalPage title="Privacy Policy" updated="DRAFT" site={site}>
      <p className="rounded-xl bg-amber/20 p-4 text-sm">
        [Draft for review] This policy describes how this website handles personal data. Please have it reviewed against Sri Lanka&apos;s Personal Data
        Protection Act No. 9 of 2022 and any other laws that apply to your customers before publishing.
      </p>
      <h2>Who we are</h2>
      <p>
        {site.name}, Sri Lanka. Contact: <a className="underline" href={`mailto:${site.email}`}>{site.email}</a> · {site.phoneDisplay}.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Trip enquiries:</strong> your name, email, phone/WhatsApp number, country of residence, travel dates, number of travellers,
          preferences, budget and any message you write.
        </li>
        <li>
          <strong>Contact form:</strong> your name, email, optional phone/WhatsApp number, the topic you choose and your message.
        </li>
        <li>
          <strong>Newsletter:</strong> your email address.
        </li>
        <li>
          <strong>Security data:</strong> a one-way hash of your IP address, used only to limit abuse of our forms. We do not store your raw IP
          address.
        </li>
      </ul>
      <h2>How we use it</h2>
      <p>
        To reply to your enquiry, prepare and manage your trip, and — only if you subscribed and confirmed your email — send you travel
        inspiration. Only our staff can see your enquiry, after signing in to our secure staff system. We do not sell your data.
      </p>
      <h2>Who processes it for us</h2>
      <ul>
        <li>Neon (our database, which stores enquiries and newsletter sign-ups)</li>
        <li>Resend (sending emails)</li>
        <li>Cloudflare Turnstile (checking that form submissions come from people, not bots)</li>
        <li>Netlify (website hosting)</li>
      </ul>
      <h2>Cookies and local storage</h2>
      <p>
        We store a few small preferences in your browser (for example, that you have seen the intro animation and your cookie choice). We do not
        currently use advertising or analytics cookies. If we add analytics, we will only enable it after you choose &quot;Accept all&quot;.
      </p>
      <h2>How long we keep it</h2>
      <p>[To confirm] Once an enquiry is closed, we delete it automatically after {retentionMonths} months. Newsletter sign-ups that are never confirmed are deleted after 7 days. You can ask us to delete your data at any time.</p>
      <h2>Your rights</h2>
      <p>You can ask to see, correct or delete your data, or unsubscribe from emails, by contacting {site.email}.</p>
    </LegalPage>
  );
}
