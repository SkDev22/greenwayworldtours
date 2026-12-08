import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Primary call-to-action. Arrow morphs into a plane on hover/focus, and the
 * button gently follows the cursor (data-magnetic, desktop only).
 */
type Variant = "lime" | "outline-light" | "outline-dark" | "dark";

const variants: Record<Variant, string> = {
  lime: "bg-lime text-forest font-bold",
  "outline-light": "border border-ivory/35 text-ivory font-semibold hover:bg-ivory/[.08]",
  "outline-dark": "border border-forest text-forest font-bold hover:bg-forest/[.05]",
  dark: "bg-forest text-ivory font-bold",
};

const sizes = {
  sm: "h-[46px] gap-2.5 px-5 text-sm",
  md: "h-[52px] gap-3 px-6 text-[15px]",
  lg: "h-[58px] gap-3.5 pl-[30px] pr-[26px] text-base",
  xl: "h-16 gap-3.5 pl-[34px] pr-[30px] text-[17px] font-extrabold",
};

export function CtaGlyph({ icon = "arrow_forward" }: { icon?: string }) {
  return (
    <span className="cta-glyph text-[1.3em]" aria-hidden="true">
      <span className="cta-arrow icon">{icon}</span>
      <span className="cta-plane icon">flight</span>
    </span>
  );
}

export function Cta({
  href,
  children,
  variant = "lime",
  size = "lg",
  route,
  icon = "arrow_forward",
  glyph = true,
  external = false,
  className = "",
  ariaLabel,
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: keyof typeof sizes;
  /** Text shown on the page-transition overlay, e.g. "CMB → ALL TOURS". */
  route?: string;
  icon?: string;
  glyph?: boolean;
  external?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const cls = `cta inline-flex items-center justify-center whitespace-nowrap rounded-full transition-colors ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (
    <>
      {children}
      {glyph && <CtaGlyph icon={icon} />}
    </>
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" data-magnetic className={cls} aria-label={ariaLabel}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} data-route={route} data-magnetic className={cls} aria-label={ariaLabel}>
      {content}
    </Link>
  );
}
