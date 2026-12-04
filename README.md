# Mazen Ibrahim — Personal Brand & Lead Platform

Bilingual (Arabic default, RTL / English LTR) acquisition site and lead CRM for Mazen Ibrahim,
Business Growth Strategist & Sales System Builder.

**Status:** Phase 1 MVP complete on branch `phase-1-mvp`. Not yet deployed.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, RLS) ·
Zod · React Hook Form · Lucide · Vitest · Playwright. Designed for Vercel.

## What's in Phase 1

| Area | Routes / files |
| --- | --- |
| Instagram link hub | `/links` (5 service links, WhatsApp, socials, click tracking) |
| Landing pages | `/business-growth`, `/corporate-training`, `/consultation` (each with metadata, qualification form, sticky mobile CTA, tracking) |
| Supporting pages | `/`, `/about`, `/contact`, `/thank-you`, `/privacy` (draft), `/terms` (draft) |
| Light Phase-2 stubs | `/academy` (register interest, product catalogue from DB), `/real-estate` (qualification form) — so `/links` never 404s |
| English | Every public page at `/en/...` (middleware rewrite), with hreflang + canonical |
| Lead capture | `POST /api/leads` — Zod validation, honeypot, timing check, same-origin check, in-memory + DB rate limit, idempotent `submission_id`, 24h duplicate detection, scoring |
| Analytics | Consent-gated GA4 + Meta Pixel + first-party `analytics_events`; UTM/first-touch/last-touch attribution; PII allow-list |
| Admin | `/admin/login`, `/admin/dashboard`, `/admin/leads`, `/admin/leads/[id]`, `/admin/settings`, CSV + per-lead JSON export |
| Database | `supabase/migrations/*.sql` (12 tables, RLS, indexes, defaults) |
| Webinar funnel | `/webinar` + `/en/webinar`, `POST /api/webinar/register`, `/admin/webinars`, email scheduler `/api/cron/webinar-emails` — see `WEBINAR_SETUP.md` |

## Project layout

```
src/
  app/(site)/…          public pages (shared header/footer)
  app/links/            link hub (no header)
  app/admin/            login + protected CRM (route group (app))
  app/api/leads|events  server endpoints (service role, validated)
  components/forms/     multi-step LeadForm + accessible fields
  components/site/      design system, sections, consent, tracking
  lib/                  validation, scoring, attribution, analytics, settings, i18n, supabase clients
  middleware.ts         /en routing + admin session guard
supabase/migrations/    versioned SQL
tests/unit|rls|e2e      Vitest + Playwright
scripts/create-staff.mjs
```

## Run locally

```bash
npm install
cp .env.example .env.local          # fill in values
npx supabase start                   # local Postgres/Auth (Docker), prints keys
npx supabase db reset                # applies migrations
node scripts/create-staff.mjs you@example.com owner "Your Name"   # needs env vars
npm run dev
```

## Scripts

`npm run dev | build | start | lint | typecheck | test | test:rls | test:sql | test:e2e | staff:create`

See `DATABASE_SETUP.md`, `DEPLOYMENT.md` and `TEST_REPORT.md`.

## Content rules baked in

- No invented testimonials, clients, results or certifications. Proof sections render only rows that are
  `is_verified AND owner_approved AND is_published` (enforced by RLS too).
- No prices unless the owner enables "show prices" *and* approves a price per service.
- No response-time promise unless the owner sets one.
- Established methodologies (SPIN, Gap Selling, Challenger, MEDDPICC, BATNA, ZOPA) are labelled as such
  and credited; FOX / PASS / CARE are labelled "Program framework" (naming under review). D.E.A.L. is not published.
- Photos: clearly marked placeholders until the owner pastes real photo URLs in Settings.
