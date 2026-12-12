"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeRole, createStaff, removeStaff, resetPassword, resetTwoFactor, setDisabled, signOutStaff, type StaffActionResult } from "@/app/admin/(console)/staff/actions";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { Icon } from "@/components/ui/Icon";
import { Badge, Button, Card, Field, Notice, control, cx, formatDateTime, mono } from "./ui";
import { CopyButton } from "./EnquiryPanel";

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  banned: boolean;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastSignIn: string | null;
};

type Outcome = { tone: "success" | "error"; text: string; password?: string } | null;

function useStaffAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [outcome, setOutcome] = useState<Outcome>(null);
  const go = (fn: () => Promise<StaffActionResult>, after?: () => void) =>
    start(async () => {
      setOutcome(null);
      const r = await fn();
      if (r.ok) {
        setOutcome({ tone: "success", text: r.message, password: r.tempPassword });
        after?.();
        router.refresh();
      } else setOutcome({ tone: "error", text: r.error });
    });
  return { pending, outcome, go, setOutcome };
}

function TempPassword({ value }: { value: string }) {
  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <code className="rounded-lg bg-forest px-3 py-2 font-mono text-[15px] tracking-wider text-lime">{value}</code>
        <CopyButton value={value} label="Copy" />
      </div>
      <span className="text-[12.5px]">Shown once. Give it to them in person or by phone, not in the same email as the sign-in address. They choose their own password when they sign in.</span>
    </div>
  );
}

