import { saveWebinar } from "@/app/admin/(app)/webinars/actions";
import { readOfferConfig } from "@/lib/webinar/segment";
import { isoToZoned } from "@/lib/webinar/time";
import type { AdminWebinar } from "@/lib/admin/webinars";

const inp = "mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3";
const lbl = "text-sm font-semibold text-ink";

function F({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className={lbl}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** Create / edit form for a webinar (owner only). Date and time are entered in Saudi time. */
export function WebinarForm({ w }: { w?: AdminWebinar }) {
  const z = w ? isoToZoned(w.starts_at, w.timezone || "Asia/Riyadh") : { date: "", time: "21:00" };
  const offers = readOfferConfig(w?.offer_config);
  return (
    <form action={saveWebinar} className="grid gap-5">
      {w && <input type="hidden" name="id" value={w.id} />}

      <div className="grid gap-4 md:grid-cols-2">
        <F label="Title (Arabic)"><input name="title_ar" required maxLength={200} defaultValue={w?.title_ar} dir="rtl" className={inp} /></F>
        <F label="Title (English)"><input name="title_en" required maxLength={200} defaultValue={w?.title_en} className={inp} /></F>
        <F label="Subtitle (Arabic)"><input name="subtitle_ar" maxLength={300} defaultValue={w?.subtitle_ar ?? ""} dir="rtl" className={inp} /></F>
        <F label="Subtitle (English)"><input name="subtitle_en" maxLength={300} defaultValue={w?.subtitle_en ?? ""} className={inp} /></F>
        <F label="Description (Arabic)"><textarea name="description_ar" rows={3} maxLength={4000} defaultValue={w?.description_ar ?? ""} dir="rtl" className={`${inp} py-2`} /></F>
        <F label="Description (English)"><textarea name="description_en" rows={3} maxLength={4000} defaultValue={w?.description_en ?? ""} className={`${inp} py-2`} /></F>
        <F label="Topics (Arabic)" hint="One per line (max 12)."><textarea name="topics_ar" rows={4} defaultValue={(w?.topics_ar || []).join("\n")} dir="rtl" className={`${inp} py-2`} /></F>
        <F label="Topics (English)" hint="One per line (max 12)."><textarea name="topics_en" rows={4} defaultValue={(w?.topics_en || []).join("\n")} className={`${inp} py-2`} /></F>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <F label="Date (Saudi time)"><input type="date" name="date" required defaultValue={z.date} className={inp} /></F>
        <F label="Start time (Saudi time)" hint="Egypt time is shown automatically on the page."><input type="time" name="time" required defaultValue={z.time} className={inp} /></F>
        <F label="Duration (minutes)"><input type="number" name="duration_minutes" min={15} max={480} required defaultValue={w?.duration_minutes ?? 90} className={inp} /></F>
        <F label="Registration status">
          <select name="registration_status" defaultValue={w?.registration_status ?? "draft"} className={inp}>
            <option value="draft">Draft (hidden)</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
        </F>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <F label="Meeting / attendance URL" hint="Zoom or other webinar link. Sent only to registrants by email — never shown on the public page.">
          <input type="url" name="meeting_url" maxLength={500} placeholder="https://zoom.us/j/…" defaultValue={w?.meeting_url ?? ""} className={inp} dir="ltr" />
        </F>
        <F label="Poster URL" hint="https:// image URL, or /webinar/… for a file shipped with the site.">
          <input name="poster_url" maxLength={500} defaultValue={w?.poster_url ?? ""} className={inp} dir="ltr" />
        </F>
        {!w && (
          <F label="Slug (optional)" hint="Internal identifier. Defaults to webinar-YYYY-MM-DD.">
            <input name="slug" maxLength={80} pattern="[a-z0-9][a-z0-9-]{2,79}" className={inp} dir="ltr" />
          </F>
        )}
      </div>

      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-sm font-bold text-navy">Post-webinar campaign</legend>
        <div className="grid gap-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="followup_enabled" defaultChecked={w?.followup_enabled ?? false} className="mt-1 size-4 accent-navy" />
            <span><b>Send the post-webinar follow-up email</b> (from 1 hour after the webinar ends, for 7 days). Goes to all registrants under their event consent.</span>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="offers_enabled" defaultChecked={w?.offers_enabled ?? false} className="mt-1 size-4 accent-navy" />
            <span><b>Include the paid program offer</b> in the follow-up — only for people who ticked marketing consent. Everyone else gets a thank-you without any offer.</span>
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <F label="Corporate · USD / year"><input type="number" name="corporate_usd" min={0} required defaultValue={offers.corporate.usd} className={inp} /></F>
          <F label="Corporate · SAR / year (KSA)"><input type="number" name="corporate_sar" min={0} required defaultValue={offers.corporate.sar} className={inp} /></F>
          <F label="Individual · USD / year"><input type="number" name="individual_usd" min={0} required defaultValue={offers.individual.usd} className={inp} /></F>
          <F label="Individual · SAR / year (KSA)"><input type="number" name="individual_sar" min={0} required defaultValue={offers.individual.sar} className={inp} /></F>
        </div>
        <p className="mt-2 text-xs text-muted">USD is the primary currency; registrants living in Saudi Arabia see the SAR price. Program details link to the existing Corporate Training and Academy pages.</p>
      </fieldset>

      <div><button className="min-h-11 rounded-lg bg-navy px-6 font-semibold text-white">{w ? "Save webinar" : "Create webinar"}</button></div>
    </form>
  );
}
