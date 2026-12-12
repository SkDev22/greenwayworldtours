"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button, control, cx, mono } from "../ui";
import { ImageField } from "./ImageField";

/*
 * A small form builder for the console. Each editable section describes its fields once
 * (src/components/admin/form/configs.ts) and gets a consistent form: text, numbers, choices,
 * photo uploads and reorderable lists, with server errors shown next to the right field.
 *
 * Values are plain JSON. Errors come from the server's Zod check as { "path.to.field": "message" }.
 */

type Base = { name: string; label: string; hint?: string; wide?: boolean };

export type FieldDef =
  | (Base & { kind: "text"; max?: number; placeholder?: string; mono?: boolean })
  | (Base & { kind: "textarea"; max?: number; rows?: number })
  | (Base & { kind: "number"; min?: number; max?: number; step?: number; nullable?: boolean; placeholder?: string })
  | (Base & { kind: "select"; options: readonly (string | { value: string; label: string })[] })
  | (Base & { kind: "multiselect"; options: readonly string[] })
  | (Base & { kind: "checkbox" })
  | (Base & { kind: "color" })
  | (Base & { kind: "range"; labels: [string, string] })
  | (Base & { kind: "strings"; max?: number; itemLabel?: string; placeholder?: string })
  | (Base & { kind: "image" })
  | (Base & { kind: "object"; fields: FieldDef[]; columns?: 1 | 2 })
  | (Base & { kind: "list"; fields: FieldDef[]; itemTitle: (item: Record<string, unknown>, i: number) => string; newItem: () => Record<string, unknown>; max?: number; columns?: 1 | 2 });

export type Errors = Record<string, string>;
type Value = Record<string, unknown>;

const join = (path: string, name: string | number) => (path ? `${path}.${name}` : String(name));

/** Errors for anything under `path` (to flag collapsed list items). */
const hasErrorUnder = (errors: Errors, path: string) => Object.keys(errors).some((k) => k === path || k.startsWith(path + "."));

export function FieldsEditor({ fields, value, onChange, errors, path = "", columns = 2 }: { fields: FieldDef[]; value: Value; onChange: (v: Value) => void; errors: Errors; path?: string; columns?: 1 | 2 }) {
  return (
    <div className={cx("grid grid-cols-1 gap-4", columns === 2 && "min-[760px]:grid-cols-2")}>
      {fields.map((f) => {
        const full = f.wide || ["textarea", "strings", "image", "object", "list", "multiselect"].includes(f.kind);
        return (
          <div key={f.name} className={cx("min-w-0", full && columns === 2 && "min-[760px]:col-span-2")}>
            <FieldEditor field={f} value={value?.[f.name]} onChange={(v) => onChange({ ...value, [f.name]: v })} errors={errors} path={join(path, f.name)} />
          </div>
        );
      })}
    </div>
  );
}

function Label({ htmlFor, children, hint, error }: { htmlFor?: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-[13px] font-bold text-forest">
          {children}
        </label>
      ) : (
        <span className="text-[13px] font-bold text-forest">{children}</span>
      )}
      {error ? <span className="order-last text-[13px] font-semibold text-danger">{error}</span> : hint ? <span className="order-last text-[12.5px] leading-snug text-muted">{hint}</span> : null}
    </>
  );
}

