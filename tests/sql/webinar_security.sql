-- Database tests for the webinar migration: constraints, RLS and column privileges.
-- LOCAL ONLY. Run on a scratch database after tests/sql/auth_stub.sql and all migrations:
--   npm run test:sql   (see package.json; needs a local Postgres on $PGPORT)
-- Every check raises an exception on failure; the script stops at the first failure.
\set ON_ERROR_STOP 1
\set QUIET 1

-- ---------- fixtures (as superuser) ----------
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'owner@t.test'),
  ('22222222-2222-4222-8222-222222222222', 'assistant@t.test'),
  ('33333333-3333-4333-8333-333333333333', 'outsider@t.test');
insert into public.profiles (id, email, role) values
  ('11111111-1111-4111-8111-111111111111', 'owner@t.test', 'owner'),
  ('22222222-2222-4222-8222-222222222222', 'assistant@t.test', 'assistant');

insert into public.webinars (id, slug, title_ar, title_en, starts_at, registration_status, meeting_url)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'draft-test', 'مسودة', 'Draft', now() + interval '30 days', 'draft', 'https://zoom.us/j/secret');
update public.webinars set meeting_url = 'https://zoom.us/j/private' where slug = 'why-sales-drop-2026-12';

insert into public.webinar_registrations (id, webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
  professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', id, 'Test Person', 'p@x.com', 'p@x.com', '+966501234567', '+966501234567', 'SA',
  'sales_professional', 'AE', 'technology', 'individual', 'individual_annual', true, now()
from public.webinars where slug = 'why-sales-drop-2026-12';

do $$ begin raise notice 'fixtures ok'; end $$;

-- ---------- constraints ----------
do $$
declare w uuid := (select id from public.webinars where slug = 'why-sales-drop-2026-12');
begin
  -- seed time: 9 PM Riyadh = 18:00 UTC = 8 PM Cairo
  if (select starts_at from public.webinars where id = w) <> timestamptz '2026-12-19 18:00:00+00' then raise exception 'seed time wrong'; end if;
  if to_char((select starts_at from public.webinars where id = w) at time zone 'Africa/Cairo', 'HH24:MI') <> '20:00' then raise exception 'Cairo time wrong'; end if;

  -- duplicate normalised email for the same webinar is rejected
  begin
    insert into public.webinar_registrations (webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
      professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
    values (w, 'Dup', 'P@X.com', 'p@x.com', '+966501234568', '+966501234568', 'SA', 'freelancer', 'x', 'other', 'individual', 'individual_annual', true, now());
    raise exception 'FAIL: duplicate email accepted';
  exception when unique_violation then null; end;

  -- owners/managers must have company + team size
  begin
    insert into public.webinar_registrations (webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
      professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
    values (w, 'Owner', 'o@x.com', 'o@x.com', '+966501234569', '+966501234569', 'SA', 'business_owner', 'CEO', 'retail', 'corporate', 'corporate_annual', true, now());
    raise exception 'FAIL: owner without company accepted';
  exception when check_violation then null; end;

  -- event consent is mandatory
  begin
    insert into public.webinar_registrations (webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
      professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
    values (w, 'NoConsent', 'n@x.com', 'n@x.com', '+966501234570', '+966501234570', 'SA', 'freelancer', 'x', 'other', 'individual', 'individual_annual', false, now());
    raise exception 'FAIL: registration without event consent accepted';
  exception when check_violation then null; end;

  -- invalid phone rejected
  begin
    insert into public.webinar_registrations (webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
      professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
    values (w, 'BadPhone', 'b@x.com', 'b@x.com', '0501234567', '0501234567', 'SA', 'freelancer', 'x', 'other', 'individual', 'individual_annual', true, now());
    raise exception 'FAIL: non-E.164 phone accepted';
  exception when check_violation then null; end;

  -- one email of each kind per registration
  insert into public.webinar_emails (webinar_id, registration_id, kind, status) values (w, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'confirmation', 'sent');
  begin
    insert into public.webinar_emails (webinar_id, registration_id, kind) values (w, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'confirmation');
    raise exception 'FAIL: duplicate confirmation email row accepted';
  exception when unique_violation then null; end;

  -- meeting URL must be https
  begin
    update public.webinars set meeting_url = 'javascript:alert(1)' where id = w;
    raise exception 'FAIL: non-https meeting URL accepted';
  exception when check_violation then null; end;

  -- existing CRM accepts webinar leads and new activity types; old values still valid
  insert into public.leads (full_name, phone, service_type, consent_at) values ('Webinar lead', '+966501234599', 'webinar', now());
  insert into public.leads (full_name, phone, service_type, consent_at) values ('Old lead', '+966501234598', 'consultation', now());
  insert into public.lead_activities (lead_id, type) select id, 'webinar_registration' from public.leads where phone = '+966501234599';
  raise notice 'constraints ok';
end $$;

-- ---------- anonymous visitors ----------
set role anon;
do $$
declare n int; t text;
begin
  select count(*) into n from public.webinars;
  if n <> 1 then raise exception 'FAIL: anon should see exactly 1 published webinar, saw %', n; end if;
  select title_ar into t from public.webinars where slug = 'why-sales-drop-2026-12';
  if t is null then raise exception 'FAIL: anon cannot read public webinar fields'; end if;

  begin perform meeting_url from public.webinars; raise exception 'FAIL: anon read meeting_url';
  exception when insufficient_privilege then null; end;
  begin perform offer_config from public.webinars; raise exception 'FAIL: anon read offer_config';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.webinar_registrations; raise exception 'FAIL: anon read registrations';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.webinar_emails; raise exception 'FAIL: anon read email log';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.webinar_registrations (webinar_id, full_name, email, email_normalized, phone, whatsapp, country,
      professional_category, job_title, industry, segment, recommended_program, consent_event, consent_event_at)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'x@x.com', 'x@x.com', '+966501234571', '+966501234571', 'SA', 'freelancer', 'x', 'other', 'individual', 'individual_annual', true, now());
    raise exception 'FAIL: anon inserted a registration';
  exception when insufficient_privilege then null; end;
  begin update public.webinars set title_en = 'hacked'; raise exception 'FAIL: anon updated webinars';
  exception when insufficient_privilege then null; end;
  raise notice 'anon ok';
end $$;
reset role;

-- ---------- signed-in user without a staff profile ----------
set role authenticated;
set request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333"}';
do $$
declare n int;
begin
  select count(*) into n from public.webinars; if n <> 0 then raise exception 'FAIL: outsider sees webinars'; end if;
  select count(*) into n from public.webinar_registrations; if n <> 0 then raise exception 'FAIL: outsider sees registrations'; end if;
  select count(*) into n from public.webinar_emails; if n <> 0 then raise exception 'FAIL: outsider sees email log'; end if;
  update public.webinar_registrations set attendance_status = 'attended';
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL: outsider updated attendance'; end if;
  raise notice 'outsider ok';
end $$;
reset role;

-- ---------- assistant ----------
set role authenticated;
set request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222"}';
do $$
declare n int; u text;
begin
  select count(*) into n from public.webinar_registrations; if n <> 1 then raise exception 'FAIL: assistant should read registrations'; end if;
  select count(*) into n from public.webinars; if n <> 2 then raise exception 'FAIL: assistant should read all webinars (incl. draft), saw %', n; end if;
  select meeting_url into u from public.webinars where slug = 'why-sales-drop-2026-12';
  if u is null then raise exception 'FAIL: staff should read meeting URL'; end if;
  select count(*) into n from public.webinar_emails; if n <> 1 then raise exception 'FAIL: assistant should read email log'; end if;

  update public.webinar_registrations set attendance_status = 'attended' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FAIL: assistant cannot update attendance'; end if;

  begin update public.webinar_registrations set email = 'evil@x.com'; raise exception 'FAIL: assistant changed contact data';
  exception when insufficient_privilege then null; end;
  begin update public.webinar_registrations set consent_marketing = true; raise exception 'FAIL: assistant changed consent';
  exception when insufficient_privilege then null; end;

  update public.webinars set title_en = 'x';
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL: assistant edited a webinar'; end if;
  begin
    insert into public.webinars (slug, title_ar, title_en, starts_at) values ('assistant-made', 'x', 'x', now());
    raise exception 'FAIL: assistant created a webinar';
  exception when insufficient_privilege then null; end;
  delete from public.webinar_registrations;
  get diagnostics n = row_count; if n <> 0 then raise exception 'FAIL: assistant deleted registrations'; end if;
  begin insert into public.webinar_emails (webinar_id, registration_id, kind)
    select webinar_id, id, 'reminder_1h' from public.webinar_registrations;
    raise exception 'FAIL: assistant wrote the email log';
  exception when insufficient_privilege then null; end;
  raise notice 'assistant ok';
end $$;
reset role;

-- ---------- owner ----------
set role authenticated;
set request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111"}';
do $$
declare n int;
begin
  update public.webinars set meeting_url = 'https://zoom.us/j/999' where slug = 'why-sales-drop-2026-12';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FAIL: owner cannot set meeting URL'; end if;
  insert into public.webinars (slug, title_ar, title_en, starts_at, registration_status) values ('owner-made', 'ع', 'E', now() + interval '60 days', 'draft');
  delete from public.webinar_registrations where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  get diagnostics n = row_count; if n <> 1 then raise exception 'FAIL: owner cannot delete a registration (data request)'; end if;
  raise notice 'owner ok';
end $$;
reset role;

-- deactivated staff lose access immediately
update public.profiles set is_active = false where id = '22222222-2222-4222-8222-222222222222';
set role authenticated;
set request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222"}';
do $$
declare n int;
begin
  select count(*) into n from public.webinars; if n <> 0 then raise exception 'FAIL: deactivated staff still sees webinars'; end if;
  raise notice 'deactivated ok';
end $$;
reset role;

do $$ begin raise notice 'ALL WEBINAR DB TESTS PASSED'; end $$;
