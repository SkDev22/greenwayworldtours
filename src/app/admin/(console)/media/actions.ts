"use server";

import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError } from "@/lib/auth/guard";
import { storeImage, UploadError, type StoredImage } from "@/lib/media";

export type UploadResult = { ok: true; image: StoredImage } | { ok: false; error: string };

/** Upload one photo (tours, content). The form then saves only the reference (/media/<id>). */
export async function uploadImage(form: FormData): Promise<UploadResult> {
  try {
    const staff = await assertPermission("content.manage");
    const file = form.get("file");
    const alt = form.get("alt");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image first." };
    const image = await storeImage(file, typeof alt === "string" ? alt : "", staff.id);
    await logActivity({ actorId: staff.id, action: "media.upload", summary: `Uploaded a photo (${image.width}×${image.height})`, entityType: "media", entityId: image.url.slice(7) });
    return { ok: true, image };
  } catch (e) {
    if (e instanceof ForbiddenError || e instanceof UploadError) return { ok: false, error: e.message };
    console.error("[media] upload failed", (e as Error).message);
    return { ok: false, error: "The upload failed. Please try again." };
  }
}
