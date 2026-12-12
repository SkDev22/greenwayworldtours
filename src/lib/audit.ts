import { db, hasDb } from "@/lib/db";
import { auditLog } from "@/lib/db/schema";

/*
 * Activity log (Admin → Activity). Not "server-only": src/lib/auth/auth.ts imports it.
 * Never put passwords, tokens or other secrets in `details`.
 */

export type ActivityInput = {
  /** Staff member who did it; null for anonymous or system events (e.g. a failed sign-in) */
  actorId: string | null;
  /** Dotted action name, e.g. "staff.create", "auth.sign_in" */
  action: string;
  /** Plain-English line shown in the log, e.g. "Added Nimali Perera as Travel consultant" */
  summary: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  /** Sign-ins, password and 2FA changes: visible to super admins only */
  security?: boolean;
};

/** Record an activity. Never throws: logging must not break the action being logged. */
export async function logActivity(input: ActivityInput): Promise<void> {
  if (!hasDb) return;
  try {
    await db.insert(auditLog).values({
      actorId: input.actorId,
      action: input.action,
      summary: input.summary.slice(0, 500),
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      details: input.details ?? null,
      security: input.security ?? false,
    });
  } catch (e) {
    console.error("[audit] could not record activity", input.action, (e as Error).message);
  }
}
