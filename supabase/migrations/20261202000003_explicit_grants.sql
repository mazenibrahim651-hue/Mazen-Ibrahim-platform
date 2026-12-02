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
