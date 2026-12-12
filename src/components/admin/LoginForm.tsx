"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { createLocalFirstAdmin, type SetupState } from "@/app/admin/login/actions";
import { Turnstile } from "@/components/plan/Turnstile";
import { Button, Field, Notice, Spinner, control } from "./ui";

/** Only follow console paths after sign-in (no open redirects). */
function safeNext(next: string | null) {
  return next && next.startsWith("/admin") && !next.startsWith("//") && !next.startsWith("/admin/login") ? next : "/admin";
}

type ErrorLike = { status?: number; message?: string; code?: string } | null | undefined;

function signInMessage(error: ErrorLike) {
  if (error?.status === 429) return "Too many attempts. Please wait a minute and try again.";
  // The browser address isn't the one in BETTER_AUTH_URL (e.g. a deploy preview link)
  if (/ORIGIN/.test(error?.code ?? "") || /origin/i.test(error?.message ?? ""))
    return "Sign-in isn't allowed from this web address. Open the site's main address and try again. (INVALID_ORIGIN: check BETTER_AUTH_URL)";
  if (error?.code === "MISSING_RESPONSE") return "The security check didn't finish. Refresh the page and try again.";
  if (/captcha|VERIFICATION_FAILED/i.test(`${error?.code ?? ""} ${error?.message ?? ""}`)) return "The security check failed. Refresh the page and try again.";
  if (error?.code === "BANNED_USER" || /banned/i.test(error?.message ?? "")) return "This account has been disabled. Please contact an admin.";
  return "Email or password is incorrect.";
}

export function LoginForm({ turnstileSiteKey }: { turnstileSiteKey?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const ended = params.get("ended") === "1";
  const [step, setStep] = useState<"password" | "code">("password");
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const [botToken, setBotToken] = useState<string | undefined>();
  // A bot-check token works once: remounting the widget gets a fresh one
  const [botKey, setBotKey] = useState(0);
  const onToken = useCallback((t: string | undefined) => setBotToken(t), []);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step, useBackup]);

  const done = () => {
    router.replace(next);
    router.refresh();
  };

  async function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (turnstileSiteKey && !botToken) return setError("The security check is still running. Wait a second, then press Sign in again.");
    setPending(true);
    setError(null);
    const { data, error } = await authClient.signIn.email(
      { email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") },
      turnstileSiteKey ? { headers: { "x-captcha-response": botToken ?? "" } } : undefined,
    );
    setPending(false);
    if (error) {
      setBotToken(undefined);
      setBotKey((k) => k + 1);
      return setError(signInMessage(error));
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return setStep("code");
    done();
  }

  async function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const code = String(form.get("code") ?? "").replace(/\s/g, "");
    const trustDevice = form.get("trust") === "on";
    setPending(true);
    setError(null);
    const { error } = useBackup ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice }) : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setPending(false);
    if (error) {
      if (error.status === 429) return setError("Too many attempts. Please wait a minute and try again.");
      if (/expired|session|cookie/i.test(error.message ?? "")) {
        setStep("password");
        return setError("That took too long. Please sign in again.");
      }
      return setError(useBackup ? "That backup code isn't valid." : "That code isn't valid. Check your authenticator app and try again.");
    }
    done();
  }

  if (step === "code") {
    return (
      <form onSubmit={onCode} className="flex flex-col gap-4" noValidate>
        <div>
          <h1 className="m-0 font-serif text-[34px] font-normal leading-none">
            Two-factor <em className="italic text-moss">check.</em>
          </h1>
          <p className="mb-0 mt-2 text-sm text-muted">{useBackup ? "Enter one of your backup codes. Each code works once." : "Enter the 6-digit code from your authenticator app."}</p>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Field label={useBackup ? "Backup code" : "Code"} htmlFor="code">
          <input
            ref={codeRef}
            key={useBackup ? "backup" : "totp"}
            id="code"
            name="code"
            inputMode={useBackup ? "text" : "numeric"}
            autoComplete="one-time-code"
            maxLength={useBackup ? 32 : 7}
            placeholder={useBackup ? "xxxxx-xxxxx" : "123 456"}
            required
            className={`${control} text-center font-mono text-xl tracking-[.3em]`}
          />
        </Field>
        <label className="flex items-center gap-2.5 text-sm text-muted">
          <input type="checkbox" name="trust" className="size-5 accent-[#17352d]" />
          Trust this device for 30 days
        </label>
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner />}
          {pending ? "Checking…" : "Verify"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setUseBackup((b) => !b);
            setError(null);
          }}
          className="text-sm font-semibold text-forest underline underline-offset-4"
        >
          {useBackup ? "Use my authenticator app instead" : "Lost your phone? Use a backup code"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={onPassword} className="flex flex-col gap-4" noValidate>
      <div>
        <h1 className="m-0 font-serif text-[38px] font-normal leading-none">
          Staff <em className="italic text-moss">sign in.</em>
        </h1>
        <p className="mb-0 mt-2 text-sm text-muted">Use the email address your admin set up for you.</p>
      </div>
      {ended && !error && <Notice tone="info">You were signed out at the end of the day. Please sign in again.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} className={control} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} className={control} />
      </Field>
      <Turnstile key={botKey} siteKey={turnstileSiteKey} onToken={onToken} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

/** Local development only: create the first super admin for a brand-new local database. */
export function LocalSetupForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<SetupState, FormData>(createLocalFirstAdmin, { status: "idle" });
  useEffect(() => {
    if (state.status === "done") router.refresh();
  }, [state, router]);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <h1 className="m-0 font-serif text-[34px] font-normal leading-none">
          First-time <em className="italic text-moss">setup.</em>
        </h1>
        <p className="mb-0 mt-2 text-sm text-muted">
          This local database has no staff accounts yet. Create the first super admin. (This form only appears on a developer&apos;s computer, never on the live site.)
        </p>
      </div>
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {state.status === "done" && <Notice tone="success">Account created. Sign in below.</Notice>}
      <Field label="Your name" htmlFor="s-name">
        <input id="s-name" name="name" required maxLength={80} className={control} />
      </Field>
      <Field label="Email" htmlFor="s-email">
        <input id="s-email" name="email" type="email" required maxLength={254} autoComplete="username" className={control} />
      </Field>
      <Field label="Password" htmlFor="s-password" hint="At least 12 characters.">
        <input id="s-password" name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={control} />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Spinner />}
        Create super admin
      </Button>
    </form>
  );
}
