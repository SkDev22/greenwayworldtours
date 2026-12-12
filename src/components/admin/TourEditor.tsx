"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTour } from "@/app/admin/(console)/tours/actions";
import type { Tour } from "@/content/types";
import { Icon } from "@/components/ui/Icon";
import { Button, Card, Notice, cx } from "./ui";
import { FieldsEditor, type Errors } from "./form/FormBuilder";
import { TOUR_SECTIONS } from "./form/configs";

type Value = Record<string, unknown>;

/** Photos are edited as { image } so each one gets the photo field; unwrapped again on save. */
const toForm = (t: Tour): Value => ({ ...t, gallery: t.gallery.map((image) => ({ image })), seo: t.seo ?? { title: "", description: "" } });
function fromForm(v: Value): Value {
  const gallery = Array.isArray(v.gallery) ? (v.gallery as { image: unknown }[]).map((g) => g.image) : [];
  const seo = (v.seo ?? {}) as { title?: string; description?: string };
  const clean = { title: seo.title?.trim() || undefined, description: seo.description?.trim() || undefined };
  const titleEmphasis = typeof v.titleEmphasis === "string" && v.titleEmphasis.trim() ? v.titleEmphasis : undefined;
  return { ...v, gallery, titleEmphasis, seo: clean.title || clean.description ? clean : undefined };
}
/** Server paths for photos ("gallery.0.alt") point inside the wrapper in the form. */
const mapErrors = (e: Record<string, string>): Errors => Object.fromEntries(Object.entries(e).map(([k, m]) => [k.replace(/^gallery\.(\d+)\./, "gallery.$1.image."), m]));

export function TourEditor({ id, tour }: { id: string; tour: Tour }) {
  const router = useRouter();
  const [saved, setSaved] = useState(() => JSON.stringify(toForm(tour)));
  const [value, setValue] = useState<Value>(() => toForm(tour));
  const [errors, setErrors] = useState<Errors>({});
  const [tab, setTab] = useState(TOUR_SECTIONS[0].id);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(value) !== saved, [value, saved]);

  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const errorsIn = (sectionId: string) => {
    const names = TOUR_SECTIONS.find((s) => s.id === sectionId)!.fields.map((f) => f.name);
    return Object.keys(errors).filter((k) => names.includes(k.split(".")[0])).length;
  };

  const save = () =>
    start(async () => {
      setStatus(null);
      const r = await saveTour(id, fromForm(value));
      if (r.ok) {
        setErrors({});
        setSaved(JSON.stringify(value));
        setStatus({ tone: "success", text: r.message ?? "Saved." });
        router.refresh();
      } else {
        const fe = mapErrors(r.fieldErrors ?? {});
        setErrors(fe);
        setStatus({ tone: "error", text: r.error });
        // Jump to the first tab with a problem
        const first = TOUR_SECTIONS.find((s) => s.fields.some((f) => Object.keys(fe).some((k) => k.split(".")[0] === f.name)));
        if (first) setTab(first.id);
      }
    });

  const section = TOUR_SECTIONS.find((s) => s.id === tab)!;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex flex-col gap-4"
    >
      <div role="tablist" aria-label="Tour sections" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 min-[700px]:mx-0 min-[700px]:flex-wrap min-[700px]:px-0">
        {TOUR_SECTIONS.map((s) => {
          const n = errorsIn(s.id);
          const on = s.id === tab;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(s.id)}
              className={cx("flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors", on ? "bg-forest text-ivory" : "bg-paper text-forest hover:bg-forest/[.06]")}
            >
              {s.label}
              {n > 0 && (
                <span className="flex items-center gap-1 text-[12px] text-danger">
                  <Icon name="error" className="text-[16px]" />
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <Card>
        <div role="tabpanel" aria-label={section.label}>
          <FieldsEditor key={section.id} fields={section.fields} value={value} onChange={setValue} errors={errors} />
        </div>
      </Card>

      {status && <Notice tone={status.tone}>{status.text}</Notice>}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-forest/10 bg-ivory/95 p-2.5 shadow-[0_10px_30px_-18px_rgba(11,26,21,.5)] backdrop-blur">
        <Button type="submit" icon="check" disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save tour"}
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
      </div>
    </form>
  );
}
