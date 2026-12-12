"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { newsletterSubscribers } from "@/lib/db/schema";

export type NewsletterResult = { ok: true; message: string } | { ok: false; error: string };

/** Delete a subscriber entirely (e.g. they asked by phone or email to be forgotten). Managers only. */
export async function removeSubscriber(id: string): Promise<NewsletterResult> {
  try {
    const staff = await assertPermission("newsletter.export");
    const [row] = await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, z.uuid().parse(id))).returning({ email: newsletterSubscribers.email });
    if (!row) return { ok: false, error: "That subscriber no longer exists." };
    await logActivity({ actorId: staff.id, action: "newsletter.remove", summary: `Removed a newsletter subscriber (${row.email.replace(/^(.).*(@.*)$/, "$1•••$2")})` });
    revalidatePath("/admin/newsletter");
    return { ok: true, message: "Removed." };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[newsletter]", (e as Error).message);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
