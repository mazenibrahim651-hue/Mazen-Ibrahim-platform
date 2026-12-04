-- Same as supabase/migrations/20261204000001_webinars.sql — paste into Supabase SQL Editor and Run ONCE.

-- =====================================================================
-- Webinar funnel (Phase 1.1)
-- Additive and non-destructive: new tables, widened CHECK constraints,
-- one seeded webinar. Existing leads and activity history are untouched.
-- Safe to run once on top of 20261202000001..3.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Existing CRM: allow webinar leads and webinar activity types.
--    (Constraints are widened, never narrowed: every existing row stays valid.)
-- ---------------------------------------------------------------------
alter table public.leads drop constraint if exists leads_service_type_check;
alter table public.leads add constraint leads_service_type_check check (service_type in (
  'business_growth', 'corporate_training', 'consultation', 'academy', 'real_estate', 'general', 'webinar'
));

alter table public.lead_activities drop constraint if exists lead_activities_type_check;
alter table public.lead_activities add constraint lead_activities_type_check check (type in (
  'created', 'note', 'status_change', 'contact', 'follow_up_set',
  'assignment', 'priority_override', 'duplicate_submission', 'export', 'system',
  'webinar_registration', 'webinar_attendance', 'email'
));

-- ---------------------------------------------------------------------
-- 2. webinars: one row per event, managed by the owner.
--    starts_at is an absolute instant (timestamptz); `timezone` is the zone
--    the owner thinks in (Asia/Riyadh) and is used for display and editing.
-- ---------------------------------------------------------------------
create table public.webinars (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  title_ar text not null check (length(title_ar) between 1 and 200),
  title_en text not null check (length(title_en) between 1 and 200),
  subtitle_ar text check (length(subtitle_ar) <= 300),
  subtitle_en text check (length(subtitle_en) <= 300),
  description_ar text check (length(description_ar) <= 4000),
  description_en text check (length(description_en) <= 4000),
  topics_ar jsonb not null default '[]'::jsonb check (jsonb_typeof(topics_ar) = 'array'),
  topics_en jsonb not null default '[]'::jsonb check (jsonb_typeof(topics_en) = 'array'),
  poster_url text check (poster_url is null or poster_url ~ '^(https://|/)[^\s]+$'),
  starts_at timestamptz not null,
  timezone text not null default 'Asia/Riyadh',
  duration_minutes integer not null default 90 check (duration_minutes between 15 and 480),
  -- Private: never exposed to anonymous visitors (see column grants below).
  meeting_url text check (meeting_url is null or meeting_url ~ '^https://[^\s]+$'),
  registration_status text not null default 'draft' check (registration_status in ('draft', 'open', 'closed')),
  -- Post-webinar campaign controls (owner switches; both off by default).
  followup_enabled boolean not null default false,
  offers_enabled boolean not null default false,
  offer_config jsonb not null default
    '{"corporate":{"usd":1600,"sar":5990},"individual":{"usd":480,"sar":1800}}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null
);

create trigger webinars_updated_at before update on public.webinars
  for each row execute function public.set_updated_at();
create index webinars_starts_at_idx on public.webinars (starts_at);

-- ---------------------------------------------------------------------
-- 3. webinar_registrations: one row per person per webinar, linked to the
--    CRM lead (existing lead reused when the email/phone is already known).
-- ---------------------------------------------------------------------
create table public.webinar_registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  webinar_id uuid not null references public.webinars (id) on delete restrict,
  lead_id uuid references public.leads (id) on delete set null,
  full_name text not null check (length(full_name) between 1 and 120),
  email text not null check (length(email) <= 254),
  email_normalized text not null check (length(email_normalized) <= 254),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  whatsapp text not null check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  country text not null,
  professional_category text not null check (professional_category in (
    'business_owner', 'sales_manager', 'sales_professional', 'freelancer', 'aspiring'
  )),
  job_title text not null check (length(job_title) between 1 and 120),
  industry text not null,
  company_name text check (length(company_name) <= 160),
  team_size text check (team_size in ('none', '1-5', '6-15', '16-30', '31-50', '51+')),
  segment text not null check (segment in ('corporate', 'manager', 'individual')),
  recommended_program text not null check (recommended_program in (
    'corporate_annual', 'corporate_or_individual', 'individual_annual'
  )),
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  consent_event boolean not null check (consent_event),          -- required to register
  consent_event_at timestamptz not null,
  consent_marketing boolean not null default false,               -- optional, separate
  consent_marketing_at timestamptz,
  consent_version text,
  registration_status text not null default 'registered' check (registration_status in ('registered', 'cancelled')),
  attendance_status text not null default 'unknown' check (attendance_status in ('unknown', 'attended', 'no_show')),
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  submission_id uuid unique,
  metadata jsonb not null default '{}'::jsonb,
  -- Owners and managers must give company details (enforced in the API too).
  constraint webinar_reg_company_required check (
    professional_category not in ('business_owner', 'sales_manager')
    or (company_name is not null and length(btrim(company_name)) > 0 and team_size is not null)
  ),
  -- One registration per webinar per normalised email address.
  constraint webinar_reg_unique_email unique (webinar_id, email_normalized)
);

create trigger webinar_registrations_updated_at before update on public.webinar_registrations
  for each row execute function public.set_updated_at();
