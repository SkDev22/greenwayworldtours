import Link from "next/link";
import { cx, mono } from "./ui";

/** Left-hand list of sections on wide screens, a scrolling row of chips on phones. */
export function SectionNav({ items, current, base }: { items: { key: string; label: string; code: string }[]; current: string; base: string }) {
  return (
    <nav aria-label="Sections" className="-mx-4 overflow-x-auto px-4 min-[1100px]:mx-0 min-[1100px]:overflow-visible min-[1100px]:px-0">
      <ul className="m-0 flex list-none gap-1.5 p-0 min-[1100px]:flex-col">
        {items.map((i) => {
          const on = i.key === current;
          return (
            <li key={i.key} className="shrink-0">
              <Link
                href={`${base}?s=${i.key}`}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "flex min-h-10 items-center gap-3 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-colors min-[1100px]:rounded-xl",
                  on ? "bg-forest text-ivory" : "bg-paper text-forest hover:bg-forest/[.06] min-[1100px]:bg-transparent",
                )}
              >
                <span className={cx(mono, "hidden w-6 text-[9px] min-[1100px]:inline", on ? "text-lime" : "text-muted")}>{i.code}</span>
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
