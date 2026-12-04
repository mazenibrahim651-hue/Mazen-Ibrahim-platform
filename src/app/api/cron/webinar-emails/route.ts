import { NextResponse, type NextRequest } from "next/server";
import { verifyCronSecret } from "@/lib/webinar/email/provider";
import { processWebinarEmails } from "@/lib/webinar/email/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Email scheduler. Called every few minutes by the scheduler (Supabase pg_cron, see
 * supabase/manual/webinar_email_scheduler.sql) and once a day by Vercel Cron as a
 * backstop. Requires `Authorization: Bearer $CRON_SECRET`. Returns counts only.
 */
async function handle(req: NextRequest) {
  if (!process.env.CRON_SECRET) return NextResponse.json({ ok: false, error: "CRON_SECRET not set" }, { status: 503 });
  if (!verifyCronSecret(req.headers.get("authorization"))) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const report = await processWebinarEmails({ budgetMs: 45_000 });
    return NextResponse.json({ ok: true, ...report }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("webinar cron failed", (e as Error)?.name);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
