"use client";

import { useEffect, useState } from "react";
import { whatsappHref } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";

/** Floating WhatsApp button (gently bobs via data-bob). */
export function WhatsAppFab({ number, className = "" }: { number: string; className?: string }) {
  return (
    <div data-bob className={`fixed bottom-[clamp(16px,2vw,28px)] right-[clamp(16px,2vw,28px)] z-45 ${className}`}>
      <a
        href={whatsappHref(number)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        title="WhatsApp us"
        className="grid h-[52px] w-[52px] place-items-center rounded-full bg-lime min-[640px]:h-[62px] min-[640px]:w-[62px] text-forest shadow-[0_14px_30px_rgba(11,26,21,.3),0_0_0_6px_rgba(183,223,98,.2)]"
      >
        <Icon name="chat" fill className="text-[24px] min-[640px]:text-[28px]" />
      </a>
    </div>
  );
}

export const CONSENT_KEY = "gwt_consent";
export type Consent = "all" | "essential";

/** Read the visitor's cookie choice (for future analytics). */
export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "all" || v === "essential" ? v : null;
  } catch {
    return null;
  }
}

/**
 * "Before you board" consent notice. The site currently sets no tracking
 * cookies; this records the choice so analytics can respect it when added.
 */
export function CookieNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (getConsent()) return;
    const t = setTimeout(() => setShow(true), 2600);
    return () => clearTimeout(t);
  }, []);

  const choose = (c: Consent) => {
    try {
      localStorage.setItem(CONSENT_KEY, c);
    } catch {}
    window.dispatchEvent(new CustomEvent("gw:consent", { detail: c }));
    setShow(false);
  };

  if (!show) return null;
  return (
    <div
      role="dialog"
      aria-label="Cookie notice"
      className="fixed bottom-[clamp(12px,2vw,28px)] left-[clamp(12px,2vw,28px)] z-44 flex w-[min(380px,calc(100vw-110px))] flex-col gap-3.5 rounded-[20px] bg-ivory p-5 text-forest shadow-[0_24px_60px_rgba(11,26,21,.28)]"
    >
      <span className="flex items-center gap-2 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-teal">
        <Icon name="luggage" className="text-base" />
        BEFORE YOU BOARD
      </span>
      <p className="m-0 text-sm leading-[1.55]">
        We use cookies to remember your preferences and improve your journey through our site.{" "}
        <a href="/privacy" className="underline">Privacy</a>
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => choose("all")} className="h-[42px] rounded-full bg-forest px-[18px] font-bold text-ivory">
          Accept all
        </button>
        <button type="button" onClick={() => choose("essential")} className="h-[42px] rounded-full border border-forest/25 px-[18px] font-semibold">
          Essential only
        </button>
      </div>
    </div>
  );
}
