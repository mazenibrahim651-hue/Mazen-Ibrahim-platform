import { createSessionClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/admin/auth";
import { DEFAULT_WEIGHTS } from "@/lib/scoring";
import { saveSettings, updateStaff } from "../actions";

export const metadata = { title: "Settings" };

const input = "mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3";

function Field({ name, label, value, placeholder, hint, type = "text" }: { name: string; label: string; value?: string; placeholder?: string; hint?: string; type?: string }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-semibold text-ink">{label}</label>
      <input id={name} name={name} type={type} defaultValue={value} placeholder={placeholder} className={input} dir="ltr" />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; e?: string }> }) {
  const owner = await requireOwner();
  const sp = await searchParams;
  const supabase = await createSessionClient();
  const [{ data: rows }, { data: services }, { data: staff }] = await Promise.all([
    supabase.from("site_settings").select("key, value"),
    supabase.from("services").select("*").order("sort_order"),
    supabase.from("profiles").select("id, full_name, email, role, is_active").order("created_at"),
  ]);
  const map = new Map((rows || []).map((r) => [r.key, r.value]));
  const str = (k: string) => (typeof map.get(k) === "string" ? (map.get(k) as string) : "");
  const social = (map.get("social_links") || {}) as Record<string, string>;
  const rt = (map.get("response_time_text") || {}) as { ar?: string; en?: string };
  const weights = { ...DEFAULT_WEIGHTS, ...((map.get("scoring_weights") || {}) as Record<string, number>) };

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-navy">Settings</h1>
      <p className="text-sm text-muted">Changes go live on the public site immediately. Leave a field empty to hide it.</p>
      {sp.saved && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Saved.</p>}
      {sp.e && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{sp.e}</p>}

      <form action={saveSettings} className="mt-6 grid gap-6">
        <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
          <h2 className="font-bold text-navy sm:col-span-2">Contact & profile</h2>
          <Field name="whatsapp_number" label="WhatsApp number" value={str("whatsapp_number")} placeholder="9665XXXXXXXX" hint="International format, digits only, with country code." />
          <Field name="contact_email" label="Contact email" value={str("contact_email")} type="email" />
          <Field name="profile_photo_url" label="Profile photo URL" value={str("profile_photo_url")} placeholder="https://…" hint="Use a real, unedited photo. Upload to Supabase Storage (public bucket) and paste the URL." />
          <Field name="about_photo_url" label="About page photo URL" value={str("about_photo_url")} placeholder="https://…" />
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
          <h2 className="font-bold text-navy sm:col-span-2">Social links</h2>
          {["instagram", "tiktok", "linkedin", "youtube", "facebook", "x"].map((k) => (
            <Field key={k} name={k} label={k === "x" ? "X (Twitter)" : k.charAt(0).toUpperCase() + k.slice(1)} value={social[k] || ""} placeholder="https://…" />
          ))}
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
          <h2 className="font-bold text-navy sm:col-span-2">Analytics</h2>
          <Field name="ga4_measurement_id" label="GA4 measurement ID" value={str("ga4_measurement_id")} placeholder="G-XXXXXXX" />
          <Field name="meta_pixel_id" label="Meta Pixel ID" value={str("meta_pixel_id")} placeholder="1234567890" />
          <p className="text-xs text-muted sm:col-span-2">Both load only after the visitor accepts analytics. No names, emails or phone numbers are ever sent.</p>
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-white p-5">
          <h2 className="font-bold text-navy">Services, availability & approved prices</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="show_prices" defaultChecked={map.get("show_prices") === true} className="size-4 accent-navy" />
            Show approved prices on the public site
          </label>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-muted uppercase">
                <tr><th className="py-2">Service</th><th>Active</th><th>Price (Arabic)</th><th>Price (English)</th><th>Approved</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(services || []).map((s) => (
                  <tr key={s.key}>
                    <td className="py-2 pe-3 font-medium text-ink">{s.name_en}</td>
                    <td><input type="checkbox" aria-label={`${s.name_en} active`} name={`svc_${s.key}_active`} defaultChecked={s.is_active} className="size-4 accent-navy" /></td>
                    <td className="pe-2"><input aria-label={`${s.name_en} price Arabic`} name={`svc_${s.key}_price_ar`} defaultValue={s.price_ar || ""} className="min-h-10 w-full rounded border border-line px-2" dir="rtl" /></td>
                    <td className="pe-2"><input aria-label={`${s.name_en} price English`} name={`svc_${s.key}_price_en`} defaultValue={s.price_en || ""} className="min-h-10 w-full rounded border border-line px-2" /></td>
                    <td><input type="checkbox" aria-label={`${s.name_en} price approved`} name={`svc_${s.key}_price_approved`} defaultChecked={s.price_approved} className="size-4 accent-navy" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
          <h2 className="font-bold text-navy sm:col-span-2">Messaging & legal</h2>
          <div>
            <label htmlFor="response_time_ar" className="text-sm font-semibold text-ink">Response-time promise (Arabic)</label>
            <input id="response_time_ar" name="response_time_ar" defaultValue={rt.ar || ""} className={input} dir="rtl" placeholder="اتركه فارغًا لعدم ذكر مدة" />
          </div>
          <div>
            <label htmlFor="response_time_en" className="text-sm font-semibold text-ink">Response-time promise (English)</label>
            <input id="response_time_en" name="response_time_en" defaultValue={rt.en || ""} className={input} placeholder="Leave empty to promise no timeframe" />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="legal_pages_approved" defaultChecked={map.get("legal_pages_approved") === true} className="size-4 accent-navy" />
            Privacy policy and terms have been legally reviewed and approved (removes the draft notice and allows indexing)
          </label>
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-white p-5">
          <h2 className="font-bold text-navy">Lead scoring weights</h2>
          <p className="text-xs text-muted">Applied to new business leads. Values are normalised to a 100-point total.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(["authority", "need", "budget", "size", "timeline"] as const).map((k) => (
              <div key={k}>
                <label htmlFor={`w_${k}`} className="text-sm font-semibold text-ink capitalize">{k}</label>
                <input id={`w_${k}`} name={`w_${k}`} type="number" min={0} max={100} defaultValue={weights[k]} className={input} />
              </div>
            ))}
          </div>
        </section>

        <div><button className="min-h-11 rounded-lg bg-navy px-6 font-semibold text-white">Save settings</button></div>
      </form>

      <section className="mt-10 rounded-xl border border-line bg-white p-5">
        <h2 className="font-bold text-navy">Staff</h2>
        <p className="mt-1 text-xs text-muted">Create staff logins in Supabase (Authentication → Users), then add a profile row as described in DATABASE_SETUP.md. Assistants can manage leads but not settings.</p>
        <ul className="mt-4 divide-y divide-line">
          {(staff || []).map((s) => (
            <li key={s.id} className="py-3">
              <form action={updateStaff} className="flex flex-wrap items-center gap-3 text-sm">
                <input type="hidden" name="id" value={s.id} />
                <span className="min-w-48 flex-1 font-medium text-ink">{s.full_name || s.email}</span>
                <label className="sr-only" htmlFor={`role-${s.id}`}>Role</label>
                <select id={`role-${s.id}`} name="role" defaultValue={s.role} disabled={s.id === owner.id} className="min-h-10 rounded border border-line px-2">
                  <option value="owner">Owner</option>
                  <option value="assistant">Assistant</option>
                </select>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" name="is_active" defaultChecked={s.is_active} disabled={s.id === owner.id} className="size-4 accent-navy" /> Active
                </label>
                {s.id !== owner.id && <button className="min-h-10 rounded border border-line px-3 font-semibold text-navy">Update</button>}
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
