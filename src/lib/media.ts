import "server-only";
import sharp, { type OutputInfo } from "sharp";
import { and, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";

/*
 * Photo uploads from the console. Every image is decoded and re-encoded (which strips anything
 * that isn't pixels, including camera location data), auto-rotated, resized to fit 2000×2000
 * and stored as WebP in the database. Served publicly from /media/<id>.
 */

/** Before processing. The browser shrinks bigger photos first (components/admin/form/ImageField.tsx). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
/** Refuse "decompression bombs": tiny files that expand to enormous images. */
const MAX_PIXELS = 50_000_000;

export class UploadError extends Error {}

export type StoredImage = { url: string; width: number; height: number };

export async function storeImage(file: File, alt: string, uploadedBy: string): Promise<StoredImage> {
  if (!ACCEPTED.includes(file.type)) throw new UploadError("Use a JPG, PNG or WebP image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("That image is too large (max 4 MB).");

  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new UploadError("That file couldn't be read as an image.");
  }

  const [row] = await db
    .insert(media)
    .values({
      data: output.data.toString("base64"),
      contentType: "image/webp",
      width: output.info.width,
      height: output.info.height,
      bytes: output.info.size,
      alt: alt.trim().slice(0, 160),
      filename: file.name.slice(0, 200),
      uploadedBy,
    })
    .returning({ id: media.id });

  return { url: `/media/${row.id}`, width: output.info.width, height: output.info.height };
}

/**
 * Delete uploads that nothing uses any more (replaced or removed photos, or uploads that were
 * never saved), once they're a day old. Run by the daily job.
 */
export async function deleteUnusedMedia(): Promise<number> {
  const deleted = await db
    .delete(media)
    .where(
      and(
        lt(media.createdAt, sql`now() - interval '1 day'`),
        sql`NOT EXISTS (SELECT 1 FROM site_content c WHERE c.value::text LIKE '%/media/' || ${media.id}::text || '%')`,
        sql`NOT EXISTS (SELECT 1 FROM tours t WHERE t.data::text LIKE '%/media/' || ${media.id}::text || '%')`,
      ),
    )
    .returning({ id: media.id });
  return deleted.length;
}
