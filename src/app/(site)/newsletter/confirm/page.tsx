import type { Metadata } from "next";
import { NewsletterLinkPage } from "@/components/newsletter/NewsletterLinkPage";

export const metadata: Metadata = { title: "Confirm your subscription", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: PageProps<"/newsletter/confirm">) {
  const { token } = await searchParams;
  return <NewsletterLinkPage mode="confirm" token={typeof token === "string" ? token.slice(0, 100) : ""} />;
}
