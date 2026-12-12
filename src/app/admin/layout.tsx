import type { Metadata } from "next";

/** The staff console: never indexed, never cached by search engines. */
export const metadata: Metadata = {
  title: { default: "Staff console", template: "%s · Staff console · Greenway World Tours" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-ivory text-forest">{children}</div>;
}
