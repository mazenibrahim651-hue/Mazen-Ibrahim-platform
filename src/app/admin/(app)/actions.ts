"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient } from "@/lib/supabase/server";
import { requireOwner, requireStaff } from "@/lib/admin/auth";
import { LEAD_STATUSES, PRIORITIES, STATUS_LABEL, cleanText } from "@/lib/validation";

const uuid = z.string().uuid();

/**
 * All admin writes go through the user's session client, so Row Level
 * Security enforces authorization in the database as well as here.
 */

export async function updateLead(formData: FormData) {
  const staff = await requireStaff();
  const id = uuid.parse(formData.get("id"));
  const supabase = await createSessionClient();

  const { data: before } = await supabase
    .from("leads")
    .select("status, next_follow_up, assigned_to, priority_override")
    .eq("id", id)
    .single();
  if (!before) redirect("/admin/leads?e=not_found");

  const status = z.enum(LEAD_STATUSES).parse(formData.get("status"));
  const followRaw = String(formData.get("next_follow_up") || "");
  const tzOffset = Number(formData.get("tz_offset") || 0); // minutes, from the browser
  let nextFollowUp: string | null = null;
  if (followRaw) {
    // datetime-local is wall-clock time in the staff member's browser; convert to UTC.
    const local = new Date(`${followRaw}:00Z`);
    if (!Number.isNaN(local.getTime())) nextFollowUp = new Date(local.getTime() + tzOffset * 60_000).toISOString();
  }
  const assignedRaw = String(formData.get("assigned_to") || "");
  const assignedTo = assignedRaw ? uuid.parse(assignedRaw) : null;
  const overrideRaw = String(formData.get("priority_override") || "");
  const priorityOverride = overrideRaw ? z.enum(PRIORITIES).parse(overrideRaw) : null;

  const patch: Record<string, unknown> = {
    status,
    next_follow_up: nextFollowUp,
    assigned_to: assignedTo,
    priority_override: priorityOverride,
  };
  if (status === "contacted" && before.status !== "contacted") patch.last_contacted_at = new Date().toISOString();

  const { error } = await supabase.from("leads").update(patch).eq("id", id);
  if (error) redirect(`/admin/leads/${id}?e=save_failed`);

  const acts: { type: string; body: string; data: Record<string, unknown> }[] = [];
  if (before.status !== status)
    acts.push({
      type: "status_change",
      body: `Status: ${STATUS_LABEL[before.status as keyof typeof STATUS_LABEL] ?? before.status} → ${STATUS_LABEL[status]}`,
      data: { from: before.status, to: status },
    });
  if ((before.next_follow_up ? new Date(before.next_follow_up).toISOString() : null) !== nextFollowUp)
    acts.push({ type: "follow_up_set", body: nextFollowUp ? `Follow-up set for ${nextFollowUp}` : "Follow-up cleared", data: { at: nextFollowUp } });
  if ((before.assigned_to ?? null) !== assignedTo) acts.push({ type: "assignment", body: "Assignment changed", data: { to: assignedTo } });
  if ((before.priority_override ?? null) !== priorityOverride)
    acts.push({ type: "priority_override", body: priorityOverride ? `Priority overridden: ${priorityOverride}` : "Priority override removed", data: { to: priorityOverride } });
  if (acts.length) await supabase.from("lead_activities").insert(acts.map((a) => ({ ...a, lead_id: id, actor_id: staff.id })));

  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin/leads");
  revalidatePath("/admin/dashboard");
  redirect(`/admin/leads/${id}?saved=1`);
}

