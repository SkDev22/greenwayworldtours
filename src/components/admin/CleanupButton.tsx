"use client";

import { useState, useTransition } from "react";
import { runCleanupNow } from "@/app/admin/(console)/system/actions";
import { Button, Notice } from "./ui";

export function CleanupButton() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="dark"
        icon="sync"
        className="self-start"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await runCleanupNow();
            setMsg(
              r.ok
                ? {
                    tone: "success",
                    text: `Done. Removed ${r.report.enquiries} closed enquiries, ${r.report.subscribers} unconfirmed sign-ups, ${r.report.photos} unused photos, ${r.report.activity} old activity entries and ${r.report.sessions + r.report.rateLimits} expired sign-in records.`,
                  }
                : { tone: "error", text: r.error },
            );
          })
        }
      >
        {pending ? "Cleaning up…" : "Run clean-up now"}
      </Button>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
    </div>
  );
}
