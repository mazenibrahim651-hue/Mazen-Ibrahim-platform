-- =====================================================================
-- Webinar email scheduler (run ONCE in Supabase → SQL Editor).
--
-- Calls the site's email endpoint every 5 minutes so the 24-hour and
-- 1-hour reminders and the follow-up go out on time. (Vercel Cron also
-- calls it once a day as a backstop; Vercel's Hobby plan cannot run
-- jobs more often than daily.)
--
-- Before running, replace:
--   REPLACE_WITH_CRON_SECRET  → the exact value of CRON_SECRET in Vercel
--   https://mazen-ibrahim.vercel.app → the live site URL, if different
--
-- The secret is stored in Supabase Vault (encrypted), not in the job text.
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Store / replace the secret.
select vault.create_secret('REPLACE_WITH_CRON_SECRET', 'webinar_cron_secret', 'Bearer token for /api/cron/webinar-emails')
where not exists (select 1 from vault.secrets where name = 'webinar_cron_secret');

-- (Re)create the job.
select cron.unschedule(jobid) from cron.job where jobname = 'webinar-emails';
select cron.schedule(
  'webinar-emails',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://mazen-ibrahim.vercel.app/api/cron/webinar-emails',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'webinar_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- Check: the job exists, and recent calls returned 200.
select jobname, schedule, active from cron.job where jobname = 'webinar-emails';
-- select status_code, created from net._http_response order by created desc limit 5;

-- To change the secret later:
--   select vault.update_secret((select id from vault.secrets where name = 'webinar_cron_secret'), 'NEW_SECRET');
-- To stop the scheduler:
--   select cron.unschedule('webinar-emails');
