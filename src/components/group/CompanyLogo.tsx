import Image from "next/image";
import type { CSSProperties } from "react";
import { initials, type GroupCompany } from "@/content/seed/group";
import { resolveImage } from "@/components/ui/Photo";

/**
 * Square company logo tile. Reads public/images/group/logos/<slug>.(png|jpg|webp);
 * until that file exists it shows the company's initials on its tint.
 */
export function CompanyLogo({
  company,
  sizes,
  className = "",
  textClassName = "text-2xl",
}: {
  company: GroupCompany;
  sizes: string;
  className?: string;
  textClassName?: string;
}) {
  const src = resolveImage({ slot: `group/logos/${company.slug}` });
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-[18px] ${className}`}>
      {src ? (
        <Image src={src} alt={`${company.name} logo`} fill sizes={sizes} className="bg-white object-contain p-[8%]" />
      ) : (
        <span
          aria-hidden="true"
          className={`absolute inset-0 grid place-items-center bg-[linear-gradient(135deg,var(--t),color-mix(in_oklab,var(--t)_55%,#0B1A15))] font-sans font-extrabold tracking-[.06em] text-ivory ${textClassName}`}
          style={{ "--t": company.tint } as CSSProperties}
        >
          {initials(company.name)}
        </span>
      )}
    </span>
  );
}
