"use server";

import { hasDb } from "@/lib/db";
import { confirm, unsubscribe, type ConfirmResult } from "@/lib/newsletter";

/*
 * The buttons on /newsletter/confirm and /newsletter/unsubscribe. Nothing happens until the person
 * presses the button: email security scanners open links automatically and would otherwise confirm
 * or cancel subscriptions nobody asked for.
 */

export async function confirmSubscription(token: unknown): Promise<ConfirmResult> {
  if (!hasDb || typeof token !== "string") return "invalid";
  try {
    return await confirm(token);
  } catch (e) {
    console.error("[newsletter] confirm failed", (e as Error).message);
    return "invalid";
  }
}

export async function unsubscribeSubscription(token: unknown): Promise<"unsubscribed" | "invalid"> {
  if (!hasDb || typeof token !== "string") return "invalid";
  try {
    return await unsubscribe(token);
  } catch (e) {
    console.error("[newsletter] unsubscribe failed", (e as Error).message);
    return "invalid";
  }
}