function FieldEditor({ field: f, value, onChange, errors, path }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void; errors: Errors; path: string }) {
  const id = useId();
  const error = errors[path];
  const invalid = error ? true : undefined;

  switch (f.kind) {
    case "text":
      return (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id} hint={f.hint} error={error}>
            {f.label}
          </Label>
          <input id={id} value={String(value ?? "")} maxLength={f.max} placeholder={f.placeholder} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} className={cx(control, f.mono && "font-mono")} />
        </div>
      );
    case "textarea":
      return (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id} hint={f.hint} error={error}>
            {f.label}
          </Label>
          <textarea id={id} value={String(value ?? "")} maxLength={f.max} rows={f.rows ?? 3} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} className={cx(control, "leading-relaxed")} />
        </div>
      );
    case "number":
      return (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id} hint={f.hint} error={error}>
            {f.label}
          </Label>
          <input
            id={id}
            type="number"
            inputMode="decimal"
            value={value === null || value === undefined ? "" : String(value)}
            min={f.min}
            max={f.max}
            step={f.step ?? 1}
            placeholder={f.placeholder}
            aria-invalid={invalid}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") return onChange(f.nullable ? null : 0);
              const n = Number(raw);
              onChange(Number.isFinite(n) ? n : value);
            }}
            className={cx(control, "font-mono")}
          />
        </div>
      );
    case "select":
      return (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id} hint={f.hint} error={error}>
            {f.label}
          </Label>
          <select id={id} value={String(value ?? "")} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} className={control}>
            {f.options.map((o) => {
              const opt = typeof o === "string" ? { value: o, label: o } : o;
              return (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              );
            })}
          </select>
        </div>
      );
    case "multiselect": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-1.5 p-0 text-[13px] font-bold text-forest">{f.label}</legend>
          <div className="flex flex-wrap gap-1.5">
            {f.options.map((o) => {
              const on = list.includes(o);
              return (
                <label key={o} className={cx("flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[13px] font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber", on ? "border-forest bg-forest text-ivory" : "border-forest/20 bg-paper")}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => onChange(on ? list.filter((x) => x !== o) : f.options.filter((x) => x === o || list.includes(x)))} />
                  {on && <Icon name="check" className="text-[16px]" />}
                  {o}
                </label>
              );
            })}
          </div>
          {error ? <span className="text-[13px] font-semibold text-danger">{error}</span> : f.hint && <span className="text-[12.5px] text-muted">{f.hint}</span>}
        </fieldset>
      );
    }
    case "checkbox":
      return (
        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 pt-1 text-sm">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#17352d]" />
          <span className="flex flex-col gap-0.5">
            <strong className="text-[13px]">{f.label}</strong>
            {f.hint && <span className="text-[12.5px] text-muted">{f.hint}</span>}
          </span>
        </label>
      );
    case "color":
      return (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={id} hint={f.hint} error={error}>
            {f.label}
          </Label>
          <div className="flex gap-2">
            <input type="color" aria-label={`${f.label} picker`} value={/^#[0-9a-f]{6}$/i.test(String(value)) ? String(value) : "#4c7a55"} onChange={(e) => onChange(e.target.value)} className="h-[46px] w-14 shrink-0 cursor-pointer rounded-xl border border-forest/20 bg-paper p-1" />
            <input id={id} value={String(value ?? "")} maxLength={7} aria-invalid={invalid} onChange={(e) => onChange(e.target.value)} className={cx(control, "font-mono")} />
          </div>
        </div>
      );
    case "range": {
      const [a, b] = Array.isArray(value) ? (value as number[]) : [1, 1];
      return (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 p-0 text-[13px] font-bold text-forest">{f.label}</legend>
          <div className="flex items-center gap-2">
            <input type="number" aria-label={f.labels[0]} value={a} min={1} onChange={(e) => onChange([Number(e.target.value) || 1, Math.max(b, Number(e.target.value) || 1)])} className={cx(control, "font-mono")} />
            <span className="text-muted">to</span>
            <input type="number" aria-label={f.labels[1]} value={b} min={a} onChange={(e) => onChange([a, Number(e.target.value) || a])} className={cx(control, "font-mono")} />
          </div>
          {error ? <span className="text-[13px] font-semibold text-danger">{error}</span> : f.hint && <span className="text-[12.5px] text-muted">{f.hint}</span>}
        </fieldset>
      );
    }
    case "strings":
      return <StringsEditor field={f} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} errors={errors} path={path} />;
    case "image":
      return <ImageField label={f.label} hint={f.hint} value={(value ?? {}) as Value} onChange={onChange} errors={errors} path={path} />;
    case "object":
      return (
        <fieldset className="m-0 flex flex-col gap-3 rounded-2xl border border-forest/10 p-4">
          <legend className="px-1.5 text-[13px] font-bold text-forest">{f.label}</legend>
          {f.hint && <span className="-mt-1 text-[12.5px] text-muted">{f.hint}</span>}
          <FieldsEditor fields={f.fields} value={(value ?? {}) as Value} onChange={onChange} errors={errors} path={path} columns={f.columns ?? 2} />
        </fieldset>
      );
    case "list":
      return <ListEditor field={f} value={Array.isArray(value) ? (value as Value[]) : []} onChange={onChange} errors={errors} path={path} />;
  }
}

function move<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function SmallIconButton({ icon, label, onClick, disabled, danger, iconClass }: { icon: string; label: string; onClick: () => void; disabled?: boolean; danger?: boolean; iconClass?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cx("grid size-8 shrink-0 place-items-center rounded-full border border-forest/15 bg-paper disabled:opacity-30", danger ? "text-danger hover:border-danger/40" : "text-forest hover:border-forest/40")}
    >
      <Icon name={icon} className={cx("text-[17px]", iconClass)} />
    </button>
  );
}

