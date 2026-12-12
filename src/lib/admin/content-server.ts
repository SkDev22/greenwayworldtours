import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { siteContent } from "@/lib/db/schema";
import { CONTENT_DEFAULTS } from "@/lib/cms/defaults";
import { CONTENT_SCHEMAS, type ContentKey } from "@/lib/cms/schemas";
import { formatDateTime } from "@/components/admin/ui";

/** One section for the console editor: the saved value (uncached), else the built-in one. */
export async function getContentForEdit(key: ContentKey) {
  const [row] = await db.select().from(siteContent).where(eq(siteContent.key, key)).limit(1);
  const parsed = row ? CONTENT_SCHEMAS[key].safeParse(row.value) : null;
  return {
    value: parsed?.success ? parsed.data : CONTENT_DEFAULTS[key],
    customised: Boolean(row),
    /** A saved value that no longer passes the rules (the website is showing the built-in one) */
    invalid: Boolean(row && !parsed?.success),
    updated: row ? formatDateTime(row.updatedAt) : null,
  };
}
