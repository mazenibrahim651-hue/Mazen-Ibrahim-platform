import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyUnsubscribeToken } from "@/lib/webinar/email/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, body: string, form?: { r: string; t: string }) {
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#0b0b0d;color:#fff;font-family:Tahoma,Arial,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center">
<main style="max-width:440px;padding:32px 24px;text-align:center">
<h1 style="font-size:22px;margin:0 0 12px">${title}</h1><p style="color:#ccc;line-height:1.8;margin:0 0 20px">${body}</p>
${
  form
    ? `<form method="post" action="/api/webinar/unsubscribe"><input type="hidden" name="r" value="${form.r}"><input type="hidden" name="t" value="${form.t}">
<button style="background:#e0101d;color:#fff;border:0;border-radius:8px;padding:12px 24px;font-size:16px;font-weight:bold;cursor:pointer">تأكيد الإلغاء · Confirm</button></form>`
    : ""
}
</main></body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

/** GET only shows a confirmation button: link scanners that prefetch URLs change nothing. */
export async function GET(req: NextRequest) {
  const r = req.nextUrl.searchParams.get("r") || "";
  const t = req.nextUrl.searchParams.get("t") || "";
  if (!UUID.test(r) || !verifyUnsubscribeToken(r, t)) return page("رابط غير صالح · Invalid link", "الرابط ده مش صالح أو انتهت صلاحيته.");
  return page(
    "إلغاء العروض التسويقية · Unsubscribe",
    "هتفضل توصلك رسائل الويبينار اللي سجلت فيه فقط، ومش هيوصلك عروض. · You will still get messages about the webinar you registered for, but no offers.",
    { r, t },
  );
}

/** POST performs the opt-out (also used by one-click List-Unsubscribe in mail apps). */
export async function POST(req: NextRequest) {
  let r = req.nextUrl.searchParams.get("r") || "";
  let t = req.nextUrl.searchParams.get("t") || "";
  try {
    const form = await req.formData();
    r = String(form.get("r") || r);
    t = String(form.get("t") || t);
  } catch {
    /* one-click posts may carry the ids in the query string only */
  }
  if (!UUID.test(r) || !verifyUnsubscribeToken(r, t)) return page("رابط غير صالح · Invalid link", "الرابط ده مش صالح أو انتهت صلاحيته.");
  const db = createServiceClient();
  if (!db) return page("غير متاح · Unavailable", "حاول مرة تانية بعدين.");
  const { data: reg } = await db.from("webinar_registrations").update({ consent_marketing: false, consent_marketing_at: null }).eq("id", r).select("lead_id").maybeSingle();
  if (reg?.lead_id) {
    await db.from("lead_activities").insert({ lead_id: reg.lead_id, type: "system", body: "Opted out of webinar marketing emails.", data: { registration_id: r } });
  }
  return page("تم · Done", "تم إلغاء استلام العروض التسويقية. · You have been unsubscribed from marketing offers.");
}
