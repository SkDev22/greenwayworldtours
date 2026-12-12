"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, ne, or } from "drizzle-orm";
import { z } from "zod";
import { logActivity } from "@/lib/audit";
import { assertPermission, ForbiddenError, type StaffUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { enquiries, enquiryEvents } from "@/lib/db/schema";
import { CLOSED_REASONS, STATUSES } from "@/lib/admin/enquiries";
import type { Permission } from "@/lib/auth/roles";

/*
 * Working enquiries. Every action checks the signed-in staff member's permission itself,
 * takes only an id plus the change from the browser, and records what happened in the
 * enquiry's timeline and the activity log.
 */

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const id = z.uuid();

async function run(permission: Permission, fn: (staff: StaffUser) => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const staff = await assertPermission(permission);
    const result = await fn(staff);
    revalidatePath("/admin", "layout");
    return result;
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Check the form." };
    console.error("[enquiries]", (e as Error).message);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

async function load(enquiryId: string) {
  const [row] = await db
    .select({ id: enquiries.id, ref: enquiries.ref, status: enquiries.status, name: enquiries.name, assignedTo: enquiries.assignedTo, firstContactedAt: enquiries.firstContactedAt })
    .from(enquiries)
    .where(eq(enquiries.id, id.parse(enquiryId)))
    .limit(1);
  if (!row) throw new ForbiddenError("That enquiry no longer exists.");
  return row;
}

export async function setStatus(input: { id: string; status: string; reason?: string }): Promise<ActionResult> {
  return run("enquiries.view", async (staff) => {
    const status = z.enum(STATUSES).parse(input.status);
    const reason = status === "Closed" ? z.enum(CLOSED_REASONS, { error: "Choose why it's closed." }).parse(input.reason) : null;
    const e = await load(input.id);
    if (e.status === status && status !== "Closed") return { ok: true };

    await db
      .update(enquiries)
      .set({
        status,
        closedReason: reason,
        // The first time anyone moves it on from "New", remember when we first replied
        ...(e.status === "New" && status !== "New" && !e.firstContactedAt ? { firstContactedAt: new Date() } : {}),
        // Picking it up: assign it to whoever replied first, if nobody has it yet
        ...(e.status === "New" && status !== "New" && !e.assignedTo ? { assignedTo: staff.id } : {}),
      })
      .where(eq(enquiries.id, e.id));
    await db.insert(enquiryEvents).values({ enquiryId: e.id, type: "status", fromStatus: e.status, toStatus: status, body: reason, actorId: staff.id });
    await logActivity({ actorId: staff.id, action: "enquiry.status", summary: `${e.ref}: ${e.status} → ${status}${reason ? ` (${reason})` : ""}`, entityType: "enquiry", entityId: e.id });
    return { ok: true, message: `Marked as ${status}.` };
  });
}

export async function assign(input: { id: string; userId: string | null }): Promise<ActionResult> {
  return run("enquiries.view", async (staff) => {
    const e = await load(input.id);
    let name = "nobody";
    if (input.userId) {
      const [u] = await db
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(and(eq(user.id, z.string().max(64).parse(input.userId)), or(eq(user.banned, false), isNull(user.banned)), ne(user.role, "content_editor")))
        .limit(1);
      if (!u) return { ok: false, error: "That staff member can't take enquiries." };
      name = u.name;
    }
    if ((input.userId ?? null) === e.assignedTo) return { ok: true };
    await db.update(enquiries).set({ assignedTo: input.userId ?? null }).where(eq(enquiries.id, e.id));
    await db.insert(enquiryEvents).values({ enquiryId: e.id, type: "assigned", body: input.userId ? `Assigned to ${name}` : "Unassigned", actorId: staff.id });
    await logActivity({ actorId: staff.id, action: "enquiry.assign", summary: `${e.ref}: assigned to ${name}`, entityType: "enquiry", entityId: e.id });
    return { ok: true, message: input.userId ? `Assigned to ${name}.` : "Unassigned." };
  });
}

const noteSchema = z
  .string()
  .trim()
  .min(1, "Write a note first.")
  .max(2000, "Keep notes under 2,000 characters.")
  .refine((v) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v), "Contains invalid characters.");

export async function addNote(input: { id: string; body: string }): Promise<ActionResult> {
  return run("enquiries.view", async (staff) => {
    const body = noteSchema.parse(input.body);
    const e = await load(input.id);
    await db.insert(enquiryEvents).values({ enquiryId: e.id, type: "note", body, actorId: staff.id });
    // Touch the enquiry so "last updated" (and the retention clock) moves on
    await db.update(enquiries).set({ updatedAt: new Date() }).where(eq(enquiries.id, e.id));
    await logActivity({ actorId: staff.id, action: "enquiry.note", summary: `${e.ref}: added a note`, entityType: "enquiry", entityId: e.id });
    return { ok: true, message: "Note added." };
  });
}

export async function deleteEnquiry(input: { id: string; confirm: string }): Promise<ActionResult> {
  return run("enquiries.delete", async (staff) => {
    const e = await load(input.id);
    if (input.confirm !== e.ref) return { ok: false, error: `Type ${e.ref} to confirm.` };
    await db.delete(enquiries).where(eq(enquiries.id, e.id));
    await logActivity({ actorId: staff.id, action: "enquiry.delete", summary: `Deleted enquiry ${e.ref} (${e.name})`, entityType: "enquiry", entityId: e.id });
    return { ok: true, message: `${e.ref} was deleted.` };
  });
}
