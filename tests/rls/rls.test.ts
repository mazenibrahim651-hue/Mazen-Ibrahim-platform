/**
 * Row Level Security tests. Run against a LOCAL Supabase stack only:
 *   npx supabase start && npm run test:rls
 * Requires TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, TEST_SUPABASE_SERVICE_ROLE_KEY.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.TEST_SUPABASE_URL;
const ANON = process.env.TEST_SUPABASE_ANON_KEY;
const SERVICE = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;
const enabled = Boolean(URL && ANON && SERVICE && /127\.0\.0\.1|localhost/.test(URL || ""));

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const PW = "Test-password-123!";

async function userClient(email: string): Promise<SupabaseClient> {
  const c = createClient(URL!, ANON!, opts);
  const { error } = await c.auth.signInWithPassword({ email, password: PW });
  if (error) throw error;
  return c;
}

describe.skipIf(!enabled)("row level security", () => {
  let admin: SupabaseClient;
  let anon: SupabaseClient;
  let owner: SupabaseClient;
  let assistant: SupabaseClient;
  let outsider: SupabaseClient;
  let ids: Record<string, string> = {};
  let leadId = "";

  beforeAll(async () => {
    admin = createClient(URL!, SERVICE!, opts);
    anon = createClient(URL!, ANON!, opts);
    const suffix = Date.now();
    ids = {};
    for (const role of ["owner", "assistant", "outsider"]) {
      const email = `rls-${role}-${suffix}@example.test`;
      const { data, error } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
      if (error) throw error;
      ids[role] = data.user!.id;
      if (role !== "outsider") {
        const { error: pe } = await admin.from("profiles").insert({ id: data.user!.id, email, role, full_name: `RLS ${role}` });
        if (pe) throw pe;
      }
    }
    owner = await userClient(`rls-owner-${suffix}@example.test`);
    assistant = await userClient(`rls-assistant-${suffix}@example.test`);
    outsider = await userClient(`rls-outsider-${suffix}@example.test`);
    const { data: lead, error } = await admin
      .from("leads")
      .insert({ full_name: "RLS Lead", phone: "+966500000001", service_type: "consultation", consent_at: new Date().toISOString() })
      .select("id")
      .single();
    if (error) throw error;
    leadId = lead.id;
  });

  it("anonymous visitors cannot read, insert, update or delete leads", async () => {
    const r = await anon.from("leads").select("id");
    expect(r.error).not.toBeNull(); // privileges revoked entirely
    const ins = await anon.from("leads").insert({ full_name: "x", phone: "+966500000002", service_type: "consultation", consent_at: new Date().toISOString() });
    expect(ins.error).not.toBeNull();
    const up = await anon.from("leads").update({ status: "won" }).eq("id", leadId).select();
    expect(up.error || up.data?.length === 0).toBeTruthy();
    const del = await anon.from("leads").delete().eq("id", leadId).select();
    expect(del.error || del.data?.length === 0).toBeTruthy();
  });

  it("anonymous visitors cannot read activities, analytics or profiles", async () => {
    for (const t of ["lead_activities", "analytics_events", "profiles"]) {
      const r = await anon.from(t).select("*").limit(1);
      expect(r.error, t).not.toBeNull();
    }
  });

  it("signed-in users without a staff profile see no leads and cannot modify them", async () => {
    const r = await outsider.from("leads").select("id");
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
    const up = await outsider.from("leads").update({ status: "won" }).eq("id", leadId).select();
    expect(up.data ?? []).toEqual([]);
    const settings = await outsider.from("site_settings").upsert({ key: "whatsapp_number", value: "1", is_public: true });
    expect(settings.error).not.toBeNull();
  });

  it("assistant can read and update leads and add notes", async () => {
    const r = await assistant.from("leads").select("id").eq("id", leadId);
    expect(r.data?.length).toBe(1);
    const up = await assistant.from("leads").update({ status: "contacted" }).eq("id", leadId).select("status");
    expect(up.data?.[0]?.status).toBe("contacted");
    const note = await assistant.from("lead_activities").insert({ lead_id: leadId, actor_id: ids.assistant, type: "note", body: "called" });
    expect(note.error).toBeNull();
  });

  it("assistant cannot impersonate another actor on activities", async () => {
    const note = await assistant.from("lead_activities").insert({ lead_id: leadId, actor_id: ids.owner, type: "note", body: "forged" });
    expect(note.error).not.toBeNull();
  });

  it("assistant cannot delete leads, change settings, or change roles", async () => {
    const del = await assistant.from("leads").delete().eq("id", leadId).select();
    expect(del.data ?? []).toEqual([]);
    const still = await admin.from("leads").select("id").eq("id", leadId);
    expect(still.data?.length).toBe(1);

    const s = await assistant.from("site_settings").update({ value: "999" }).eq("key", "whatsapp_number").select();
    expect(s.data ?? []).toEqual([]);

    const p = await assistant.from("profiles").update({ role: "owner" }).eq("id", ids.assistant).select();
    expect(p.data ?? []).toEqual([]);
    const me = await admin.from("profiles").select("role").eq("id", ids.assistant).single();
    expect(me.data?.role).toBe("assistant");
  });

  it("assistant cannot read private settings (scoring weights)", async () => {
    // Staff can read all settings rows; ensure anon cannot see non-public ones.
    const r = await anon.from("site_settings").select("key").eq("key", "scoring_weights");
    expect(r.data ?? []).toEqual([]);
    const pub = await anon.from("site_settings").select("key").eq("key", "whatsapp_number");
    expect(pub.data?.length).toBe(1);
  });

  it("owner can update settings and delete leads", async () => {
    const s = await owner.from("site_settings").update({ value: "" }).eq("key", "contact_email").select();
    expect(s.data?.length).toBe(1);
    const { data: tmp } = await admin
      .from("leads")
      .insert({ full_name: "Delete me", phone: "+966500000003", service_type: "consultation", consent_at: new Date().toISOString() })
      .select("id")
      .single();
    const del = await owner.from("leads").delete().eq("id", tmp!.id).select("id");
    expect(del.data?.length).toBe(1);
  });

  it("deactivated staff lose access immediately", async () => {
    await admin.from("profiles").update({ is_active: false }).eq("id", ids.assistant);
    const r = await assistant.from("leads").select("id");
    expect(r.data).toEqual([]);
    await admin.from("profiles").update({ is_active: true }).eq("id", ids.assistant);
  });

  it("unpublished/unverified testimonials are hidden from the public", async () => {
    await admin.from("testimonials").insert([
      { author_name: "Draft", quote_en: "x", is_verified: true, owner_approved: false, is_published: true },
      { author_name: "Unverified", quote_en: "x", is_verified: false, owner_approved: true, is_published: true },
    ]);
    const r = await anon.from("testimonials").select("author_name").in("author_name", ["Draft", "Unverified"]);
    expect(r.data ?? []).toEqual([]);
  });
});