create index webinar_reg_webinar_idx on public.webinar_registrations (webinar_id, created_at desc);
create index webinar_reg_lead_idx on public.webinar_registrations (lead_id);
create index webinar_reg_phone_idx on public.webinar_registrations (phone);
create index webinar_reg_ip_idx on public.webinar_registrations ((metadata ->> 'ip_hash'), created_at);

-- ---------------------------------------------------------------------
-- 4. webinar_emails: delivery log. UNIQUE (registration_id, kind) is the
--    lock that makes every email kind go out at most once per person.
-- ---------------------------------------------------------------------
create table public.webinar_emails (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  webinar_id uuid not null references public.webinars (id) on delete cascade,
  registration_id uuid not null references public.webinar_registrations (id) on delete cascade,
  kind text not null check (kind in ('confirmation', 'reminder_24h', 'reminder_1h', 'follow_up')),
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 1,
  provider text,
  provider_message_id text,
  included_meeting_url boolean not null default false,
  included_offer boolean not null default false,
  error text,
  sent_at timestamptz,
  constraint webinar_emails_once unique (registration_id, kind)
);

create trigger webinar_emails_updated_at before update on public.webinar_emails
  for each row execute function public.set_updated_at();
create index webinar_emails_webinar_idx on public.webinar_emails (webinar_id, kind, status);

-- =====================================================================
-- Row Level Security
-- Public visitors never touch registrations or the email log. Registration
-- inserts happen only in the validated server endpoint (service role).
-- =====================================================================
alter table public.webinars enable row level security;
alter table public.webinar_registrations enable row level security;
alter table public.webinar_emails enable row level security;

-- webinars: visitors may read published (non-draft) events — public columns only.
create policy "webinars: public read published" on public.webinars
  for select to anon using (registration_status <> 'draft');
create policy "webinars: staff read" on public.webinars
  for select to authenticated using (public.is_staff());
create policy "webinars: owner write" on public.webinars
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- registrations: staff read + update (attendance / status); owner deletes.
create policy "webinar_reg: staff read" on public.webinar_registrations
  for select to authenticated using (public.is_staff());
create policy "webinar_reg: staff update" on public.webinar_registrations
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "webinar_reg: owner delete" on public.webinar_registrations
  for delete to authenticated using (public.is_owner());

-- email log: staff read only (writes come from the server).
create policy "webinar_emails: staff read" on public.webinar_emails
  for select to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------
-- Privileges (explicit; projects may grant defaults on new tables).
-- ---------------------------------------------------------------------
revoke all on public.webinars, public.webinar_registrations, public.webinar_emails from anon, authenticated;

grant all on public.webinars, public.webinar_registrations, public.webinar_emails to service_role;

-- Anonymous: column-level read of public webinar fields. meeting_url,
-- offer_config and campaign switches are NOT readable by anon.
grant select (
  id, slug, title_ar, title_en, subtitle_ar, subtitle_en, description_ar, description_en,
  topics_ar, topics_en, poster_url, starts_at, timezone, duration_minutes, registration_status
) on public.webinars to anon;

-- Signed-in staff (RLS limits rows to active owner/assistant).
grant select, insert, update, delete on public.webinars to authenticated;
grant select, delete on public.webinar_registrations to authenticated;
-- Staff may change only operational fields, never contact data or consent.
grant update (attendance_status, registration_status) on public.webinar_registrations to authenticated;
grant select on public.webinar_emails to authenticated;

-- ---------------------------------------------------------------------
-- 5. Seed: the 19 December 2026 webinar (9 PM Riyadh = 8 PM Cairo).
--    Meeting URL intentionally empty: the owner enters it in Admin.
-- ---------------------------------------------------------------------
insert into public.webinars (
  slug, title_ar, title_en, subtitle_ar, subtitle_en, description_ar, description_en,
  topics_ar, topics_en, poster_url, starts_at, timezone, duration_minutes, registration_status
) values (
  'why-sales-drop-2026-12',
  'ليه المبيعات بتقل؟',
  'Why Are Sales Dropping?',
  'المشكلة في السيلز ولا في الشركة؟',
  'Is the problem the sales team, or the company?',
  'ويبينار مباشر ومجاني لأصحاب الشركات ومديري ومحترفي المبيعات. هنشخّص سوا أسباب تراجع المبيعات، ونفرّق بين مشكلة في أداء الفريق ومشكلة في نظام الشركة نفسه.',
  'A free live webinar for business owners, sales managers and sales professionals. We diagnose why sales decline and separate team-performance problems from problems in the company''s own sales system.',
  '["تحديد نقاط الاختناق في رحلة البيع من أول عميل محتمل لحد الإغلاق.", "تحسين تأهيل العملاء، والاجتماعات البيعية، والعروض، والمتابعة.", "التعامل مع اعتراض السعر من غير ما تجري على الخصم.", "ربط التارجت ومؤشرات الأداء (KPIs) بنتائج المبيعات الفعلية."]'::jsonb,
  '["Identify sales bottlenecks throughout the sales journey.", "Improve qualification, sales meetings, proposals and follow-ups.", "Handle price objections without immediately offering discounts.", "Connect sales targets and KPIs to actual sales results."]'::jsonb,
  '/webinar/why-sales-drop-poster.png',
  timestamptz '2026-12-19 21:00:00 Asia/Riyadh',
  'Asia/Riyadh',
  90,
  'open'
) on conflict (slug) do nothing;
