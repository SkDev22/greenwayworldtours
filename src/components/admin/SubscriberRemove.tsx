"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeSubscriber } from "@/app/admin/(console)/newsletter/actions";
import { Button } from "./ui";

export function SubscriberRemove({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Delete ${email} from the newsletter list for good?`)) return;
        start(async () => {
          const r = await removeSubscriber(id);
          if (!r.ok) window.alert(r.error);
          router.refresh();
        });
      }}
    >
      {pending ? "Removing…" : "Delete"}
    </Button>
  );
}
