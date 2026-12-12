"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTour, deleteTour, duplicateTour, importBuiltInTours, moveTour, setTourStatus, type TourResult } from "@/app/admin/(console)/tours/actions";
import { Icon } from "@/components/ui/Icon";
import { Button, Notice, Spinner, control, cx } from "./ui";

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const go = (fn: () => Promise<TourResult>) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      if (!r.ok) setMsg({ tone: "error", text: r.error });
      else {
        if (r.message) setMsg({ tone: "success", text: r.message });
        router.refresh();
      }
    });
  return { pending, msg, go };
}

export function NewTourButton() {
  const { pending, msg, go } = useAction();
  return (
    <div className="flex flex-col items-end gap-2">
      <Button icon="add" disabled={pending} onClick={() => go(createTour)}>
        {pending ? "Creating…" : "New tour"}
      </Button>
      {msg?.tone === "error" && <span className="text-[13px] font-semibold text-danger">{msg.text}</span>}
    </div>
  );
}

export function ImportToursButton() {
  const { pending, msg, go } = useAction();
  return (
    <div className="flex flex-col gap-2">
      <Button variant="dark" icon="sync" disabled={pending} onClick={() => go(importBuiltInTours)} className="self-start">
        {pending ? "Copying…" : "Make these tours editable"}
      </Button>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </div>
  );
}

/** Move, publish and copy for one row of the tours list. */
export function TourRowControls({ id, status, first, last }: { id: string; status: "draft" | "published"; first: boolean; last: boolean }) {
  const { pending, msg, go } = useAction();
  const small = "grid size-9 place-items-center rounded-full border border-forest/15 bg-paper text-forest hover:border-forest/40 disabled:opacity-30";
  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-1.5">
        {pending && <Spinner className="mr-1 text-muted" />}
        <button type="button" className={small} aria-label="Move up" title="Move up" disabled={pending || first} onClick={() => go(() => moveTour(id, "up"))}>
          <Icon name="arrow_forward" className="-rotate-90 text-[17px]" />
        </button>
        <button type="button" className={small} aria-label="Move down" title="Move down" disabled={pending || last} onClick={() => go(() => moveTour(id, "down"))}>
          <Icon name="arrow_forward" className="rotate-90 text-[17px]" />
        </button>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => go(() => duplicateTour(id))}>
          Copy
        </Button>
        <Button variant={status === "published" ? "outline" : "dark"} size="sm" disabled={pending} onClick={() => go(() => setTourStatus(id, status === "published" ? "draft" : "published"))}>
          {status === "published" ? "Unpublish" : "Publish"}
        </Button>
      </div>
      {msg?.tone === "error" && <span className="max-w-[320px] text-right text-[12.5px] font-semibold text-danger">{msg.text}</span>}
    </div>
  );
}

/** Publish state, preview and delete inside the editor. */
export function TourEditorActions({ id, slug, status }: { id: string; slug: string; status: "draft" | "published" }) {
  const router = useRouter();
  const { pending, msg, go } = useAction();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <a href={`/admin/tours/preview?id=${id}`} target="_blank" rel="noopener" className={cx("inline-flex h-9 items-center gap-2 rounded-full border border-forest/25 bg-paper px-3.5 text-[13px] font-bold text-forest hover:border-forest")}>
          <Icon name="search" className="text-[17px]" /> Preview
        </a>
        <Button variant={status === "published" ? "outline" : "dark"} size="sm" disabled={pending} onClick={() => go(() => setTourStatus(id, status === "published" ? "draft" : "published"))}>
          {status === "published" ? "Unpublish" : "Publish"}
        </Button>
        <Button variant="danger" size="sm" disabled={pending} onClick={() => setConfirming((v) => !v)}>
          Delete
        </Button>
      </div>
      {confirming && (
        <form
          className="flex flex-col gap-2 rounded-2xl border border-danger/25 bg-danger/[.04] p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            go(async () => {
              const r = await deleteTour(id, typed);
              if (r.ok) router.push("/admin/tours");
              return r;
            });
          }}
        >
          <label htmlFor="confirm-delete" className="text-[13px] font-bold text-danger">
            Type <span className="font-mono">{slug}</span> to delete this tour for good.
          </label>
          <div className="flex gap-2">
            <input id="confirm-delete" value={typed} onChange={(e) => setTyped(e.target.value)} className={cx(control, "font-mono")} autoComplete="off" />
            <Button type="submit" variant="danger" disabled={pending || typed.trim() !== slug}>
              Delete
            </Button>
          </div>
        </form>
      )}
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </div>
  );
}
