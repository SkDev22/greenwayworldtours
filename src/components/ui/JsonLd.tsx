import { jsonLd } from "@/lib/seo";

/** Structured data for search engines. Data blocks are not executed, so CSP doesn't apply. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