function StringsEditor({ field: f, value, onChange, errors, path }: { field: Extract<FieldDef, { kind: "strings" }>; value: string[]; onChange: (v: unknown) => void; errors: Errors; path: string }) {
  const baseId = useId();
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 p-0 text-[13px] font-bold text-forest">{f.label}</legend>
      {f.hint && <span className="-mt-1 text-[12.5px] text-muted">{f.hint}</span>}
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {value.map((s, i) => {
          const err = errors[join(path, i)];
          return (
            <li key={i} className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <span className={cx(mono, "w-6 shrink-0 text-right text-[9px] text-muted")}>{String(i + 1).padStart(2, "0")}</span>
                <input
                  id={`${baseId}-${i}`}
                  aria-label={`${f.itemLabel ?? f.label} ${i + 1}`}
                  value={s}
                  maxLength={f.max}
                  placeholder={f.placeholder}
                  aria-invalid={err ? true : undefined}
                  onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))}
                  className={control}
                />
                <SmallIconButton icon="arrow_forward" iconClass="-rotate-90" label="Move up" onClick={() => onChange(move(value, i, i - 1))} disabled={i === 0} />
                <SmallIconButton icon="close" label="Remove" danger onClick={() => onChange(value.filter((_, j) => j !== i))} />
              </div>
              {err && <span className="pl-8 text-[13px] font-semibold text-danger">{err}</span>}
            </li>
          );
        })}
      </ol>
      <Button variant="outline" size="sm" icon="add" className="self-start" onClick={() => onChange([...value, ""])}>
        Add {f.itemLabel?.toLowerCase() ?? "line"}
      </Button>
      {errors[path] && <span className="text-[13px] font-semibold text-danger">{errors[path]}</span>}
    </fieldset>
  );
}

function ListEditor({ field: f, value, onChange, errors, path }: { field: Extract<FieldDef, { kind: "list" }>; value: Value[]; onChange: (v: unknown) => void; errors: Errors; path: string }) {
  // Long lists start collapsed; new items open
  const [open, setOpen] = useState<Set<number>>(() => new Set(value.length <= 2 ? value.map((_, i) => i) : []));
  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const remap = (fn: (i: number) => number | null) =>
    setOpen((s) => {
      const n = new Set<number>();
      for (const i of s) {
        const j = fn(i);
        if (j !== null) n.add(j);
      }
      return n;
    });
  const full = f.max !== undefined && value.length >= f.max;

  return (
    <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
      <legend className="mb-1.5 flex w-full items-center justify-between gap-2 p-0">
        <span className="text-[13px] font-bold text-forest">
          {f.label} <span className="font-mono text-[11px] font-medium text-muted">({value.length})</span>
        </span>
        {value.length > 2 && (
          <button type="button" onClick={() => setOpen(open.size === value.length ? new Set() : new Set(value.map((_, i) => i)))} className="text-[12.5px] font-semibold text-muted underline underline-offset-4">
            {open.size === value.length ? "Collapse all" : "Expand all"}
          </button>
        )}
      </legend>
      {f.hint && <span className="-mt-1 text-[12.5px] text-muted">{f.hint}</span>}
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {value.map((item, i) => {
          const itemPath = join(path, i);
          const bad = hasErrorUnder(errors, itemPath);
          const isOpen = open.has(i) || bad;
          return (
            <li key={i} className={cx("rounded-2xl border bg-paper", bad ? "border-danger/40" : "border-forest/12")}>
              <div className="flex items-center gap-2 p-2 pl-3">
                <button type="button" onClick={() => toggle(i)} aria-expanded={isOpen} className="flex min-h-9 min-w-0 flex-1 items-center gap-2.5 text-left">
                  <span className={cx(mono, "shrink-0 text-[9px] text-muted")}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate text-sm font-bold">{f.itemTitle(item, i) || "Untitled"}</span>
                  {bad && <Icon name="error" className="shrink-0 text-[17px] text-danger" />}
                </button>
                <SmallIconButton icon="arrow_forward" iconClass="-rotate-90" label="Move up" onClick={() => (onChange(move(value, i, i - 1)), remap((j) => (j === i ? i - 1 : j === i - 1 ? i : j)))} disabled={i === 0} />
                <SmallIconButton icon="arrow_forward" iconClass="rotate-90" label="Move down" onClick={() => (onChange(move(value, i, i + 1)), remap((j) => (j === i ? i + 1 : j === i + 1 ? i : j)))} disabled={i === value.length - 1} />
                <SmallIconButton
                  icon="close"
                  label="Remove"
                  danger
                  onClick={() => {
                    if (!window.confirm(`Remove "${f.itemTitle(item, i) || "this item"}"?`)) return;
                    onChange(value.filter((_, j) => j !== i));
                    remap((j) => (j === i ? null : j > i ? j - 1 : j));
                  }}
                />
              </div>
              {isOpen && (
                <div className="border-t border-forest/10 p-3.5">
                  <FieldsEditor fields={f.fields} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} errors={errors} path={itemPath} columns={f.columns ?? 2} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <Button
        variant="outline"
        size="sm"
        icon="add"
        className="self-start"
        disabled={full}
        onClick={() => {
          onChange([...value, f.newItem()]);
          setOpen((s) => new Set(s).add(value.length));
        }}
      >
        {full ? `Maximum ${f.max}` : `Add ${f.label.replace(/s$/, "").toLowerCase()}`}
      </Button>
      {errors[path] && <span className="text-[13px] font-semibold text-danger">{errors[path]}</span>}
    </fieldset>
  );
}
