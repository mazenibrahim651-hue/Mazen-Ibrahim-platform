"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireOwner, requireStaff } from "@/lib/admin/auth";
import { cleanText } from "@/lib/validation";
import { zonedToIso } from "@/lib/webinar/time";
import { ATTENDANCE } from "@/lib/webinar/options";
import { parseEmailList } from "@/lib/admin/webinars";
import { processWebinarEmails, emailContext } from "@/lib/webinar/email/queue";
import { buildEmail } from "@/lib/webinar/email/templates";
import { sendEmail } from "@/lib/webinar/email/provider";

const uuid = z.string().uuid();
const back = (id: string, q: string) => redirect(`/admin/webinars/${id}?${q}`);
const enc = (s: string) => encodeURIComponent(s.slice(0, 300));

const lines = (v: FormDataEntryValue | null) =>
  String(v || "")
    .split(/\r?\n/)
    .map((s) => cleanText(s))
    .filter(Boolean)
    .slice(0, 12)
    .map((s) => s.slice(0, 300));

const optStr = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => cleanText(v || ""))
    .pipe(z.string().max(max));

const money = z.coerce.number().int().min(0).max(1_000_000);

const webinarSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || /^[a-z0-9][a-z0-9-]{2,79}$/.test(v), "Slug: lowercase letters, digits and dashes (3–80)"),
  title_ar: z.string().transform(cleanText).pipe(z.string().min(1, "Arabic title is required").max(200)),
  title_en: z.string().transform(cleanText).pipe(z.string().min(1, "English title is required").max(200)),
  subtitle_ar: optStr(300),
  subtitle_en: optStr(300),
  description_ar: optStr(4000),
  description_en: optStr(4000),
  poster_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^(https:\/\/|\/)[^\s]+$/.test(v), "Poster must be an https:// URL or a /path on this site"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Time is required"),
  duration_minutes: z.coerce.number().int().min(15).max(480),
  meeting_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Meeting URL must start with https://"),
  registration_status: z.enum(["draft", "open", "closed"]),
  followup_enabled: z.boolean(),
  offers_enabled: z.boolean(),
  corporate_usd: money,
  corporate_sar: money,
  individual_usd: money,
  individual_sar: money,
});

/** Create (no id) or update a webinar. Owner only; RLS enforces the same rule. */
export async function saveWebinar(formData: FormData) {
  const owner = await requireOwner();
  const idRaw = String(formData.get("id") || "");
  const id = idRaw ? uuid.parse(idRaw) : null;
  const parsed = webinarSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    followup_enabled: formData.get("followup_enabled") === "on",
    offers_enabled: formData.get("offers_enabled") === "on",
  });
  const errTarget = id ? `/admin/webinars/${id}` : "/admin/webinars/new";
  if (!parsed.success) {
    redirect(`${errTarget}?e=${enc(parsed.error.issues.map((i) => i.message).join("; "))}`);
  }
  const v = parsed.data;
  const tz = "Asia/Riyadh";
  const startsAt = zonedToIso(v.date, v.time, tz);
  if (!startsAt) redirect(`${errTarget}?e=${enc("Invalid date or time")}`);

  const row = {
    title_ar: v.title_ar,
    title_en: v.title_en,
    subtitle_ar: v.subtitle_ar || null,
    subtitle_en: v.subtitle_en || null,
    description_ar: v.description_ar || null,
    description_en: v.description_en || null,
    topics_ar: lines(formData.get("topics_ar")),
    topics_en: lines(formData.get("topics_en")),
    poster_url: v.poster_url || null,
    starts_at: startsAt,
    timezone: tz,
    duration_minutes: v.duration_minutes,
    meeting_url: v.meeting_url || null,
    registration_status: v.registration_status,
    followup_enabled: v.followup_enabled,
    offers_enabled: v.offers_enabled,
    offer_config: {
      corporate: { usd: v.corporate_usd, sar: v.corporate_sar },
      individual: { usd: v.individual_usd, sar: v.individual_sar },
    },
  };

  const supabase = await createSessionClient();
  if (id) {
    const { error } = await supabase.from("webinars").update(row).eq("id", id);
    if (error) redirect(`${errTarget}?e=${enc("Save failed")}`);
    revalidatePath("/webinar");
    revalidatePath(`/admin/webinars/${id}`);
    back(id, "saved=1");
  }
  const slug = v.slug || `webinar-${v.date}`;
  const { data, error } = await supabase.from("webinars").insert({ ...row, slug, created_by: owner.id }).select("id").single();
  if (error || !data) {
    redirect(`/admin/webinars/new?e=${enc(error?.code === "23505" ? "That slug is already used — choose another." : "Create failed")}`);
  }
  revalidatePath("/admin/webinars");
  revalidatePath("/webinar");
  redirect(`/admin/webinars/${data.id}?saved=1`);
}

