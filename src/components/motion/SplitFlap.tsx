"use client";

import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion/core";

/** Airport split-flap counter: digits shuffle, then settle on the value. */
export function SplitFlap({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const chars = Array.from(value);
  // Server/no-JS render shows the real value; the shuffle plays when it scrolls into view.
  const [shown, setShown] = useState<string[]>(chars);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rm = reducedMotion();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        if (rm) {
          setShown(Array.from(value));
          return;
        }
        Array.from(value).forEach((ch, i) => {
          if (!/\d/.test(ch)) return;
          let n = 10 + i * 4;
          const step = () => {
            const next = n <= 0 ? ch : String((Math.random() * 10) | 0);
            setShown((prev) => {
              const copy = [...prev];
              copy[i] = next;
              return copy;
            });
            const cell = el.children[i]?.firstElementChild;
            cell?.animate([{ transform: "rotateX(85deg)", opacity: 0.4 }, { transform: "rotateX(0)", opacity: 1 }], { duration: 70, easing: "ease-out" });
            if (n-- > 0) timers.push(setTimeout(step, 60));
          };
          timers.push(setTimeout(step, i * 80));
        });
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [value]);

  return (
    <span ref={ref} className={`inline-flex gap-1 ${className}`} aria-label={value} role="img">
      {shown.map((c, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="relative inline-flex h-[1.22em] w-[0.82em] items-center justify-center overflow-hidden rounded-[5px] bg-board-cell shadow-[inset_0_-1px_0_rgba(255,255,255,.06),0_2px_0_rgba(0,0,0,.4)] [perspective:200px]"
        >
          <span className="inline-block">{c}</span>
          <span className="absolute inset-x-0 top-1/2 h-px bg-black/55" />
        </span>
      ))}
    </span>
  );
}
