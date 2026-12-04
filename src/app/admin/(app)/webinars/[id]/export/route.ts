import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { getStaff } from "@/lib/admin/auth";
import { csvCell } from "@/lib/admin/leads";
import { REG_CSV_COLUMNS, filterRegistrations, loadEmailLog, loadRegistrations, type RegFilters } from "@/lib/admin/webinars";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaff();
  if (!staff) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Bad request", { status: 400 });
  const supabase = await createSessionClient();
  const { data: w } = await supabase.from("webinars").select("slug").eq("id", id).maybeSingle();
  if (!w) return new NextResponse("Not found", { status: 404 });

  const f = Object.fromEntries(req.nextUrl.searchParams.entries()) as RegFilters;
  const [regs, emails] = await Promise.all([loadRegistrations(supabase, id), loadEmailLog(supabase, id)]);
  const rows = filterRegistrations(regs, f, emails);

  const lines = [REG_CSV_COLUMNS.join(",")];
  for (const r of rows) {
    const e = emails.get(r.id) || {};
    const rec: Record<string, unknown> = {
      ...r,
      email_confirmation: e.confirmation?.status ?? "",
      email_reminder_24h: e.reminder_24h?.status ?? "",
      email_reminder_1h: e.reminder_1h?.status ?? "",
      email_follow_up: e.follow_up?.status ?? "",
    };
    lines.push(REG_CSV_COLUMNS.map((c) => csvCell(rec[c])).join(","));
  }
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="webinar-${w.slug}-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