/** Staff: attendance, registration status and lead assignment for one registrant. */
export async function updateRegistration(formData: FormData) {
  const staff = await requireStaff();
  const webinarId = uuid.parse(formData.get("webinar_id"));
  const id = uuid.parse(formData.get("id"));
  const attendance = z.enum(ATTENDANCE).parse(formData.get("attendance_status"));
  const assignedRaw = String(formData.get("assigned_to") || "");
  const assignedTo = assignedRaw ? uuid.parse(assignedRaw) : null;
  const ret = String(formData.get("return") || "").replace(/[^a-zA-Z0-9=&_%.-]/g, "");
  const supabase = await createSessionClient();

  const { data: before } = await supabase.from("webinar_registrations").select("attendance_status, lead_id").eq("id", id).single();
  if (!before) back(webinarId, "e=not_found");

  if (before!.attendance_status !== attendance) {
    const { error } = await supabase.from("webinar_registrations").update({ attendance_status: attendance }).eq("id", id);
    if (error) back(webinarId, "e=save_failed");
    if (before!.lead_id)
      await supabase.from("lead_activities").insert({
        lead_id: before!.lead_id,
        actor_id: staff.id,
        type: "webinar_attendance",
        body: `Webinar attendance: ${attendance.replace("_", "-")}`,
        data: { registration_id: id, webinar_id: webinarId, to: attendance },
      });
  }

  if (before!.lead_id) {
    const { data: lead } = await supabase.from("leads").select("assigned_to").eq("id", before!.lead_id).single();
    if (lead && (lead.assigned_to ?? null) !== assignedTo) {
      const { error } = await supabase.from("leads").update({ assigned_to: assignedTo }).eq("id", before!.lead_id);
      if (error) back(webinarId, "e=save_failed");
      await supabase.from("lead_activities").insert({
        lead_id: before!.lead_id,
        actor_id: staff.id,
        type: "assignment",
        body: "Assignment changed (from webinar registrations)",
        data: { to: assignedTo },
      });
    }
  }
  revalidatePath(`/admin/webinars/${webinarId}`);
  back(webinarId, `${ret ? `${ret}&` : ""}saved=1#r-${id}`);
}

/** Staff: paste attendee emails (e.g. from the Zoom attendance report) to mark attendance in bulk. */
export async function markAttendance(formData: FormData) {
  const staff = await requireStaff();
  const webinarId = uuid.parse(formData.get("webinar_id"));
  const emails = parseEmailList(String(formData.get("emails") || ""));
  const markRest = formData.get("mark_rest_no_show") === "on";
  if (!emails.length && !markRest) back(webinarId, `e=${enc("No valid email addresses found")}`);
  const supabase = await createSessionClient();

  let matched = 0;
  for (let i = 0; i < emails.length; i += 200) {
    const { data, error } = await supabase
      .from("webinar_registrations")
      .update({ attendance_status: "attended" })
      .eq("webinar_id", webinarId)
      .in("email_normalized", emails.slice(i, i + 200))
      .select("id");
    if (error) back(webinarId, "e=save_failed");
    matched += data?.length || 0;
  }
  let noShow = 0;
  if (markRest) {
    const { data, error } = await supabase
      .from("webinar_registrations")
      .update({ attendance_status: "no_show" })
      .eq("webinar_id", webinarId)
      .eq("attendance_status", "unknown")
      .select("id");
    if (error) back(webinarId, "e=save_failed");
    noShow = data?.length || 0;
  }
  void staff;
  revalidatePath(`/admin/webinars/${webinarId}`);
  back(webinarId, `attendance=${matched}-${emails.length}-${noShow}`);
}

/** Owner: run the email scheduler now (same logic as the cron job). */
export async function runEmailQueue(formData: FormData) {
  await requireOwner();
  const webinarId = uuid.parse(formData.get("webinar_id"));
  let q = "";
  try {
    const r = await processWebinarEmails({ budgetMs: 40_000 });
    q = r.configured
      ? `queue=${r.sent}-${r.failed}-${r.pendingNoUrl}${r.stoppedEarly ? "-more" : ""}`
      : `e=${enc(`Email is not configured: missing ${(r.missing || []).join(", ")}`)}`;
  } catch {
    q = `e=${enc("Email run failed")}`;
  }
  revalidatePath(`/admin/webinars/${webinarId}`);
  back(webinarId, q);
}

/** Owner: send one sample email of a given kind to the owner's own address (not logged). */
export async function sendTestEmail(formData: FormData) {
  const owner = await requireOwner();
  const webinarId = uuid.parse(formData.get("webinar_id"));
  const kind = z.enum(["confirmation", "reminder_24h", "reminder_1h", "follow_up"]).parse(formData.get("kind"));
  const lang = formData.get("lang") === "en" ? "en" : "ar";
  if (!owner.email) back(webinarId, `e=${enc("Your staff profile has no email address")}`);
  const supabase = await createSessionClient();
  const { data: w } = await supabase
    .from("webinars")
    .select("id, slug, title_ar, title_en, starts_at, timezone, duration_minutes, meeting_url, registration_status, followup_enabled, offers_enabled, offer_config")
    .eq("id", webinarId)
    .single();
  if (!w) back(webinarId, "e=not_found");
  const ctx = emailContext(
    w as Parameters<typeof emailContext>[0],
    { id: "00000000-0000-4000-8000-000000000000", full_name: owner.fullName || "Mazen", lang, country: "SA", recommended_program: "corporate_annual", consent_marketing: true },
    kind,
  );
  const built = buildEmail(kind, { ...ctx, unsubscribeUrl: null });
  const res = await sendEmail({
    to: owner.email!,
    subject: `[TEST] ${built.subject}`,
    html: built.html,
    text: built.text,
    tags: { kind: `test_${kind}` },
    idempotencyKey: `test:${webinarId}:${kind}:${lang}:${Date.now()}`,
  });
  back(webinarId, res.ok ? `test=${kind}` : `e=${enc(`Test email failed: ${res.error}`)}`);
}
