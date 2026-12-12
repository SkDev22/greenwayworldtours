"use client";

import { useId, useRef, useState, useTransition, type CSSProperties } from "react";
import Image from "next/image";
import { uploadImage } from "@/app/admin/(console)/media/actions";
import { resolveImage } from "@/components/ui/Photo";
import { Button, Spinner, control, cx, mono } from "../ui";
import type { Errors } from "./FormBuilder";

/** Photos up to this size are sent as they are (the server accepts 4 MB). */
const SEND_AS_IS_BYTES = 3 * 1024 * 1024;
/** The server stores at most 2000px, so this keeps enough detail. */
const MAX_EDGE = 2600;

/**
 * Phone photos are often 5–12 MB. Big images are redrawn in the browser at up to 2600px as a
 * JPEG before uploading. If the browser can't decode the file, the original is sent and the
 * server's checks decide.
 */
async function shrinkForUpload(file: File): Promise<File> {
  if (file.size <= SEND_AS_IS_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

type ImageValue = { slot?: string; url?: string; alt?: string; label?: string; c1?: string; c2?: string };

/**
 * One photo: shows what the website shows now (upload → file in public/images → placeholder),
 * lets staff upload a new one, and edits its description and caption. The placeholder colours
 * and the local file slot are under "More".
 */
export function ImageField({ label, hint, value, onChange, errors, path }: { label: string; hint?: string; value: ImageValue; onChange: (v: unknown) => void; errors: Errors; path: string }) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [more, setMore] = useState(false);
  const set = (patch: Partial<ImageValue>) => onChange({ ...value, ...patch });
  const src = resolveImage({ slot: value.slot ?? "", url: value.url });
  const source = value.url ? "Uploaded photo" : src ? `File: public/images/${value.slot}` : "Placeholder (no photo yet)";
  const err = (k: string) => errors[`${path}.${k}`];

  const upload = (file: File) =>
    start(async () => {
      setError(null);
      const fd = new FormData();
      fd.set("file", await shrinkForUpload(file));
      fd.set("alt", value.alt ?? "");
      const r = await uploadImage(fd);
      if (!r.ok) return setError(r.error);
      set({ url: r.image.url });
      if (fileRef.current) fileRef.current.value = "";
    });

  return (
    <fieldset className="m-0 flex flex-col gap-3 rounded-2xl border border-forest/10 p-3.5">
      <legend className="px-1.5 text-[13px] font-bold text-forest">{label}</legend>
      {hint && <span className="-mt-1 text-[12.5px] text-muted">{hint}</span>}
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative aspect-[4/3] w-[168px] shrink-0 overflow-hidden rounded-xl border border-forest/10">
          {src ? (
            <Image src={src} alt={value.alt ?? ""} fill sizes="168px" className="object-cover" />
          ) : (
            <div className="photo-ph absolute inset-0" style={{ "--c1": value.c1, "--c2": value.c2 } as CSSProperties} />
          )}
          {pending && (
            <div className="absolute inset-0 grid place-items-center bg-night/50 text-ivory">
              <Spinner className="size-6" />
            </div>
          )}
        </div>
        <div className="flex min-w-[200px] flex-1 flex-col gap-2">
          <span className={cx(mono, "text-[9px] text-muted")}>{source}</span>
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`${id}-file`} className={cx("inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-forest px-3.5 text-[13px] font-bold text-ivory has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber", pending && "pointer-events-none opacity-60")}>
              {value.url ? "Replace photo" : "Upload photo"}
              <input
                id={`${id}-file`}
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) upload(file);
                }}
              />
            </label>
            {value.url && (
              <Button variant="ghost" size="sm" onClick={() => set({ url: "" })}>
                Remove upload
              </Button>
            )}
          </div>
          <span className="text-[12px] text-muted">JPG, PNG or WebP. Large photos are resized automatically.</span>
          {error && (
            <span role="alert" className="text-[13px] font-semibold text-danger">
              {error}
            </span>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[760px]:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-alt`} className="text-[13px] font-bold">
            Description <span className="font-normal text-muted">(for screen readers and Google)</span>
          </label>
          <input id={`${id}-alt`} value={value.alt ?? ""} maxLength={160} aria-invalid={err("alt") ? true : undefined} onChange={(e) => set({ alt: e.target.value })} placeholder="e.g. Sigiriya rock at sunrise" className={control} />
          {err("alt") && <span className="text-[13px] font-semibold text-danger">{err("alt")}</span>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-label`} className="text-[13px] font-bold">
            Short caption
          </label>
          <input id={`${id}-label`} value={value.label ?? ""} maxLength={60} aria-invalid={err("label") ? true : undefined} onChange={(e) => set({ label: e.target.value })} className={control} />
          {err("label") && <span className="text-[13px] font-semibold text-danger">{err("label")}</span>}
        </div>
      </div>
      <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="self-start text-[12.5px] font-semibold text-muted underline underline-offset-4">
        {more ? "Less" : "More: placeholder colours and file slot"}
      </button>
      {more && (
        <div className="grid grid-cols-1 gap-3 min-[760px]:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-slot`} className="text-[13px] font-bold">
              File slot
            </label>
            <input id={`${id}-slot`} value={value.slot ?? ""} maxLength={120} onChange={(e) => set({ slot: e.target.value })} className={cx(control, "font-mono text-sm")} />
            <span className="text-[12px] text-muted">Used when nothing is uploaded: public/images/&lt;slot&gt;.jpg</span>
          </div>
          {(["c1", "c2"] as const).map((k, i) => (
            <div key={k} className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-${k}`} className="text-[13px] font-bold">
                Placeholder colour {i + 1}
              </label>
              <div className="flex gap-2">
                <input type="color" aria-label={`Placeholder colour ${i + 1} picker`} value={/^#[0-9a-f]{6}$/i.test(value[k] ?? "") ? value[k] : "#4c7a55"} onChange={(e) => set({ [k]: e.target.value })} className="h-[46px] w-14 shrink-0 cursor-pointer rounded-xl border border-forest/20 bg-paper p-1" />
                <input id={`${id}-${k}`} value={value[k] ?? ""} maxLength={7} onChange={(e) => set({ [k]: e.target.value })} className={cx(control, "font-mono text-sm")} />
              </div>
              {err(k) && <span className="text-[13px] font-semibold text-danger">{err(k)}</span>}
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
