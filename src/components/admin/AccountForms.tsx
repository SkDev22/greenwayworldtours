"use client";

import { useActionState } from "react";
import { changePassword, updateName, type PasswordState } from "@/app/admin/(console)/account/actions";
import { Button, Card, Field, Notice, Spinner, control } from "./ui";

export function AccountForms({ name, passwordRequired }: { name: string; passwordRequired: boolean }) {
  const [nameState, nameAction, namePending] = useActionState<PasswordState, FormData>(updateName, { status: "idle" });
  const [pwState, pwAction, pwPending] = useActionState<PasswordState, FormData>(changePassword, { status: "idle" });

  return (
    <div className="flex flex-col gap-5">
      <Card code="PASSENGER" title="Your name" description="Shown on enquiries you're assigned to and in the activity log.">
        <form action={nameAction} className="flex flex-col gap-3">
          {nameState.status === "error" && <Notice tone="error">{nameState.message}</Notice>}
          {nameState.status === "success" && <Notice tone="success">Saved.</Notice>}
          <Field label="Name" htmlFor="acc-name">
            <input id="acc-name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" className={control} />
          </Field>
          <Button type="submit" variant="outline" className="self-start" disabled={namePending}>
            {namePending && <Spinner />}
            Save name
          </Button>
        </form>
      </Card>

      <Card
        code="SECURITY"
        title={passwordRequired ? "Set your own password" : "Change password"}
        description="At least 12 characters. A short sentence is easy to remember and hard to guess. Changing it signs you out on other devices."
      >
        <form action={pwAction} className="flex flex-col gap-3">
          {pwState.status === "error" && <Notice tone="error">{pwState.message}</Notice>}
          {pwState.status === "success" && <Notice tone="success">Password changed.</Notice>}
          <Field label={passwordRequired ? "Temporary password" : "Current password"} htmlFor="pw-current">
            <input id="pw-current" name="current" type="password" required autoComplete="current-password" maxLength={128} className={control} />
          </Field>
          <Field label="New password" htmlFor="pw-next">
            <input id="pw-next" name="next" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={control} />
          </Field>
          <Field label="Repeat the new password" htmlFor="pw-confirm">
            <input id="pw-confirm" name="confirm" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={control} />
          </Field>
          <Button type="submit" className="self-start" disabled={pwPending}>
            {pwPending && <Spinner />}
            {passwordRequired ? "Set password" : "Change password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
