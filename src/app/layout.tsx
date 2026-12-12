import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { fontVariables } from "./fonts";
import { defaultLocale, localeMeta } from "@/i18n/config";
import { defaultOgImage, siteUrl } from "@/lib/seo";
import { CompassCursor } from "@/components/motion/CompassCursor";
import { PageTransitions } from "@/components/motion/PageTransitions";
import { SiteOnly } from "@/components/motion/SiteOnly";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Greenway World Tours — Travel beyond the ordinary",
    template: "%s · Greenway World Tours",
  },
  description:
    "Private, tailor-made Sri Lanka tours and complete travel solutions — flights, hotels, transfers and visas — from Greenway World Tours, Sri Lanka.",
  applicationName: "Greenway World Tours",
  openGraph: {
    type: "website",
    siteName: "Greenway World Tours",
    locale: localeMeta[defaultLocale].ogLocale,
    images: [{ url: defaultOgImage(), width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#17352D",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: marks JS as available (enables entrance-animation
 * start states), flags reduced motion, and decides whether to play the
 * first-visit intro. A fail-safe removes the flags if the app never boots,
 * so content can never stay hidden.
 */
const EARLY_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');try{var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm)d.classList.add('rm');if(!rm&&location.pathname==='/'&&!localStorage.getItem('gwt_intro_seen'))d.classList.add('gw-intro')}catch(e){}setTimeout(function(){if(!window.__gwReady)d.classList.remove('js','gw-intro')},6000)})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The proxy sets a per-request nonce; inline scripts must carry it to pass the CSP.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={localeMeta[defaultLocale].htmlLang} className={fontVariables} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="fixed left-3 top-[-60px] z-[100] rounded-xl bg-lime px-[18px] py-3 font-bold text-forest focus:top-3"
        >
          Skip to content
        </a>
        {children}
        <SiteOnly>
          <PageTransitions />
          <CompassCursor />
          {/* Paper grain over everything. */}
          <div aria-hidden="true" className="grain pointer-events-none fixed inset-0 z-[9990] opacity-[.07] mix-blend-multiply" />
        </SiteOnly>
      </body>
    </html>
  );
}
