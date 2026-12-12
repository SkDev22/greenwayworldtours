"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { LogoMark } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/Icon";
import { cx, mono } from "./ui";

export type NavItem = { label: string; href: string; icon: string; code: string; badge?: number };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/** The console's departure board of sections. Collapses to a menu on small screens. */
export function Sidebar({ nav, user, setupRequired }: { nav: NavItem[]; user: { name: string; email: string; role: Role }; setupRequired: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/"));

  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <aside aria-label="Console navigation" className="bg-night text-ivory/75 min-[1024px]:sticky min-[1024px]:top-0 min-[1024px]:flex min-[1024px]:h-dvh min-[1024px]:w-[264px] min-[1024px]:shrink-0 min-[1024px]:flex-col">
      <div className="flex items-center justify-between gap-2.5 px-4 py-3.5 min-[1024px]:px-5 min-[1024px]:pb-5 min-[1024px]:pt-6">
        <Link href="/admin" className="flex items-center gap-2.5 text-ivory">
          <LogoMark size={36} />
          <span className="flex flex-col leading-none">
            <strong className="text-[15px] font-extrabold tracking-[.1em]">GREENWAY</strong>
            <span className={cx(mono, "mt-1.5 text-[9px] text-lime")}>Staff console</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="console-nav"
          className="grid size-11 place-items-center rounded-full border border-ivory/20 text-ivory min-[1024px]:hidden"
        >
          <Icon name={open ? "close" : "menu"} className="text-[22px]" />
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      <div id="console-nav" className={cx("flex-1 flex-col overflow-y-auto px-3 pb-4 min-[1024px]:flex", open ? "flex" : "hidden")}>
        {setupRequired ? (
          <p className="mx-2 rounded-2xl bg-ivory/[.06] p-3 text-[13px] leading-relaxed">Finish setting up your account to open the console.</p>
        ) : (
          <nav>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
              {nav.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors hover:bg-ivory/[.06] hover:text-ivory",
                        active && "bg-ivory/10 font-bold text-ivory",
                      )}
                    >
                      <Icon name={item.icon} className={cx("text-[20px]", active ? "text-lime" : "text-ivory/55 group-hover:text-ivory")} />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-lime px-2 py-0.5 font-mono text-[10px] font-bold text-forest">{item.badge > 99 ? "99+" : item.badge}</span>
                      ) : (
                        <span className={cx(mono, "text-[9px] text-ivory/30")}>{item.code}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <div className="mt-auto flex flex-col gap-1 border-t border-ivory/10 pt-4">
          <Link
            href="/admin/account"
            onClick={() => setOpen(false)}
            aria-current={isActive("/admin/account") ? "page" : undefined}
            className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-ivory/[.06]", isActive("/admin/account") && "bg-ivory/10")}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime font-mono text-xs font-bold text-forest">{initials(user.name)}</span>
            <span className="flex min-w-0 flex-col">
              <strong className="truncate text-sm text-ivory">{user.name}</strong>
              <span className="truncate text-xs text-ivory/55">{ROLE_LABELS[user.role]} · My account</span>
            </span>
          </Link>
          <div className="flex gap-1">
            <Link href="/" target="_blank" className="flex min-h-10 flex-1 items-center gap-2 rounded-xl px-3 text-[13px] hover:bg-ivory/[.06] hover:text-ivory">
              <Icon name="public" className="text-[18px]" />
              View website
            </Link>
            <button type="button" onClick={signOut} disabled={signingOut} className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] hover:bg-ivory/[.06] hover:text-ivory disabled:opacity-60">
              <Icon name="lock" className="text-[18px]" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
