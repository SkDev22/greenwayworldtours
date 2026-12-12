import type { z } from "zod";

/** Zod issues → { "path.to.field": "message" } (first message per field), for the console forms. */
export function issuesToErrors(issues: readonly z.core.$ZodIssue[], prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const p = [prefix, ...i.path.map(String)].filter(Boolean).join(".");
    if (!(p in out)) out[p] = i.message;
  }
  return out;
}
