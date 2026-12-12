"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { confirmSubscription, unsubscribeSubscription } from "@/app/(site)/newsletter/actions";
import { Icon } from "@/components/ui/Icon";

type Outcome = "confirmed" | "already" | "expired" | "invalid" | "unsubscribed";

const MESSAGES: Record<Outcome, { tag: string; title: string; em: string; text: string; ok: boolean }> = {
  confirmed: { tag: "CONFIRMED", title: "You're", em: "on board.", text: "Thank you. We'll send travel ideas, new tours and seasonal offers now and then. Every email has an unsubscribe link.", ok: true },
  already: { tag: "ALREADY SUBSCRIBED", title: "You're already", em: "on board.", text: "Nothing more to do. Every email we send has an unsubscribe link.", ok: true },
  expired: { tag: "LINK EXPIRED", title: "That link has", em: "expired.", text: "Confirmation links work for 7 days. Sign up again at the bottom of any page and we'll send a new one.", ok: false },
  invalid: { tag: "INVALID LINK", title: "That link isn't", em: "valid.", text: "It may have been used already or copied incompletely. You can sign up again at the bottom of any page.", ok: false },
  unsubscribed: { tag: "UNSUBSCRIBED", title: "You've been", em: "unsubscribed.", text: "You won't receive any more newsletter emails from us. Enquiries you've sent us aren't affected.", ok: true },
};

/** One-button page for the links in newsletter emails (confirm or unsubscribe). */
export function NewsletterLinkPage({ mode, token }: { mode: "confirm" | "unsubscribe"; token: string }) {
  const [outcome, setOutcome] = useState<Outcome | null>(token ? null : "invalid");
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setOutcome(mode === "confirm" ? await confirmSubscription(token) : await unsubscribeSubscription(token));
    });
  const m = outcome ? MESSAGES[outcome] : null;

  return (
    <main
      id="main"
      className="relative grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(90%_80%_at_50%_110%,#1F4537_0%,#0B1A15_65%)] px-6 py-28 text-center text-ivory"
    >
      <div aria-hidden="true" className="stars absolute inset-0 opacity-20" />
      <div className="relative flex max-w-[600px] flex-col items-center gap-6">
        <span aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-full border-[1.5px] border-dashed border-lime/50">
          <Icon name={m ? (m.ok ? "check_circle" : "error") : "mail"} className={`text-[36px] ${m && !m.ok ? "text-amber" : "text-lime"}`} />
        </span>
        <span className="font-mono text-xs font-medium tracking-[.3em] text-amber">
          NEWSLETTER · {m ? m.tag : mode === "confirm" ? "CONFIRM" : "UNSUBSCRIBE"}
        </span>
        <h1 role={m ? "status" : undefined} className="m-0 font-serif text-[clamp(40px,6vw,72px)] font-normal leading-[.95] tracking-[-.02em]">
          {m ? (
            <>
              {m.title} <em className="italic text-lime">{m.em}</em>
            </>
          ) : mode === "confirm" ? (
            <>
              Confirm your <em className="italic text-lime">subscription.</em>
            </>
          ) : (
            <>
              Leave our <em className="italic text-lime">newsletter?</em>
            </>
          )}
        </h1>
        <p className="m-0 max-w-[46ch] text-ivory/80">
          {m
            ? m.text
            : mode === "confirm"
              ? "Press the button to start receiving travel ideas and offers from Greenway World Tours."
              : "You'll stop receiving our newsletter emails. Enquiries you've sent us aren't affected."}
        </p>
        {m ? (
          <Link href="/" className="inline-flex h-[58px] items-center rounded-full border border-ivory/35 px-7 font-semibold">
            Back to the website
          </Link>
        ) : (
          <button
            type="button"
            onClick={run}
            disabled={pending}
            className={`inline-flex h-[58px] items-center rounded-full px-7 font-extrabold disabled:opacity-60 ${mode === "confirm" ? "bg-lime text-forest" : "border border-ivory/35 text-ivory"}`}
          >
            {pending ? (mode === "confirm" ? "Confirming…" : "Unsubscribing…") : mode === "confirm" ? "Yes, subscribe me" : "Unsubscribe"}
          </button>
        )}
      </div>
    </main>
  );
}
