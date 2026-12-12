"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";

/** Footer newsletter signup. Posts to /api/newsletter (validated + rate limited server-side). */
export function NewsletterForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), company: data.get("company") }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Something went wrong. Please try again.");
      }
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError((err as Error).message);
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="flex items-center gap-3 rounded-2xl border border-lime/40 bg-lime/12 px-[18px] py-3.5">
        <Icon name="check_circle" className="text-[22px] text-lime" />
        Almost there: check your inbox and confirm your email.
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2" noValidate={false}>
      <div className="flex items-end gap-2">
        <label className="group relative flex flex-1 flex-col gap-2">
          <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-ivory/70">EMAIL ADDRESS</span>
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            className="peer border-0 border-b border-ivory/30 bg-transparent py-2.5 text-base text-ivory outline-none placeholder:text-ivory/40"
          />
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-lime transition-transform duration-[600ms] ease-out-expo peer-focus:scale-x-100"
          />
        </label>
        {/* Honeypot: hidden from people, bots fill it in. */}
        <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button
          type="submit"
          disabled={status === "sending"}
          aria-label="Subscribe"
          className="grid h-[50px] w-[50px] place-items-center rounded-full bg-lime text-forest disabled:opacity-60"
        >
          <Icon name="flight" className="rotate-45 text-[22px]" />
        </button>
      </div>
      {status === "error" && (
        <span role="alert" className="text-sm font-semibold text-amber">
          {error}
        </span>
      )}
    </form>
  );
}
