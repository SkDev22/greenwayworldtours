"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Renders its children on the public website only, not in the staff console (/admin). */
export function SiteOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
