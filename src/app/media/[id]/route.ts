import { eq } from "drizzle-orm";
import { db, hasDb } from "@/lib/db";
import { media } from "@/lib/db/schema";

/**
 * Public URL for uploaded photos: /media/<id>. Each upload gets a new id, so responses can be
 * cached for a year (replacing a photo changes the URL). next/image resizes them for each screen.
 */
export async function GET(_req: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  if (!hasDb || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return new Response("Not found", { status: 404 });

  const [row] = await db.select({ data: media.data, contentType: media.contentType }).from(media).where(eq(media.id, id)).limit(1);
  if (!row) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(row.data, "base64"), {
    headers: {
      "Content-Type": row.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
