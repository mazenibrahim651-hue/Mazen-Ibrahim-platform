import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { getStaff } from "@/lib/admin/auth";
import { applyLeadFilters, csvCell, type LeadFilters } from "@/lib/admin/leads";

export const dynamic = "force-dynamic";

const CSV_COLUMNS = [
  "created_at", "full_name", "company_name", "service_type", "phone", "email", "country", "city", "industry", "role",
  "company_size", "sales_team_size", "decision_authority", "budget_range", "revenue_range", "start_timeline",
  "main_challenges", "challenge_description", "source", "utm_source", "utm_medium", "utm_campaign", "lead_score",
  "priority", "priority_override", "status", "last_contacted_at", "next_follow_up", "notes", "id",
];

export async function GET(req: NextRequest) {
  const staff = await getStaff();
  if (!staff) return new NextResponse("Unauthorized", { status: 401 });
  const supabase = await createSessionClient();
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries()) as LeadFilters & { id?: string; format?: string };

  // Single-lead JSON export (data access requests) — owner only.
  if (sp.format === "json" && sp.id) {
    if (staff.role !== "owner") return new NextResponse("Forbidden", { status: 403 });
    if (!/^[0-9a-f-]{36}$/i.test(sp.id)) return new NextResponse("Bad request", { status: 400 });
    const [{ data: lead }, { data: activities }] = await Promise.all([
      supabase.from("leads").select("*").eq("id", sp.id).maybeSingle(),
      supabase.from("lead_activities").select("created_at, type, body").eq("lead_id", sp.id).order("created_at"),
    ]);
    if (!lead) return new NextResponse("Not found", { status: 404 });
    await supabase.from("lead_activities").insert({ lead_id: sp.id, actor_id: staff.id, type: "export", body: "Data exported (JSON)" });
    return new NextResponse(JSON.stringify({ lead, activities }, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="lead-${sp.id}.json"`,
        "cache-control": "no-store",
      },
    });
  }

  let query = supabase.from("leads").select(CSV_COLUMNS.join(", "));
  query = applyLeadFilters(query, sp);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(5000);
  if (error) return new NextResponse("Export failed", { status: 500 });

  const lines = [CSV_COLUMNS.join(",")];
  for (const row of (data || []) as unknown as Record<string, unknown>[]) lines.push(CSV_COLUMNS.map((c) => csvCell(row[c])).join(","));
  const date = new Date().toISOString().slice(0, 10);
  // BOM so Excel opens Arabic text correctly
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="leads-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
}
