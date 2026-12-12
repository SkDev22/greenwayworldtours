import type { Metadata } from "next";
import { NewsletterLinkPage } from "@/components/newsletter/NewsletterLinkPage";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: PageProps<"/newsletter/unsubscribe">) {
  const { token } = await searchParams;
  return <NewsletterLinkPage mode="unsubscribe" token={typeof token === "string" ? token.slice(0, 100) : ""} />;
}
