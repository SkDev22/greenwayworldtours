/*
 * Netlify scheduled function: runs the website's daily clean-up once a day.
 *
 * It calls POST /api/cron/daily (src/app/api/cron/daily/route.ts) with CRON_SECRET, so the job
 * itself lives in one place (src/lib/cleanup.ts). Netlify schedules run in UTC:
 * 18:35 UTC = 00:05 Sri Lanka time. Runs on the published production deploy only.
 * To run it by hand: Netlify → Logs & metrics → Functions → daily-cleanup → Run now,
 * or Admin → System → Run clean-up now.
 */

export default async function dailyCleanup() {
  const base = (process.env.BETTER_AUTH_URL || process.env.URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("[daily-cleanup] CRON_SECRET and the site URL must be set");
    return new Response("Not configured", { status: 500 });
  }

  const res = await fetch(`${base}/api/cron/daily`, { method: "POST", headers: { authorization: `Bearer ${secret}` } });
  const body = await res.text();
  if (!res.ok) console.error(`[daily-cleanup] failed: ${res.status} ${body.slice(0, 300)}`);
  else console.log(`[daily-cleanup] done: ${body.slice(0, 300)}`);
  return new Response(body, { status: res.status });
}

export const config = { schedule: "35 18 * * *" };
