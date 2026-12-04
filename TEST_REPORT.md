# Test report — Phase 1

Run date: 2 Dec 2026, in a cloud dev container, against a **local** Supabase stack
(Postgres + GoTrue + PostgREST via `supabase start`) and a production build (`next build && next start`).
Nothing here was run against a hosted Supabase project or a Vercel deployment.

## Results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| ESLint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Production build | `npm run build` | ✅ success (public pages ~149 kB first load JS) |
| Unit tests (validation, scoring, attribution, analytics PII filter, CSV injection, rate limiter, WhatsApp links, locale paths) | `npm test` | ✅ 43 / 43 |
| Database authorization (RLS) | `npm run test:rls` | ✅ 10 / 10 |
| Browser end-to-end (Chromium) | `npm run test:e2e` | ✅ 25 / 25 |
| DB-backed rate limit with production defaults | manual `curl` × 8 from one IP | ✅ 6 × `201`, then `429`, `429` |
| No lead data in server logs | grep of `next start` log after submissions | ✅ none found |

## What the end-to-end suite covers

- **Full journey:** `/links?utm_source=instagram…` → click service (tracked) → Business Growth page →
  5-step form (Arabic) → submit → thank-you page → row in `leads` with `source=instagram`, UTM campaign,
  score ≥ 75 / High Priority, consent timestamp → assistant logs in → finds lead by phone → WhatsApp link
  correct → sets status *Contacted* + follow-up → adds note → timeline shows created / status_change /
  follow_up_set / note → DB reflects `last_contacted_at`.
- **Analytics:** all 8 event types recorded in `analytics_events` during the journey; stored events contain
  no name, phone or email; no events (first-party, GA, Meta) fire before consent; accepting consent starts
  `cta_click` (with `link_id`) and `service_view`.
- **Duplicates:** same `submission_id` resubmitted → not stored; same phone + service within 24 h →
  not stored, logged as `duplicate_submission`.
- **Owner settings:** WhatsApp number saved, normalised to digits, and used by `/links`.
- **Responsive:** no horizontal scroll at 320 / 375 / 390 / 430 / 768 / 1280 px on 9 public pages in
  both Arabic and English (108 page/width checks).
- **RTL / language:** Arabic default `lang=ar dir=rtl`; switch to `/en/...` gives `ltr`; switching back works.
- **SEO:** unique titles, canonical and `hreflang` per landing page; admin returns `X-Robots-Tag: noindex`;
  `robots.txt` disallows `/admin`.
- **Forms:** Arabic validation messages, `aria-invalid`, progress blocked until valid; draft restored after reload.
- **Accessibility:** skip link is first focus stop with visible outline.
- **Mobile sticky CTA:** appears after scrolling, hides when the form is on screen.
- **Security:** `/admin/*` and CSV export redirect to login when signed out; assistant has no Settings link
  and is redirected from `/admin/settings`; cross-origin POST → 403; invalid payload → 422 with field
  codes only (submitted values never echoed); honeypot / too-fast submissions silently dropped; Supabase
  REST `leads` with anon key → 401/403; CSP, `X-Frame-Options: DENY`, `nosniff` present, `X-Powered-By` absent.

## RLS suite (`tests/rls`)

Anon cannot read/insert/update/delete leads or read activities, analytics or profiles · signed-in user with
no staff profile sees zero leads and cannot change settings · assistant can read/update leads and add own
notes, cannot forge another actor, cannot delete leads, change settings or promote itself · anon cannot read
private settings (scoring weights) · owner can change settings and delete leads · deactivated staff lose access
immediately · unverified/unapproved testimonials are hidden from the public.

## Not tested / limitations

- **Real devices and in-app browsers** (Instagram, TikTok WebViews, iOS Safari) — only desktop Chromium
  with mobile viewport sizes was used.
- **Hosted Supabase and Vercel** — not available; no preview deployment exists.
- **GA4 / Meta Pixel delivery** — IDs not configured; only consent gating and the first-party event store
  were verified. Script loading after consent was not tested against real IDs.
- **Screen-reader pass and colour-contrast audit tool** — not run; palette choices follow WCAG AA intent
  (gold text uses a darkened `#8A7044` on light backgrounds).
- **Email-based flows** (password reset, invites) — not implemented in Phase 1.
- **Load / performance budget** (Lighthouse) — not run.

## Re-running

```bash
npx supabase start && npx supabase db reset
node scripts/create-staff.mjs e2e-owner@example.test owner      # with STAFF_PASSWORD=E2E-owner-pass-123!
node scripts/create-staff.mjs e2e-assistant@example.test assistant  # with STAFF_PASSWORD=E2E-assistant-pass-123!
npm run build && LEAD_RATE_LIMIT_PER_HOUR=1000 LEAD_RATE_LIMIT_BURST=1000 npm start &
npm test && npm run test:rls && npm run test:e2e
```

(Load `.env.local` and the `TEST_SUPABASE_*` variables first; set `PW_CHROMIUM_PATH` if browsers are preinstalled.)

---

# Test report — Webinar funnel (4 Dec 2026)

Run in a cloud dev container. Docker images for the Supabase local stack could not be pulled there, so the
database was tested on **native PostgreSQL 16** with the real migrations plus a minimal auth stub
(`tests/sql/auth_stub.sql`, same `auth.uid()` semantics as Supabase). No hosted Supabase project, Resend
account or Vercel deployment was available to these tests.

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| ESLint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Production build | `npm run build` | ✅ `/webinar` 157 kB first load |
| Unit tests (all) | `npm test` | ✅ 80 / 80 (37 new: segmentation, prices, email normalisation, phone composition + mobile rules, server/client schemas, time zones incl. Egypt DST, email windows, retry, consent-gated offers, template escaping, featured webinar, signed links, cron secret, admin filters) |
| Database: constraints, RLS, column privileges | `npm run test:sql` | ✅ all assertions (anon reads public webinar fields only — never `meeting_url`/offers; no access to registrations/email log; outsider sees nothing; assistant reads + updates attendance only, cannot edit contact/consent, webinars or email log; owner manages; deactivated staff lose access; duplicate email, missing company, missing consent, non-E.164 phone, duplicate email kind all rejected; seed = 18:00 UTC = 9 PM Riyadh = 8 PM Cairo). Verified the suite fails when `meeting_url` is granted to anon. |
| Browser (Chrome, production build) | `npx playwright test tests/e2e/webinar.spec.ts` | ✅ 11 / 11 — AR RTL + EN LTR content, times, poster, no prices on page; form above the fold on 390×844; no horizontal scroll at 320–1280 px (AR+EN); validation messages; conditional company/team fields; WhatsApp toggle; dial code follows country; owner / manager (separate WhatsApp) / English beginner payloads; duplicate, server-error and closed states; admin requires sign-in; cross-origin 403; invalid 422 without echo |
| API without database | `curl` | ✅ 503 `not_configured` (no false success), honeypot silently accepted, cron 503 without `CRON_SECRET` |

Not tested here: the API → PostgREST → database path end to end (insert + CRM link), real email delivery,
Vercel Cron / pg_cron triggering, and admin pages signed in. Smoke-test these after setup (see `WEBINAR_SETUP.md`).