export async function addNote(formData: FormData) {
  const staff = await requireStaff();
  const id = uuid.parse(formData.get("id"));
  const body = cleanText(String(formData.get("body") || "")).slice(0, 4000);
  const kind = formData.get("kind") === "contact" ? "contact" : "note";
  if (!body && kind === "note") redirect(`/admin/leads/${id}`);
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("lead_activities")
    .insert({ lead_id: id, actor_id: staff.id, type: kind, body: body || "Contacted lead" });
  if (error) redirect(`/admin/leads/${id}?e=save_failed`);
  if (kind === "contact") await supabase.from("leads").update({ last_contacted_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/admin/leads/${id}`);
  redirect(`/admin/leads/${id}`);
}

/** Owner-only permanent deletion (data deletion requests). */
export async function deleteLead(formData: FormData) {
  await requireOwner();
  const id = uuid.parse(formData.get("id"));
  if (formData.get("confirm") !== "DELETE") redirect(`/admin/leads/${id}?e=confirm_delete`);
  const supabase = await createSessionClient();
  const { error } = await supabase.from("leads").delete().eq("id", id);
  if (error) redirect(`/admin/leads/${id}?e=delete_failed`);
  revalidatePath("/admin/leads");
  redirect("/admin/leads?deleted=1");
}

const urlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Must be an https:// URL");

const settingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || (v.length >= 8 && v.length <= 15), "WhatsApp number must be 8–15 digits incl. country code"),
  contact_email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  profile_photo_url: urlOrEmpty,
  about_photo_url: urlOrEmpty,
  instagram: urlOrEmpty,
  tiktok: urlOrEmpty,
  linkedin: urlOrEmpty,
  youtube: urlOrEmpty,
  facebook: urlOrEmpty,
  x: urlOrEmpty,
  ga4_measurement_id: z.string().trim().refine((v) => v === "" || /^G-[A-Z0-9]+$/i.test(v), "GA4 ID looks like G-XXXXXXX"),
  meta_pixel_id: z.string().trim().refine((v) => v === "" || /^\d{5,20}$/.test(v), "Pixel ID is numeric"),
  show_prices: z.boolean(),
  legal_pages_approved: z.boolean(),
  response_time_ar: z.string().trim().max(200),
  response_time_en: z.string().trim().max(200),
});

export async function saveSettings(formData: FormData) {
  const owner = await requireOwner();
  const raw = Object.fromEntries(formData.entries());
  const parsed = settingsSchema.safeParse({
    ...raw,
    show_prices: formData.get("show_prices") === "on",
    legal_pages_approved: formData.get("legal_pages_approved") === "on",
  });
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    redirect(`/admin/settings?e=${encodeURIComponent(msg.slice(0, 300))}`);
  }
  const s = parsed.data;
  const rows = [
    { key: "whatsapp_number", value: s.whatsapp_number },
    { key: "contact_email", value: s.contact_email },
    { key: "profile_photo_url", value: s.profile_photo_url },
    { key: "about_photo_url", value: s.about_photo_url },
    {
      key: "social_links",
      value: { instagram: s.instagram, tiktok: s.tiktok, linkedin: s.linkedin, youtube: s.youtube, facebook: s.facebook, x: s.x },
    },
    { key: "ga4_measurement_id", value: s.ga4_measurement_id },
    { key: "meta_pixel_id", value: s.meta_pixel_id },
    { key: "show_prices", value: s.show_prices },
    { key: "legal_pages_approved", value: s.legal_pages_approved },
    { key: "response_time_text", value: { ar: s.response_time_ar, en: s.response_time_en } },
  ].map((r) => ({ ...r, is_public: true, updated_by: owner.id }));

  const supabase = await createSessionClient();
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) redirect(`/admin/settings?e=${encodeURIComponent("Save failed")}`);

  // Services: availability + approved prices
  const { data: services } = await supabase.from("services").select("key");
  for (const sv of services || []) {
    const k = sv.key as string;
    await supabase
      .from("services")
      .update({
        is_active: formData.get(`svc_${k}_active`) === "on",
        price_ar: cleanText(String(formData.get(`svc_${k}_price_ar`) || "")).slice(0, 200) || null,
        price_en: cleanText(String(formData.get(`svc_${k}_price_en`) || "")).slice(0, 200) || null,
        price_approved: formData.get(`svc_${k}_price_approved`) === "on",
      })
      .eq("key", k);
  }

  // Scoring weights
  const weights = Object.fromEntries(
    ["authority", "need", "budget", "size", "timeline"].map((k) => {
      const n = Number(formData.get(`w_${k}`));
      return [k, Number.isFinite(n) && n >= 0 && n <= 100 ? n : 0];
    }),
  );
  await supabase.from("site_settings").upsert({ key: "scoring_weights", value: weights, is_public: false, updated_by: owner.id }, { onConflict: "key" });

  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function updateStaff(formData: FormData) {
  const owner = await requireOwner();
  const id = uuid.parse(formData.get("id"));
  if (id === owner.id) redirect("/admin/settings?e=" + encodeURIComponent("You cannot change your own role here."));
  const role = z.enum(["owner", "assistant"]).parse(formData.get("role"));
  const isActive = formData.get("is_active") === "on";
  const supabase = await createSessionClient();
  await supabase.from("profiles").update({ role, is_active: isActive }).eq("id", id);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}
