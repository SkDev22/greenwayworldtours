"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { REPLY_VIA, TOPICS, contactSchema, type ContactMessage } from "@/lib/contact/schema";
import { DIAL_CODES, DIAL_LABEL, fieldErrors } from "@/lib/enquiry/schema";
import { EASE, reducedMotion } from "@/lib/motion/core";
import { Turnstile } from "@/components/plan/Turnstile";
import { Icon } from "@/components/ui/Icon";
import { CtaGlyph } from "@/components/ui/Cta";

type Form = Omit<ContactMessage, "topic"> & { topic: ContactMessage["topic"] | "" };

const controlCls = (invalid: boolean) =>
  `w-full border-0 border-b bg-transparent py-3 text-[17px] font-semibold text-forest outline-none placeholder:font-normal placeholder:text-muted/70 ${invalid ? "border-danger" : "border-forest/25"}`;

/**
 * Contact form: topic → details → message. Validates instantly with the same
 * schema the server uses; the server (/api/contact) is the real boundary.
 */
export function ContactForm({ initialTopic, turnstileSiteKey, whatsappHref }: { initialTopic?: ContactMessage["topic"]; turnstileSiteKey?: string; whatsappHref: string }) {
  const [form, setForm] = useState<Form>({ name: "", email: "", cc: "+94", phone: "", topic: initialTopic ?? "", replyVia: "Email", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [token, setToken] = useState<string | undefined>();
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k as string] && !(k === "replyVia" && e.phone)) return e;
      const next = { ...e };
      delete next[k as string];
      if (k === "replyVia") delete next.phone;
      return next;
    });
  };

  useEffect(() => {
    if (!done || !doneRef.current) return;
    doneRef.current.focus();
    if (!reducedMotion()) doneRef.current.animate([{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "0 0" }], { duration: 700, easing: EASE });
  }, [done]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const r = contactSchema.safeParse(form);
    if (!r.success) {
      setErrors(fieldErrors(r.error.issues));
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[data-invalid=true], [aria-invalid=true]")?.focus());
      return;
    }
    setErrors({});
    setSending(true);
    setToast(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiry: r.data,
          startedAt: startedAt.current,
          turnstileToken: token,
          company: (formRef.current?.elements.namedItem("company") as HTMLInputElement | null)?.value,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; ref?: string; error?: string; fields?: Record<string, string> };
      if (!res.ok || !body.ok || !body.ref) {
        if (body.fields) setErrors(body.fields);
        throw new Error(body.error || "Something went wrong. Please try again, or message us on WhatsApp.");
      }
      setDone(body.ref);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="flex flex-col items-start gap-5 px-[clamp(22px,3vw,40px)] py-[clamp(36px,5vw,64px)] outline-none">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-lime text-forest">
          <Icon name="flight_takeoff" className="text-[32px]" />
        </span>
        <span className="font-mono text-[11px] font-medium tracking-[.2em] text-teal">MESSAGE SENT · REF {done}</span>
        <h2 className="m-0 font-serif text-[clamp(34px,3.4vw,48px)] font-normal leading-[1.05]">
          Thank you, {form.name.split(/\s+/)[0]}. <em className="italic text-teal">We&apos;ll be in touch.</em>
        </h2>
        <p className="m-0 max-w-[48ch] leading-[1.6] text-muted">
          A member of our team will reply by {form.replyVia === "Email" ? "email" : form.replyVia === "WhatsApp" ? "WhatsApp" : "phone"} within 24 hours. Keep your reference handy in case you need to follow up.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/tours" className="inline-flex h-[52px] items-center rounded-full border border-forest/25 px-6 font-bold">
            Browse tours
          </Link>
          <Link href="/plan-your-trip" className="cta inline-flex h-[52px] items-center gap-3 rounded-full bg-lime px-6 font-bold text-forest">
            Plan a trip
            <CtaGlyph />
          </Link>
        </div>
      </div>
    );
  }

  const needPhone = form.replyVia !== "Email";

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} aria-labelledby="contact-form-title" className="flex flex-col gap-8 px-[clamp(22px,3vw,40px)] py-[clamp(28px,3.5vw,44px)]">
      <h2 id="contact-form-title" className="m-0 font-serif text-[clamp(30px,2.8vw,40px)] font-normal leading-[1.05]">
        Send us a <em className="italic text-teal">message.</em>
      </h2>
      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
        <legend className="mb-3 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">01 · WHAT&apos;S IT ABOUT?</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => {
            const on = form.topic === t;
            return (
              <label
                key={t}
                className={`relative inline-flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal ${
                  on ? "border-forest bg-forest text-ivory" : "border-forest/20 text-forest hover:border-forest/50"
                }`}
              >
                <input type="radio" name="topic" value={t} checked={on} onChange={() => set("topic", t)} data-invalid={!!errors.topic && t === TOPICS[0]} className="sr-only" />
                {t}
              </label>
            );
          })}
        </div>
        <FieldError msg={errors.topic} />
      </fieldset>

      <fieldset className="m-0 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-6 gap-y-7 border-0 p-0">
        <legend className="mb-4 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">02 · YOUR DETAILS</legend>
        <Field label="FULL NAME" error={errors.name}>
          <input type="text" name="name" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} placeholder="e.g. Amaya Perera" className={controlCls(!!errors.name)} />
        </Field>
        <Field label="EMAIL" error={errors.email}>
          <input type="email" name="email" autoComplete="email" maxLength={254} value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} placeholder="you@example.com" className={controlCls(!!errors.email)} />
        </Field>
        <Field label={needPhone ? "PHONE / WHATSAPP" : "PHONE / WHATSAPP · OPTIONAL"} error={errors.phone} as="div">
          <div className="flex gap-2.5">
            <select aria-label="Country code" value={form.cc} onChange={(e) => set("cc", e.target.value as Form["cc"])} className={`${controlCls(false).replace("w-full ", "")} w-[104px] shrink-0 font-mono text-[15px]`}>
              {DIAL_CODES.map((c) => (
                <option key={c} value={c}>
                  {DIAL_LABEL[c]}
                </option>
              ))}
            </select>
            <input
              type="tel"
              aria-label="Phone or WhatsApp number"
              autoComplete="tel-national"
              maxLength={25}
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              aria-invalid={!!errors.phone}
              placeholder="77 123 4567"
              className={`${controlCls(!!errors.phone)} min-w-0 flex-1`}
            />
          </div>
        </Field>
        <div className="flex flex-col gap-2">
          <span id="reply-via" className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">
            BEST WAY TO REPLY
          </span>
          <div role="radiogroup" aria-labelledby="reply-via" className="flex gap-1 self-start rounded-full bg-sage p-1">
            {REPLY_VIA.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={form.replyVia === v}
                onClick={() => set("replyVia", v)}
                className={`h-10 whitespace-nowrap rounded-full border-0 px-3.5 text-[13px] font-bold transition-colors ${form.replyVia === v ? "bg-forest text-ivory" : "bg-transparent text-forest"}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-4 font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">03 · YOUR MESSAGE</legend>
        <Field label="MESSAGE" error={errors.message}>
          <textarea
            name="message"
            rows={5}
            maxLength={2000}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            aria-invalid={!!errors.message}
            placeholder="How can we help? Dates, group size or anything else useful."
            className={`${controlCls(!!errors.message)} resize-y text-base font-normal leading-normal`}
          />
        </Field>
        <span aria-hidden="true" className="mt-1.5 block text-right font-mono text-[10.5px] text-muted">
          {form.message.length} / 2000
        </span>
      </fieldset>

      <Turnstile siteKey={turnstileSiteKey} onToken={setToken} />

      {toast && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/8 p-4 text-sm font-semibold text-danger">
          <Icon name="error" className="text-xl" />
          <span>
            {toast}{" "}
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
              Open WhatsApp
            </a>
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-forest/12 pt-6">
        <span className="max-w-[40ch] text-[13px] leading-normal text-muted">
          We only use your details to reply to you.{" "}
          <Link href="/privacy" className="underline">
            Privacy policy
          </Link>
          .
        </span>
        <button
          type="submit"
          data-magnetic
          disabled={sending || (!!turnstileSiteKey && !token)}
          aria-busy={sending}
          className="cta inline-flex h-[58px] items-center gap-3.5 rounded-full border-0 bg-lime px-7 text-base font-extrabold text-forest disabled:opacity-75"
        >
          {sending && <span aria-hidden="true" className="h-[18px] w-[18px] animate-spin rounded-full border-[2.5px] border-forest/25 border-t-forest" />}
          {sending ? "Sending…" : "Send message"}
          <CtaGlyph />
        </button>
      </div>
    </form>
  );
}

function Field({ label, children, error, as = "label" }: { label: string; children: ReactNode; error?: string; as?: "label" | "div" }) {
  const Tag = as;
  return (
    <Tag className="relative flex flex-col gap-2">
      <span className="font-mono text-[10px] font-medium leading-none tracking-[.2em] text-muted">{label}</span>
      <span className="group/field relative block">
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-teal transition-transform duration-[600ms] ease-out-expo group-focus-within/field:scale-x-100" />
      </span>
      <FieldError msg={error} />
    </Tag>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <span role="alert" className="text-[13px] font-semibold text-danger">
      {msg}
    </span>
  );
}
