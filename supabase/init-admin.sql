-- ============================================================================
-- INITIAL ADMINISTRATOR SETUP
-- ============================================================================
-- 1. Go to Supabase Dashboard -> Authentication -> Users -> Add User
--    Create your admin account with a strong email & password (check Auto Confirm).
-- 2. Replace the email below with that exact email address and run this query
--    in the Supabase SQL Editor (running as postgres/owner).
-- ============================================================================

insert into public.admins (id, email, full_name, role, is_active)
select
  id,
  email,
  coalesce(raw_user_meta_data ->> 'full_name', 'Rivexta Director'),
  'super_admin',
  true
from auth.users
where lower(email) = lower('admin@rivexta.com')
on conflict (id) do update
set
  role = 'super_admin',
  is_active = true;
