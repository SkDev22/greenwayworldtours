import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/*
 * Building blocks for the staff console, in the website's design language:
 * ivory pages, paper cards, forest text, lime actions and mono "boarding pass" labels.
 */

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const mono = "font-mono text-[10px] font-medium uppercase leading-none tracking-[.2em]";

/** Text inputs, selects and textareas. */
export const control =
  "w-full min-w-0 rounded-xl border border-forest/20 bg-paper px-3.5 py-2.5 text-[15px] text-forest outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:border-forest focus:ring-2 focus:ring-amber/50 disabled:opacity-60 aria-[invalid=true]:border-danger";

const buttonBase =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold outline-none transition-[background-color,opacity,transform] focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50";
const buttonVariants = {
  primary: "bg-lime text-forest hover:bg-[#a8d24f]",
  dark: "bg-forest text-ivory hover:bg-deep",
  outline: "border border-forest/25 bg-paper text-forest hover:border-forest",
  ghost: "text-forest hover:bg-forest/[.06]",
  danger: "border border-danger/30 bg-paper text-danger hover:bg-danger/[.06]",
};
const buttonSizes = { sm: "h-9 px-3.5 text-[13px]", md: "h-11 px-5 text-sm", lg: "h-12 px-6 text-[15px]" };

export type ButtonVariant = keyof typeof buttonVariants;

export function buttonClass(variant: ButtonVariant = "primary", size: keyof typeof buttonSizes = "md") {
  return cx(buttonBase, buttonVariants[variant], buttonSizes[size]);
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: keyof typeof buttonSizes; icon?: string }) {
  return (
    <button type="button" {...props} className={cx(buttonClass(variant, size), className)}>
      {icon && <Icon name={icon} className="text-[1.25em]" />}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx("inline-block size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin", className)} />;
}

export function PageHeader({ code, title, emphasis, description, actions }: { code: string; title: string; emphasis?: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2.5">
        <span className={cx(mono, "text-moss")}>{code}</span>
        <h1 className="m-0 font-serif text-[clamp(32px,4vw,46px)] font-normal leading-[1] tracking-[-.01em] text-forest">
          {title} {emphasis && <em className="italic text-moss">{emphasis}</em>}
        </h1>
        {description && <p className="m-0 max-w-[70ch] text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ title, code, description, actions, children, className }: { title?: ReactNode; code?: string; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-[22px] border border-forest/10 bg-paper p-5 shadow-[0_10px_30px_-24px_rgba(23,53,45,.45)] min-[700px]:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            {code && <span className={cx(mono, "text-muted")}>{code}</span>}
            {title && <h2 className="m-0 text-lg font-extrabold leading-tight text-forest">{title}</h2>}
            {description && <p className="m-0 text-sm leading-relaxed text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

const noticeTones = {
  info: { box: "border-teal/25 bg-mist/60 text-forest", icon: "verified" },
  success: { box: "border-olive/40 bg-sage text-forest", icon: "check_circle" },
  warn: { box: "border-amber/50 bg-amber/15 text-forest", icon: "error" },
  error: { box: "border-danger/30 bg-danger/[.07] text-danger", icon: "error" },
};

export function Notice({ tone = "info", children, className }: { tone?: keyof typeof noticeTones; children: ReactNode; className?: string }) {
  const t = noticeTones[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed", t.box, className)}>
      <Icon name={t.icon} className="mt-px shrink-0 text-[18px]" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const badgeTones = {
  neutral: "bg-forest/[.07] text-forest",
  lime: "bg-lime/40 text-forest",
  teal: "bg-teal/12 text-teal",
  amber: "bg-amber/20 text-rust",
  forest: "bg-forest text-ivory",
  danger: "bg-danger/10 text-danger",
  muted: "bg-forest/[.04] text-muted",
};
export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase leading-none tracking-[.12em]", badgeTones[tone], className)}>{children}</span>;
}

/** Label + control + hint/error, with the ids wired for screen readers. */
export function Field({ label, htmlFor, hint, error, children, className }: { label: ReactNode; htmlFor: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-bold text-forest">
        {label}
      </label>
      {children}
      {error ? (
        <span id={`${htmlFor}-error`} className="text-[13px] font-semibold text-danger">
          {error}
        </span>
      ) : hint ? (
        <span id={`${htmlFor}-hint`} className="text-[12.5px] leading-snug text-muted">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function Empty({ icon = "luggage", title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-forest/20 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-sage">
        <Icon name={icon} className="text-[26px] text-moss" />
      </span>
      <strong className="text-base text-forest">{title}</strong>
      {children && <div className="max-w-[50ch] text-sm leading-relaxed text-muted">{children}</div>}
    </div>
  );
}

/** Small stat tile in the departures-board style. */
export function Stat({ label, value, note, tone = "light" }: { label: string; value: ReactNode; note?: ReactNode; tone?: "light" | "dark" }) {
  return (
    <div className={cx("flex flex-col gap-2 rounded-[18px] p-4", tone === "dark" ? "bg-board text-ivory" : "border border-forest/10 bg-paper text-forest")}>
      <span className={cx(mono, tone === "dark" ? "text-lime" : "text-muted")}>{label}</span>
      <strong className="font-mono text-[30px] font-semibold leading-none tracking-[-.02em]">{value}</strong>
      {note && <span className={cx("text-[12.5px]", tone === "dark" ? "text-ivory/65" : "text-muted")}>{note}</span>}
    </div>
  );
}

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(d));
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", day: "2-digit", month: "short", year: "numeric" }).format(new Date(d));
}

/** "3 min ago", "2 h ago", "4 Dec" */
export function timeAgo(d: Date | string, now = Date.now()): string {
  const ms = now - new Date(d).getTime();
  const min = Math.round(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} d ago`;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short" }).format(new Date(d));
}
