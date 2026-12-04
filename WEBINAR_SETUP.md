# Webinar funnel — setup and operations

Public page: `/webinar` (Arabic) and `/en/webinar` (English). Admin: `/admin/webinars`.

## One-time setup (owner, ~10 minutes)

1. **Database** — Supabase → SQL Editor → paste `supabase/manual/webinar_migration.sql` → Run (once).
   Additive only: creates `webinars`, `webinar_registrations`, `webinar_emails`, widens two CHECK
   constraints on `leads` / `lead_activities`, and seeds the 19 Dec 2026 webinar (9 PM KSA / 8 PM Egypt,
   registration **open**, meeting URL empty). Existing leads and history are not touched.
2. **Email (Resend)** — resend.com → add and verify your sending domain (DNS records) → create an API key.
   Vercel → Project → Settings → Environment Variables (all environments):

   | Variable | Example | Notes |
   | --- | --- | --- |
   | `RESEND_API_KEY` | `re_…` | server only |
   | `EMAIL_FROM` | `Mazen Ibrahim <webinar@yourdomain.com>` | domain must be verified in Resend |
   | `EMAIL_REPLY_TO` | `you@yourdomain.com` | optional |
   | `CRON_SECRET` | `openssl rand -hex 32` | server only; protects the scheduler endpoint |

   Redeploy after adding variables.
3. **Scheduler** — Supabase → SQL Editor → open `supabase/manual/webinar_email_scheduler.sql`, replace
   `REPLACE_WITH_CRON_SECRET` with the same `CRON_SECRET`, Run. This calls the email endpoint every 5 minutes
   (needed for the 24-hour and 1-hour reminders). Vercel Cron also calls it daily as a backstop.
4. **Meeting link** — Admin → Webinars → the webinar → *Edit webinar* → paste the Zoom URL → Save.
   Until then: confirmations go out without a link, reminders are held, and the admin shows a red warning.
5. **Check** — on the webinar page in Admin, the green banner confirms key + verified domain + scheduler.
   Use *Test email to yourself* to see each template in your inbox.

## How it works

- **Registration** → `POST /api/webinar/register`: validation (server + browser), E.164 phones with
  mobile checks for GCC/Egypt codes, honeypot + timing + same-origin + rate limits (8/10 min per instance,
  10/hour per IP hash in the DB), idempotent `submission_id`, one registration per webinar per normalised
  email (Gmail dots/+tags ignored).
- **CRM** — each registration is linked to a lead: an existing lead with the same email/WhatsApp is reused
  (only a timeline entry is added); otherwise a new lead is created with service “Webinar”. Failed links
  are repaired automatically by the scheduler.
- **Segmentation** — Business owner → Corporate (Corporate Annual Program, high priority); Sales manager →
  Manager (Corporate or Individual after qualification, medium); Sales professional / Freelancer /
  Aspiring → Individual (Individual Annual Program).
- **Emails** — confirmation (instant), reminder 24 h before, reminder 1 h before, post-webinar follow-up
  (only when the owner ticks it). Each kind is sent at most once per person (database-enforced) and retried
  up to 3 times on temporary errors. Arabic or English by the language the person registered in.
- **Offers** — never on the public page. The follow-up includes the program offer only when the owner ticks
  *Include the paid program offer* **and** the person gave marketing consent; it carries a one-click
  unsubscribe. Prices: USD primary (Corporate 1,600 / Individual 480 per year); Saudi residents see SAR
  (5,990 / 1,800). Editable per webinar.
- **New webinars** — Admin → Webinars → New webinar. `/webinar` always shows the next open webinar.

## Not included

- Bounce/delivery webhooks from Resend: “Sent” means accepted by the provider, not delivered to the inbox.
- WhatsApp messages are not sent automatically (consent covers them; use click-to-WhatsApp in Admin).
- Poster upload: paste an https image URL (or keep the shipped poster).
