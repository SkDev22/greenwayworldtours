"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addNote, assign, deleteEnquiry, setStatus, type ActionResult } from "@/app/admin/(console)/enquiries/actions";
import { CLOSED_REASONS, STATUSES, STATUS_HELP, type EnquiryStatus } from "@/lib/admin/enquiries";
import { Icon } from "@/components/ui/Icon";
import { Button, Field, Notice, Spinner, control, cx, mono } from "./ui";

type Staff = { id: string; name: string };

/** Status, assignment, notes and delete for one enquiry. */
export function EnquiryControls({
  id,
  refCode,
  status,
  closedReason,
  assignedTo,
  staff,
  canDelete,
}: {
  id: string;
  refCode: string;
  status: EnquiryStatus;
  closedReason: string | null;
  assignedTo: string | null;
  staff: Staff[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState<string>(closedReason ?? "");
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [showDelete, setShowDelete] = useState(false);

  const act = (fn: () => Promise<ActionResult>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) after?.();
    });

  return (
    <div className="flex flex-col gap-5">
      {result && <Notice tone={result.ok ? "success" : "error"}>{result.ok ? (result.message ?? "Saved.") : result.error}</Notice>}

      <div className="flex flex-col gap-2.5">
        <span className={cx(mono, "text-muted")}>STATUS</span>
        <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => {
            const on = s === status;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                title={STATUS_HELP[s]}
                disabled={pending}
                onClick={() => (s === "Closed" ? setClosing(true) : act(() => setStatus({ id, status: s })))}
                className={cx(
                  "h-9 rounded-full border px-3.5 text-[13px] font-bold transition-colors disabled:opacity-60",
                  on ? "border-forest bg-forest text-ivory" : "border-forest/20 bg-paper text-forest hover:border-forest",
                )}
              >
                {s}
              </button>
            );
          })}
        </div>
        <span className="text-[12.5px] text-muted">
          {STATUS_HELP[status]}
          {status === "Closed" && closedReason ? ` · ${closedReason}` : ""}
        </span>
        {closing && (
          <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-sage p-3">
            <Field label="Why is it closed?" htmlFor="close-reason" className="min-w-[200px] flex-1">
              <select id="close-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={control}>
                <option value="">Choose…</option>
                {CLOSED_REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Button disabled={pending || !reason} onClick={() => act(() => setStatus({ id, status: "Closed", reason }), () => setClosing(false))}>
              Close enquiry
            </Button>
            <Button variant="ghost" onClick={() => setClosing(false)}>
              Cancel
            </Button>
          </div>
        )}
      </div>

      <Field label="Assigned to" htmlFor="assign">
        <select
          id="assign"
          value={assignedTo ?? ""}
          disabled={pending}
          onChange={(e) => act(() => assign({ id, userId: e.target.value || null }))}
          className={control}
        >
          <option value="">Nobody yet</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          act(() => addNote({ id, body: note }), () => setNote(""));
        }}
        className="flex flex-col gap-2"
      >
        <Field label="Add a note" htmlFor="note" hint="Only staff see notes, e.g. what you quoted or when to follow up.">
          <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} className={control} />
        </Field>
        <Button type="submit" variant="dark" className="self-start" disabled={pending || !note.trim()}>
          {pending && <Spinner />}
          Add note
        </Button>
      </form>

      {canDelete && (
        <div className="border-t border-forest/10 pt-4">
          {!showDelete ? (
            <button type="button" onClick={() => setShowDelete(true)} className="text-[13px] font-semibold text-danger underline underline-offset-4">
              Delete this enquiry…
            </button>
          ) : (
            <div className="flex flex-col gap-2 rounded-2xl border border-danger/25 p-3">
              <p className="m-0 text-[13px] text-forest">
                This permanently removes the enquiry and its notes. Use it for spam or when someone asks us to delete their data. Type <strong>{refCode}</strong> to confirm.
              </p>
              <div className="flex flex-wrap gap-2">
                <input aria-label={`Type ${refCode} to confirm`} value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value.toUpperCase())} className={cx(control, "max-w-[200px] font-mono")} />
                <Button
                  variant="danger"
                  disabled={pending || confirmDelete !== refCode}
                  onClick={() =>
                    act(
                      () => deleteEnquiry({ id, confirm: confirmDelete }),
                      () => router.replace("/admin/enquiries"),
                    )
                  }
                >
                  Delete permanently
                </Button>
                <Button variant="ghost" onClick={() => setShowDelete(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Copy a value (email, phone, reference) with one click. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-muted hover:bg-forest/[.06] hover:text-forest"
    >
      {done && <Icon name="check" className="text-[15px]" />}
      {done ? "Copied" : label}
    </button>
  );
}
