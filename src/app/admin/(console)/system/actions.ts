"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, ForbiddenError } from "@/lib/auth/guard";
import { runCleanup, type CleanupReport } from "@/lib/cleanup";

export async function runCleanupNow(): Promise<{ ok: true; report: CleanupReport } | { ok: false; error: string }> {
  try {
    const staff = await assertPermission("system.manage");
    const report = await runCleanup(staff.id);
    revalidatePath("/admin", "layout");
    return { ok: true, report };
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    console.error("[system] clean-up failed", (e as Error).message);
    return { ok: false, error: "The clean-up failed. Check the server logs." };
  }
}
