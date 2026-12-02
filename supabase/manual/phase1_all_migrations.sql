-- Combined Phase 1 schema for the Supabase SQL Editor.
-- Generated from supabase/migrations. Run once on an empty project.

-- ===== 20261202000001_init.sql =====
-- =====================================================================
-- Mazen Ibrahim platform — initial schema (Phase 1)
-- Non-destructive: creates objects only. Safe on an empty project.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles: staff accounts (owner / assistant). One row per auth user
-- that is allowed into the admin area. No row = no admin access.
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text,
  email text,
  role text not null default 'assistant' check (role in ('owner', 'assistant')),
  is_active boolean not null default true
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role helpers. SECURITY DEFINER so they can read profiles regardless
-- of the caller's RLS; they only ever return a boolean about auth.uid().
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and role in ('owner', 'assistant')
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and role = 'owner'
  );
$$;

revoke all on function public.is_staff() from public;
revoke all on function public.is_owner() from public;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_owner() to authenticated;

-- ---------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null,
  email text,
  phone text not null,
  country text,
  city text,
  company_name text,
  company_website text,
  industry text,
  role text,
  company_size text,
  sales_team_size text,
  years_in_business text,
  revenue_range text,
  budget_range text,
  decision_authority text,
  main_challenges jsonb not null default '[]'::jsonb,
  challenge_description text,
  service_type text not null check (service_type in (
    'business_growth', 'corporate_training', 'consultation', 'academy', 'real_estate', 'general'
  )),
  start_timeline text,
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  status text not null default 'new' check (status in (
    'new', 'contacted', 'qualified', 'not_qualified', 'meeting_scheduled',
    'meeting_completed', 'proposal_sent', 'negotiation', 'won', 'lost', 'follow_up'
  )),
  lead_score integer check (lead_score between 0 and 100),
  priority text check (priority in ('high', 'medium', 'review')),
  priority_override text check (priority_override in ('high', 'medium', 'review')),
  assigned_to uuid references public.profiles (id) on delete set null,
  next_follow_up timestamptz,
  last_contacted_at timestamptz,
  notes text,
  consent_at timestamptz not null,
  submission_id uuid unique,
  metadata jsonb not null default '{}'::jsonb
);

create trigger leads_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

create index leads_created_at_idx on public.leads (created_at desc);
create index leads_status_idx on public.leads (status);
create index leads_service_type_idx on public.leads (service_type);
create index leads_source_idx on public.leads (source);
create index leads_phone_idx on public.leads (phone);
create index leads_email_lower_idx on public.leads (lower(email));
create index leads_next_follow_up_idx on public.leads (next_follow_up) where next_follow_up is not null;
create index leads_score_idx on public.leads (lead_score desc);
create index leads_assigned_to_idx on public.leads (assigned_to);
create index leads_ip_hash_idx on public.leads ((metadata ->> 'ip_hash'), created_at);

-- ---------------------------------------------------------------------
-- lead_activities: timeline of notes, status changes, contacts
-- ---------------------------------------------------------------------
create table public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in (
    'created', 'note', 'status_change', 'contact', 'follow_up_set',
    'assignment', 'priority_override', 'duplicate_submission', 'export', 'system'
  )),
  body text,
  data jsonb not null default '{}'::jsonb
);

create index lead_activities_lead_idx on public.lead_activities (lead_id, created_at desc);

-- ---------------------------------------------------------------------
-- services: availability + optional approved price per service
-- ---------------------------------------------------------------------
create table public.services (
  key text primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name_ar text not null,
  name_en text not null,
  description_ar text,
  description_en text,
  is_active boolean not null default true,
  price_ar text,
  price_en text,
  price_approved boolean not null default false,
  sort_order integer not null default 0
);

create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- products: academy catalogue (Phase 2 ready). No payments in Phase 1.
-- ---------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text unique not null,
  category text not null,
  title_ar text not null,
  title_en text not null,
  description_ar text,
  description_en text,
  audience_ar text,
  audience_en text,
  outcomes_ar jsonb not null default '[]'::jsonb,
  outcomes_en jsonb not null default '[]'::jsonb,
  image_url text,
  price_label text,
  price_approved boolean not null default false,
  availability text not null default 'interest' check (availability in ('interest', 'coming_soon', 'available')),
  is_published boolean not null default false,
  sort_order integer not null default 0
);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- site_settings: key/value configuration editable by the owner.
-- Never store secrets here (they live in server environment variables).
-- ---------------------------------------------------------------------
create table public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- case_studies & testimonials: only approved + published rows are public
-- ---------------------------------------------------------------------
create table public.case_studies (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title_ar text,
  title_en text,
  business_context text,
  initial_challenge text,
  diagnosis text,
  actions_implemented text,
  measured_results text,
  measurement_period text,
  limitations text,
  client_display_name text,
  client_logo_url text,
  is_verified boolean not null default false,
  owner_approved boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0
);

create trigger case_studies_updated_at before update on public.case_studies
  for each row execute function public.set_updated_at();

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  kind text not null default 'written' check (kind in ('written', 'video')),
  author_name text not null,
  author_title text,
  company text,
  quote_ar text,
  quote_en text,
  video_url text,
  photo_url text,
  is_verified boolean not null default false,
  owner_approved boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0
);

create trigger testimonials_updated_at before update on public.testimonials
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- analytics_events: first-party, PII-free event log
-- ---------------------------------------------------------------------
create table public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event_name text not null check (event_name in (
    'page_view', 'service_view', 'cta_click', 'form_start', 'form_step_completed',
    'generate_lead', 'whatsapp_click', 'application_submitted'
  )),
  path text,
  service_type text,
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  lang text,
  props jsonb not null default '{}'::jsonb
);

