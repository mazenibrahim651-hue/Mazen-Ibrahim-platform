# Database setup (Supabase)

## 1. Create the project

1. Create a Supabase project (choose a region close to KSA/Egypt, e.g. Frankfurt or Mumbai).
2. **Authentication → Providers → Email:** keep enabled. **Disable "Allow new users to sign up"**
   (Authentication → Settings). Staff accounts are created by the owner only.
3. Copy from **Project Settings → API Keys**: Project URL, the **publishable** key (`sb_publishable_…`) and a **secret** key (`sb_secret_…`).
   The legacy `anon` / `service_role` keys also work (see `.env.example`). The secret key goes only into Vercel's server environment, never into code, GitHub or chat.

## 2. Apply migrations

Migrations are additive and non-destructive (create-only + idempotent inserts).

```bash
npx supabase link --project-ref YOUR_REF
npx supabase db push            # applies supabase/migrations/*.sql
```

or, without the CLI, open **SQL Editor → New query**, paste the whole of
`supabase/manual/phase1_all_migrations.sql` and click **Run** (run it once). It contains, in order:

1. `20261202000001_init.sql` — tables, indexes, helper functions, RLS policies
2. `20261202000002_defaults.sql` — service rows and empty settings (placeholders)
3. `20261202000003_explicit_grants.sql` — explicit table privileges per role (RLS still filters rows)

Do **not** run `supabase db reset` against production: it wipes data.

## 3. Create staff

Owner (full access) and Assistant (leads, notes, follow-ups; no settings):

```bash
NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
  node scripts/create-staff.mjs owner@yourdomain.com owner "Mazen Ibrahim"
NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
  node scripts/create-staff.mjs assistant@yourdomain.com assistant "Assistant Name"
```

The script prints a temporary password for new users. Alternatively create the user in
**Authentication → Users** and run:

```sql
insert into public.profiles (id, email, full_name, role)
select id, email, 'Mazen Ibrahim', 'owner' from auth.users where email = 'owner@yourdomain.com';
```

Without a terminal: create the user in **Authentication → Users → Add user** (tick *Auto Confirm User*),
then run `supabase/manual/create_owner.sql` in the SQL Editor with your email filled in.

A user without an active `profiles` row cannot see any lead, even when signed in.

## 4. Tables

| Table | Purpose | Public (anon) access |
| --- | --- | --- |
| `profiles` | staff: role `owner`/`assistant`, `is_active` | none |
| `leads` | all applications (schema per brief + `years_in_business`, `priority`, `priority_override`, `last_contacted_at`, `submission_id`) | none (privileges revoked) |
| `lead_activities` | timeline: created, note, status_change, contact, follow_up_set, assignment, priority_override, duplicate_submission, export | none |
| `services` | availability + approved prices | read active rows |
| `products` | academy catalogue (Phase 2 ready) | read published rows |
| `site_settings` | WhatsApp, socials, photos, GA4/Pixel IDs, flags, scoring weights | read `is_public` rows only |
| `case_studies`, `testimonials` | verified social proof | read only verified + approved + published |
| `analytics_events` | first-party, PII-free events | none |

Lead status values (stored as snake_case): new, contacted, qualified, not_qualified, meeting_scheduled,
meeting_completed, proposal_sent, negotiation, won, lost, follow_up.

## 5. Security model

- Public lead creation happens only in `/api/leads` (server) with the service-role key after Zod validation.
  The browser never writes to Supabase directly.
- Admin pages use the signed-in user's session; RLS (`is_staff()`, `is_owner()`) enforces access in the
  database, and server actions check roles again.
- Assistants cannot delete leads, change settings or change roles (verified by `tests/rls`).
- Deactivating a profile (`is_active = false`) removes access immediately.

## 6. Photos

Upload real photos to a **public** Storage bucket (e.g. `public-assets`), copy the public URL and paste it
in **Admin → Settings → Profile photo URL**. Only `https://` URLs are accepted.

## 7. Data requests (export / deletion)

Owner: open the lead → **Data request** → *Export JSON* (logged as activity) or type `DELETE` →
*Delete permanently* (cascades to activities).
