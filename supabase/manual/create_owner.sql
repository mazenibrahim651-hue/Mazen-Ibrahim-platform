-- Run AFTER creating the user in Authentication → Users (with "Auto Confirm User").
-- Replace the email and name, then run in the SQL Editor.
insert into public.profiles (id, email, full_name, role)
select id, email, 'Mazen Ibrahim', 'owner'
from auth.users
where email = 'REPLACE_WITH_YOUR_EMAIL'
on conflict (id) do update set role = 'owner', is_active = true;

-- Check: should return one row with role = owner
select email, role, is_active from public.profiles;
