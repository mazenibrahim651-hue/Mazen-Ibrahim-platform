import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { EVENTS, sanitizeProps } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const s = (max: number) => z.string().max(max).optional();
const schema = z.object({
  event_name: z.enum(EVENTS),
  path: s(200),
  service_type: s(40),
  lang: s(5),
  source: s(40),
  utm_source: s(200),
  utm_medium: s(200),
  utm_campaign: s(200),
  props: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers);
  if (!rateLimit(`evt:${ip}`, 120, 60_000)) return new NextResponse(null, { status: 429 });
  let parsed;
  try {
    const raw = await req.text();
    if (raw.length > 4000) return new NextResponse(null, { status: 413 });
    parsed = schema.safeParse(JSON.parse(raw));
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!parsed.success) return new NextResponse(null, { status: 422 });
  const db = createServiceClient();
  if (!db) return new NextResponse(null, { status: 204 });
  const e = parsed.data;
  await db.from("analytics_events").insert({
    event_name: e.event_name,
    path: e.path ?? null,
    service_type: e.service_type ?? null,
    lang: e.lang ?? null,
    source: e.source ?? null,
    utm_source: e.utm_source ?? null,
    utm_medium: e.utm_medium ?? null,
    utm_campaign: e.utm_campaign ?? null,
    props: sanitizeProps(e.props || {}),
  });
  return new NextResponse(null, { status: 204 });
}