create index analytics_events_created_idx on public.analytics_events (created_at desc);
create index analytics_events_name_idx on public.analytics_events (event_name, created_at desc);

-- =====================================================================
-- Row Level Security
-- Anonymous visitors get NO access to leads, activities or analytics.
-- Public inserts go through validated server endpoints using the
-- service-role key (which bypasses RLS) — never from the browser.
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_activities enable row level security;
alter table public.services enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
alter table public.case_studies enable row level security;
alter table public.testimonials enable row level security;
alter table public.analytics_events enable row level security;

-- profiles
create policy "profiles: staff read" on public.profiles
  for select to authenticated using (public.is_staff() or id = auth.uid());
create policy "profiles: owner update" on public.profiles
  for update to authenticated using (public.is_owner()) with check (public.is_owner());

-- leads
create policy "leads: staff read" on public.leads
  for select to authenticated using (public.is_staff());
create policy "leads: staff update" on public.leads
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "leads: owner delete" on public.leads
  for delete to authenticated using (public.is_owner());

-- lead_activities
create policy "activities: staff read" on public.lead_activities
  for select to authenticated using (public.is_staff());
create policy "activities: staff insert" on public.lead_activities
  for insert to authenticated with check (public.is_staff() and actor_id = auth.uid());

-- services
create policy "services: public read active" on public.services
  for select to anon, authenticated using (is_active or public.is_staff());
create policy "services: owner write" on public.services
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- products
create policy "products: public read published" on public.products
  for select to anon, authenticated using (is_published or public.is_staff());
create policy "products: owner write" on public.products
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- site_settings
create policy "settings: public read public keys" on public.site_settings
  for select to anon, authenticated using (is_public or public.is_staff());
create policy "settings: owner write" on public.site_settings
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- case studies / testimonials: public only when verified + approved + published
create policy "case_studies: public read approved" on public.case_studies
  for select to anon, authenticated
  using ((is_verified and owner_approved and is_published) or public.is_staff());
create policy "case_studies: owner write" on public.case_studies
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "testimonials: public read approved" on public.testimonials
  for select to anon, authenticated
  using ((is_verified and owner_approved and is_published) or public.is_staff());
create policy "testimonials: owner write" on public.testimonials
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- analytics_events: staff read only
create policy "analytics: staff read" on public.analytics_events
  for select to authenticated using (public.is_staff());

-- Defence in depth: strip table privileges from anon on private tables.
revoke all on public.leads from anon;
revoke all on public.lead_activities from anon;
revoke all on public.analytics_events from anon;
revoke all on public.profiles from anon;
revoke insert, update, delete on public.services, public.products, public.site_settings,
  public.case_studies, public.testimonials from anon;

-- ===== 20261202000002_defaults.sql =====
-- Default reference data. Idempotent: never overwrites edited values.

insert into public.services (key, name_ar, name_en, sort_order) values
  ('business_growth',    'تطوير الأعمال وبناء أنظمة المبيعات', 'Business Growth & Sales Systems', 1),
  ('corporate_training', 'البرنامج السنوي لتطوير المبيعات للشركات', 'Annual Sales Development Program', 2),
  ('consultation',       'جلسات استشارية فردية', '1:1 Business Consultations', 3),
  ('academy',            'أكاديمية وأدوات المبيعات', 'Sales Academy & Toolkit', 4),
  ('real_estate',        'استشارات عقارية', 'Real Estate Consultations', 5)
on conflict (key) do nothing;

-- Placeholders are empty strings: the site hides anything not configured.
insert into public.site_settings (key, value, is_public) values
  ('whatsapp_number',      '""'::jsonb, true),   -- international format, digits only, e.g. 9665XXXXXXXX
  ('contact_email',        '""'::jsonb, true),
  ('profile_photo_url',    '""'::jsonb, true),
  ('about_photo_url',      '""'::jsonb, true),
  ('social_links',         '{"instagram":"","tiktok":"","linkedin":"","youtube":"","facebook":"","x":""}'::jsonb, true),
  ('ga4_measurement_id',   '""'::jsonb, true),
  ('meta_pixel_id',        '""'::jsonb, true),
  ('show_prices',          'false'::jsonb, true),
  ('response_time_text',   '{"ar":"","en":""}'::jsonb, true),
  ('legal_pages_approved', 'false'::jsonb, true),
  ('scoring_weights',      '{"authority":25,"need":25,"budget":20,"size":15,"timeline":15}'::jsonb, false)
on conflict (key) do nothing;

-- ===== 20261202000003_explicit_grants.sql =====
-- Explicit table privileges. Newer Supabase projects may not grant Data API
-- access to new tables by default; RLS policies still decide which ROWS each
-- role sees. Idempotent.

grant usage on schema public to anon, authenticated, service_role;

-- Server-side endpoints (service role / secret key) — bypasses RLS by design.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Signed-in users: RLS restricts this to active staff (owner/assistant).
grant select, update, delete on public.leads to authenticated;
grant select, insert on public.lead_activities to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.analytics_events to authenticated;
grant select, insert, update, delete on public.services, public.products, public.site_settings,
  public.case_studies, public.testimonials to authenticated;

-- Anonymous visitors: read-only, and RLS limits rows to public/published content.
grant select on public.services, public.products, public.site_settings,
  public.case_studies, public.testimonials to anon;

-- Anonymous visitors never touch private tables.
revoke all on public.leads, public.lead_activities, public.analytics_events, public.profiles from anon;
-- Signed-in users never insert leads directly (only the validated server endpoint does).
revoke insert on public.leads from authenticated;