export function StaffManager({ staff, actorId, assignableRoles }: { staff: StaffRow[]; actorId: string; assignableRoles: Role[] }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <Card
        code={`${staff.length} ACCOUNT${staff.length === 1 ? "" : "S"}`}
        title="Staff accounts"
        actions={
          <Button icon={adding ? "close" : "add"} variant={adding ? "outline" : "primary"} onClick={() => setAdding((v) => !v)}>
            {adding ? "Cancel" : "Add staff"}
          </Button>
        }
      >
        {adding && <AddStaff roles={assignableRoles} onDone={() => undefined} />}
        <ul className="m-0 flex list-none flex-col divide-y divide-forest/10 p-0">
          {staff.map((s) => {
            const self = s.id === actorId;
            const manageable = !self && assignableRoles.includes(s.role);
            const isOpen = open === s.id;
            return (
              <li key={s.id} className="py-4 first:pt-1 last:pb-0">
                <div className="flex flex-col gap-3 min-[800px]:flex-row min-[800px]:items-center min-[800px]:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span aria-hidden="true" className={cx("grid size-10 shrink-0 place-items-center rounded-full font-serif text-lg", s.banned ? "bg-forest/10 text-muted" : "bg-forest text-lime")}>
                      {s.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <strong className={cx("text-[15px] leading-tight", s.banned && "text-muted line-through")}>
                        {s.name} {self && <span className="font-normal text-muted">(you)</span>}
                      </strong>
                      <span className="truncate text-[13px] text-muted">{s.email}</span>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={s.role === "super_admin" ? "amber" : s.role === "admin" ? "teal" : "neutral"}>{ROLE_LABELS[s.role] ?? s.role}</Badge>
                        {s.banned && <Badge tone="neutral">Disabled</Badge>}
                        {s.mustChangePassword && <Badge tone="amber">First sign-in pending</Badge>}
                        {s.twoFactorEnabled ? <Badge tone="lime">2-step on</Badge> : <Badge tone="neutral">2-step off</Badge>}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 min-[800px]:justify-end">
                    <span className="flex flex-col text-[12.5px] text-muted min-[800px]:text-right">
                      <span className={cx(mono, "text-[9px]")}>Last sign-in</span>
                      <span className="mt-1">{s.lastSignIn ? formatDateTime(s.lastSignIn) : "Never"}</span>
                    </span>
                    {manageable && (
                      <Button variant="outline" size="sm" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                        {isOpen ? "Close" : "Manage"}
                      </Button>
                    )}
                  </div>
                </div>
                {isOpen && manageable && <ManageStaff s={s} roles={assignableRoles} onRemoved={() => setOpen(null)} />}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card code="ROLES" title="Who can do what">
        <dl className="m-0 grid grid-cols-1 gap-3 min-[760px]:grid-cols-2">
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <div key={r} className="rounded-2xl border border-forest/10 p-4">
              <dt className="text-sm font-extrabold">{ROLE_LABELS[r]}</dt>
              <dd className="m-0 mt-1 text-[13.5px] leading-relaxed text-muted">{ROLE_DESCRIPTIONS[r]}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

function AddStaff({ roles, onDone }: { roles: Role[]; onDone: () => void }) {
  const { pending, outcome, go } = useStaffAction();
  const [form, setForm] = useState({ name: "", email: "", role: roles.includes("consultant") ? "consultant" : roles[0] });
  return (
    <form
      className="mb-5 flex flex-col gap-4 rounded-2xl border border-forest/12 bg-ivory p-4"
      onSubmit={(e) => {
        e.preventDefault();
        go(() => createStaff({ ...form, role: form.role as Role }), () => {
          setForm((f) => ({ ...f, name: "", email: "" }));
          onDone();
        });
      }}
    >
      <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-3">
        <Field label="Name" htmlFor="new-name">
          <input id="new-name" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={control} autoComplete="off" />
        </Field>
        <Field label="Work email" htmlFor="new-email">
          <input id="new-email" type="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={control} autoComplete="off" />
        </Field>
        <Field label="Role" htmlFor="new-role" hint={ROLE_DESCRIPTIONS[form.role as Role]}>
          <select id="new-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className={control}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Button type="submit" icon="add" disabled={pending} className="self-start">
        {pending ? "Adding…" : "Add and create a temporary password"}
      </Button>
      {outcome && (
        <Notice tone={outcome.tone}>
          {outcome.text}
          {outcome.password && <TempPassword value={outcome.password} />}
        </Notice>
      )}
    </form>
  );
}

function Action({ label, help, children }: { label: string; help: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t border-forest/10 py-3 first:border-0 first:pt-0 min-[700px]:flex-row min-[700px]:items-center min-[700px]:justify-between">
      <div className="flex flex-col gap-0.5">
        <strong className="text-sm">{label}</strong>
        <span className="text-[13px] text-muted">{help}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

function ManageStaff({ s, roles, onRemoved }: { s: StaffRow; roles: Role[]; onRemoved: () => void }) {
  const { pending, outcome, go } = useStaffAction();
  const [role, setRole] = useState<Role>(s.role);
  const [removing, setRemoving] = useState(false);
  const confirm = (text: string, fn: () => Promise<StaffActionResult>, after?: () => void) => {
    if (window.confirm(text)) go(fn, after);
  };

  return (
    <div className="mt-4 rounded-2xl border border-forest/12 bg-ivory p-4">
      <Action label="Role" help={ROLE_DESCRIPTIONS[role]}>
        <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={cx(control, "w-auto py-2")}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <Button size="sm" variant="dark" disabled={pending || role === s.role} onClick={() => go(() => changeRole({ userId: s.id, role }))}>
          Save
        </Button>
      </Action>
      <Action label="Reset password" help="Creates a new temporary password and signs them out everywhere.">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => confirm(`Reset ${s.name}'s password?`, () => resetPassword({ userId: s.id }))}>
          Reset
        </Button>
      </Action>
      {s.twoFactorEnabled && (
        <Action label="Reset two-step sign-in" help="For a lost phone. They set it up again at their next sign-in.">
          <Button size="sm" variant="outline" disabled={pending} onClick={() => confirm(`Reset two-step sign-in for ${s.name}?`, () => resetTwoFactor({ userId: s.id }))}>
            Reset
          </Button>
        </Action>
      )}
      <Action label="Sign out everywhere" help="Ends their sign-in on every device.">
        <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => signOutStaff({ userId: s.id }))}>
          Sign out
        </Button>
      </Action>
      <Action label={s.banned ? "Enable account" : "Disable account"} help={s.banned ? "They can sign in again." : "Blocks sign-in straight away. Their enquiry history is kept."}>
        <Button size="sm" variant={s.banned ? "dark" : "danger"} disabled={pending} onClick={() => (s.banned ? go(() => setDisabled({ userId: s.id, disabled: false })) : confirm(`Disable ${s.name}'s account?`, () => setDisabled({ userId: s.id, disabled: true })))}>
          {s.banned ? "Enable" : "Disable"}
        </Button>
      </Action>
      <Action label="Remove account" help="Deletes the account. Enquiries they handled stay, unassigned. Disabling is usually better.">
        {removing ? (
          <>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => setRemoving(false)}>
              Keep
            </Button>
            <Button size="sm" variant="danger" icon="close" disabled={pending} onClick={() => go(() => removeStaff({ userId: s.id }), onRemoved)}>
              Remove {s.name.split(" ")[0]}
            </Button>
          </>
        ) : (
          <Button size="sm" variant="danger" disabled={pending} onClick={() => setRemoving(true)}>
            Remove
          </Button>
        )}
      </Action>
      {outcome && (
        <Notice tone={outcome.tone} className="mt-3">
          {outcome.text}
          {outcome.password && <TempPassword value={outcome.password} />}
        </Notice>
      )}
      {pending && (
        <span className="mt-2 flex items-center gap-2 text-[13px] text-muted">
          <Icon name="sync" className="animate-spin text-[16px]" /> Working…
        </span>
      )}
    </div>
  );
}
