"use server";

import { count } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { logActivity } from "@/lib/audit";
import { db, dbKind } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";

/*
 * First-run setup for LOCAL DEVELOPMENT ONLY: create the first super admin from the login page
 * when the local database has no accounts yet. On the live site this is refused; use
 * `pnpm admin create` against the production database instead (docs/BACKEND.md).
 */

export type SetupState = { status: "idle" } | { status: "error"; message: string } | { status: "done" };

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email")),
  password: z.string().min(12, "Use at least 12 characters").max(128),
});

export async function localFirstAdminAllowed(): Promise<boolean> {
  if (process.env.NODE_ENV === "production" || dbKind !== "local") return false;
  const [{ n }] = await db.select({ n: count() }).from(user);
  return n === 0;
}

export async function createLocalFirstAdmin(_prev: SetupState, form: FormData): Promise<SetupState> {
  if (!(await localFirstAdminAllowed())) return { status: "error", message: "Setup is only available for a new local database." };
  const parsed = schema.safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form" };
  const created = await auth.api.createUser({ body: { ...parsed.data, role: "super_admin" } });
  await logActivity({ actorId: created.user.id, action: "staff.create", summary: `Created the first super admin, ${parsed.data.name} (local setup)`, entityType: "user", entityId: created.user.id, security: true });
  return { status: "done" };
}
