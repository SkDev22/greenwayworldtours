"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetContent, saveContent } from "@/app/admin/(console)/content/actions";
import type { ContentKey } from "@/lib/cms/schemas";
import { Button, Card, Notice } from "./ui";
import { FieldsEditor, type Errors, type FieldDef } from "./form/FormBuilder";
import { CONTENT_FORMS, GROUP_FIELDS, LIST_FIELDS } from "./form/configs";

/*
 * Edits one site_content key. Lists are edited as { items: [...] } so every section uses the same
 * form; that wrapper is removed again before saving.
 */

type Value = Record<string, unknown>;

function fieldsFor(key: ContentKey): FieldDef[] {
  if (key === "group") return GROUP_FIELDS;
  const list = LIST_FIELDS[key];
  return list ? [list] : CONTENT_FORMS[key].fields;
}

export function ContentEditor({ contentKey, initial, customised, updated }: { contentKey: ContentKey; initial: unknown; customised: boolean; updated?: string | null }) {
  const router = useRouter();
  const isList = Boolean(LIST_FIELDS[contentKey]);
  const wrap = (v: unknown): Value => (isList ? { items: Array.isArray(v) ? v : [] } : ((v ?? {}) as Value));
  const unwrap = (v: Value): unknown => (isList ? v.items : v);

  const [saved, setSaved] = useState(() => JSON.stringify(wrap(initial)));
  const [value, setValue] = useState<Value>(() => wrap(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(value) !== saved, [value, saved]);
  const form = CONTENT_FORMS[contentKey];

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const save = () =>
    start(async () => {
      setStatus(null);
      const r = await saveContent(contentKey, unwrap(value));
      if (r.ok) {
        setErrors({});
        setSaved(JSON.stringify(value));
        setStatus({ tone: "success", text: r.message });
        router.refresh();
      } else {
        const fe = r.fieldErrors ?? {};
        // List sections: server paths start at the array ("0.name"); the form's start at "items"
        setErrors(isList ? Object.fromEntries(Object.entries(fe).map(([k, m]) => [k ? `items.${k}` : "items", m])) : fe);
        setStatus({ tone: "error", text: r.error });
      }
    });

  const reset = () => {
    if (!window.confirm(`Reset “${form.title}” to the built-in version? What was saved here will be lost.`)) return;
    start(async () => {
      const r = await resetContent(contentKey);
      setStatus(r.ok ? { tone: "success", text: r.message } : { tone: "error", text: r.error });
      if (r.ok) {
        setErrors({});
        router.refresh();
        // The page re-renders with the built-in value; reload it into the form
        window.location.reload();
      }
    });
  };

  return (
    <Card
      code={form.code}
      title={form.title}
      description={
        <>
          {form.description}
          <span className="mt-1 block text-[12.5px] text-muted">
            {customised ? `Edited in the console${updated ? ` · last saved ${updated}` : ""}.` : "Showing the built-in version (not edited yet)."}
          </span>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="flex flex-col gap-5"
        noValidate
      >
        <FieldsEditor fields={fieldsFor(contentKey)} value={value} onChange={setValue} errors={errors} />
        {status && <Notice tone={status.tone}>{status.text}</Notice>}
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-forest/10 bg-ivory/95 p-2.5 shadow-[0_10px_30px_-18px_rgba(11,26,21,.5)] backdrop-blur">
          <Button type="submit" icon="check" disabled={pending || !dirty}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          {dirty && (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setValue(JSON.parse(saved));
                setErrors({});
                setStatus(null);
              }}
            >
              Discard
            </Button>
          )}
          <span className="text-[12.5px] text-muted">{dirty ? "Unsaved changes" : "No changes"}</span>
          {customised && (
            <Button variant="outline" size="sm" className="ml-auto" disabled={pending} onClick={reset}>
              Reset to built-in
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
