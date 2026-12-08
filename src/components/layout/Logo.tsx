import Link from "next/link";

/** Greenway icon mark: globe meridian + leaf + dotted flight path. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <circle cx="17" cy="17" r="15.5" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.2" />
      <ellipse cx="17" cy="17" rx="7" ry="15.5" stroke="currentColor" strokeOpacity=".25" strokeWidth="1" />
      <path d="M8 26C8 15 15 8.5 27 8C27 19 20 26 8 26Z" fill="#B7DF62" />
      <path d="M8.5 25.5C13 20 18.5 14.5 25 9.5" stroke="#17352D" strokeWidth="1.4" strokeDasharray="2.2 2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = "md", accentSub = false }: { size?: "sm" | "md" | "lg"; accentSub?: boolean }) {
  const s = { sm: [32, 14, 8], md: [34, 15, 8.5], lg: [42, 19, 10] }[size];
  return (
    <Link href="/" data-route="→ HOME BASE" aria-label="Greenway World Tours home" className="flex shrink-0 items-center gap-2.5 text-inherit">
      <LogoMark size={s[0]} />
      <span className="flex flex-col leading-none">
        <span className="font-sans font-extrabold tracking-[.1em]" style={{ fontSize: s[1] }}>
          GREENWAY
        </span>
        <span
          className={`mt-[5px] font-sans font-medium tracking-[.44em] ${accentSub ? "text-lime" : "opacity-80"}`}
          style={{ fontSize: s[2] }}
        >
          WORLD TOURS
        </span>
      </span>
    </Link>
  );
}
