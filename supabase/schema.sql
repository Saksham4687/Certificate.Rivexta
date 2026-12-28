-- ============================================================================
-- RIVEXTA TECHNOLOGIES LLP
-- Smart Certificate Generation & Verification Platform
-- Supabase PostgreSQL Schema, RLS Policies, Sequences, & Secure RPCs
-- ============================================================================

-- 1. Required extensions
create extension if not exists pgcrypto;

-- 2. Private schema for privileged helpers & internal sequence (NOT exposed via Data API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to postgres, service_role;

-- Sequence starts at 1010, strictly monotonic, never resets, never reuses revoked numbers
create sequence if not exists private.certificate_number_seq
  as bigint
  start with 1010
  increment by 1
  minvalue 1010
  no maxvalue
  no cycle;

revoke all on sequence private.certificate_number_seq from public, anon, authenticated;
grant usage, select on sequence private.certificate_number_seq to postgres, service_role;

-- 3. Admins table (linked to Supabase auth.users; authorization never trusts user_metadata)
create table if not exists public.admins (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Administrator',
  role text not null default 'admin' check (role in ('super_admin', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists admins_email_idx on public.admins (lower(email));
create index if not exists admins_active_idx on public.admins (is_active) where is_active = true;

-- Helper inside private schema (avoids exposing SECURITY DEFINER in public)
create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admins
    where id = (select auth.uid())
      and is_active = true
  );
$$;

revoke all on function private.is_active_admin() from public;
grant execute on function private.is_active_admin() to authenticated, service_role, postgres;

-- 4. Bulk generation batches
create table if not exists public.bulk_batches (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.admins (id) on delete set null,
  source_type text not null check (source_type in ('MANUAL', 'CSV', 'XLSX')),
  total_count integer not null default 0 check (total_count >= 0),
  success_count integer not null default 0 check (success_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  status text not null default 'PROCESSING' check (status in ('PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists bulk_batches_created_by_idx on public.bulk_batches (created_by);
create index if not exists bulk_batches_created_at_idx on public.bulk_batches (created_at desc);

-- 5. Certificates table
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_number bigint not null unique check (certificate_number >= 1000),
  verification_token text not null unique check (char_length(verification_token) >= 20),
  recipient_name text not null check (char_length(btrim(recipient_name)) > 0),
  course_topic text not null check (char_length(btrim(course_topic)) > 0),
  certificate_type text not null default 'OF ACHIEVEMENT',
  achievement_rank text not null check (achievement_rank in ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM')),
  issue_date date not null default current_date,
  description text not null,
  signatory_name text not null,
  signatory_designation text not null default 'Director',
  certificate_status text not null default 'VALID' check (certificate_status in ('VALID', 'REVOKED')),
  batch_id uuid references public.bulk_batches (id) on delete set null,
  created_by uuid references public.admins (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.admins (id) on delete set null,
  revocation_reason text
);

create index if not exists certificates_recipient_name_idx on public.certificates (lower(recipient_name));
create index if not exists certificates_course_topic_idx on public.certificates (lower(course_topic));
create index if not exists certificates_rank_idx on public.certificates (achievement_rank);
create index if not exists certificates_status_idx on public.certificates (certificate_status);
create index if not exists certificates_issue_date_idx on public.certificates (issue_date desc);
create index if not exists certificates_created_at_idx on public.certificates (created_at desc);
create index if not exists certificates_batch_id_idx on public.certificates (batch_id) where batch_id is not null;

-- 6. Append-only Audit Logs
create table if not exists public.certificate_audit_logs (
  id bigint generated always as identity primary key,
  certificate_id uuid references public.certificates (id) on delete restrict,
  action text not null check (action in ('GENERATED', 'BULK_GENERATED', 'REVOKED', 'UPDATED', 'SETTINGS_UPDATED')),
  performed_by uuid references public.admins (id) on delete set null,
  performed_by_email text,
  additional_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_certificate_id_idx on public.certificate_audit_logs (certificate_id);
create index if not exists audit_logs_created_at_idx on public.certificate_audit_logs (created_at desc);
create index if not exists audit_logs_action_idx on public.certificate_audit_logs (action);

-- 7. Company Settings (singleton row id = 1)
create table if not exists public.company_settings (
  id integer primary key check (id = 1),
  company_name text not null default 'Rivexta Technologies LLP',
  tagline text not null default 'Building Intelligence Solutions',
  website_url text not null default 'https://www.rivexta.com',
  contact_email text not null default 'contact@rivexta.com',
  logo_url text,
  default_signatory_name text not null default 'V. Borde',
  default_signatory_designation text not null default 'Director',
  default_certificate_type text not null default 'OF ACHIEVEMENT',
  default_description text not null default 'This certificate recognises the dedication, discipline and effort shown throughout the programme. The recipient took an active part at every stage, applied new knowledge to practical tasks and demonstrated a strong commitment to learning and teamwork. We appreciate this contribution and wish continued success in all future professional endeavours.',
  default_issue_date_mode text not null default 'today' check (default_issue_date_mode in ('today', 'custom')),
  custom_default_issue_date date,
  show_rank_badge boolean not null default true,
  show_watermark boolean not null default true,
  updated_by uuid references public.admins (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.company_settings (id)
values (1)
on conflict (id) do nothing;

-- 8. Updated_at trigger helper
create or replace function private.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_admins_updated_at on public.admins;
create trigger trg_admins_updated_at
  before update on public.admins
  for each row execute function private.set_updated_at();

drop trigger if exists trg_certificates_updated_at on public.certificates;
create trigger trg_certificates_updated_at
  before update on public.certificates
  for each row execute function private.set_updated_at();

drop trigger if exists trg_company_settings_updated_at on public.company_settings;
create trigger trg_company_settings_updated_at
  before update on public.company_settings
  for each row execute function private.set_updated_at();

-- 9. Enable Row Level Security on every exposed table
alter table public.admins enable row level security;
alter table public.bulk_batches enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_audit_logs enable row level security;
alter table public.company_settings enable row level security;

-- Lock down default table privileges explicitly
revoke all on table public.admins from anon;
revoke all on table public.bulk_batches from anon;
revoke all on table public.certificates from anon;
revoke all on table public.certificate_audit_logs from anon;
revoke all on table public.company_settings from anon;

grant select on table public.admins to authenticated;
grant select, insert, update on table public.bulk_batches to authenticated;
grant select, insert, update on table public.certificates to authenticated;
grant select, insert on table public.certificate_audit_logs to authenticated;
grant select, insert, update on table public.company_settings to authenticated;

-- Note: No DELETE policies or privileges are granted on certificates or audit logs.

-- Policies: public.admins
drop policy if exists "admins_select_active" on public.admins;
create policy "admins_select_active"
  on public.admins for select
  to authenticated
  using (private.is_active_admin());

-- Policies: public.bulk_batches
drop policy if exists "bulk_batches_admin_select" on public.bulk_batches;
create policy "bulk_batches_admin_select"
  on public.bulk_batches for select
  to authenticated
  using (private.is_active_admin());

drop policy if exists "bulk_batches_admin_insert" on public.bulk_batches;
create policy "bulk_batches_admin_insert"
  on public.bulk_batches for insert
  to authenticated
  with check (private.is_active_admin());

drop policy if exists "bulk_batches_admin_update" on public.bulk_batches;
create policy "bulk_batches_admin_update"
  on public.bulk_batches for update
  to authenticated
  using (private.is_active_admin())
  with check (private.is_active_admin());

-- Policies: public.certificates
drop policy if exists "certificates_admin_select" on public.certificates;
create policy "certificates_admin_select"
  on public.certificates for select
  to authenticated
  using (private.is_active_admin());

drop policy if exists "certificates_admin_insert" on public.certificates;
create policy "certificates_admin_insert"
  on public.certificates for insert
  to authenticated
  with check (private.is_active_admin());

drop policy if exists "certificates_admin_update" on public.certificates;
create policy "certificates_admin_update"
  on public.certificates for update
  to authenticated
  using (private.is_active_admin())
  with check (private.is_active_admin());

-- Policies: public.certificate_audit_logs
drop policy if exists "audit_logs_admin_select" on public.certificate_audit_logs;
create policy "audit_logs_admin_select"
  on public.certificate_audit_logs for select
  to authenticated
  using (private.is_active_admin());

drop policy if exists "audit_logs_admin_insert" on public.certificate_audit_logs;
create policy "audit_logs_admin_insert"
  on public.certificate_audit_logs for insert
  to authenticated
  with check (private.is_active_admin());

-- Policies: public.company_settings
drop policy if exists "company_settings_admin_select" on public.company_settings;
create policy "company_settings_admin_select"
  on public.company_settings for select
  to authenticated
  using (private.is_active_admin());

drop policy if exists "company_settings_admin_insert" on public.company_settings;
create policy "company_settings_admin_insert"
  on public.company_settings for insert
  to authenticated
  with check (private.is_active_admin());

drop policy if exists "company_settings_admin_update" on public.company_settings;
create policy "company_settings_admin_update"
  on public.company_settings for update
  to authenticated
  using (private.is_active_admin())
  with check (private.is_active_admin());

-- 10. Public Verification RPCs (minimal non-sensitive fields only)
create or replace function public.verify_certificate_by_token(p_token text)
returns table (
  certificate_number bigint,
  recipient_name text,
  course_topic text,
  certificate_type text,
  achievement_rank text,
  issue_date date,
  signatory_name text,
  signatory_designation text,
  certificate_status text,
  revoked_at timestamptz,
  company_name text,
  website_url text,
  contact_email text,
  logo_url text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    c.certificate_number,
    c.recipient_name,
    c.course_topic,
    c.certificate_type,
    c.achievement_rank,
    c.issue_date,
    c.signatory_name,
    c.signatory_designation,
    c.certificate_status,
    c.revoked_at,
    s.company_name,
    s.website_url,
    s.contact_email,
    s.logo_url
  from public.certificates c
  cross join public.company_settings s
  where s.id = 1
    and c.verification_token = p_token
    and char_length(p_token) >= 20
  limit 1;
$$;

create or replace function public.verify_certificate_by_number(p_number bigint)
returns table (
  certificate_number bigint,
  recipient_name text,
  course_topic text,
  certificate_type text,
  achievement_rank text,
  issue_date date,
  signatory_name text,
  signatory_designation text,
  certificate_status text,
  revoked_at timestamptz,
  company_name text,
  website_url text,
  contact_email text,
  logo_url text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    c.certificate_number,
    c.recipient_name,
    c.course_topic,
    c.certificate_type,
    c.achievement_rank,
    c.issue_date,
    c.signatory_name,
    c.signatory_designation,
    c.certificate_status,
    c.revoked_at,
    s.company_name,
    s.website_url,
    s.contact_email,
    s.logo_url
  from public.certificates c
  cross join public.company_settings s
  where s.id = 1
    and c.certificate_number = p_number
    and p_number >= 1000
  limit 1;
$$;

revoke all on function public.verify_certificate_by_token(text) from public;
grant execute on function public.verify_certificate_by_token(text) to anon, authenticated, service_role;

revoke all on function public.verify_certificate_by_number(bigint) from public;
grant execute on function public.verify_certificate_by_number(bigint) to anon, authenticated, service_role;

-- 11. Admin-only atomic certificate generation RPC
create or replace function public.issue_certificate(
  p_recipient_name text,
  p_course_topic text,
  p_achievement_rank text,
  p_issue_date date default current_date,
  p_description text default null,
  p_signatory_name text default null,
  p_signatory_designation text default null,
  p_certificate_type text default null,
  p_batch_id uuid default null,
  p_action text default 'GENERATED'
)
returns public.certificates
language plpgsql
security definer
set search_path = public, private, extensions, pg_temp
as $$
declare
  v_admin_id uuid;
  v_admin_email text;
  v_settings public.company_settings%rowtype;
  v_cert_number bigint;
  v_token text;
  v_cert public.certificates%rowtype;
begin
  -- Strictly enforce active admin
  select a.id, a.email
  into v_admin_id, v_admin_email
  from public.admins a
  where a.id = (select auth.uid())
    and a.is_active = true;

  if v_admin_id is null then
    raise exception 'Unauthorized: active administrator access required' using errcode = '42501';
  end if;

  if p_recipient_name is null or char_length(btrim(p_recipient_name)) = 0 then
    raise exception 'Recipient name is required' using errcode = '22023';
  end if;

  if p_course_topic is null or char_length(btrim(p_course_topic)) = 0 then
    raise exception 'Course/topic is required' using errcode = '22023';
  end if;

  if upper(p_achievement_rank) not in ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM') then
    raise exception 'Invalid achievement rank' using errcode = '22023';
  end if;

  select * into v_settings from public.company_settings where id = 1;

  -- Atomic sequential number starting at 1000
  v_cert_number := nextval('private.certificate_number_seq');

  -- Unpredictable 192-bit hex verification token (separate from certificate_number)
  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  insert into public.certificates (
    certificate_number,
    verification_token,
    recipient_name,
    course_topic,
    certificate_type,
    achievement_rank,
    issue_date,
    description,
    signatory_name,
    signatory_designation,
    certificate_status,
    batch_id,
    created_by
  ) values (
    v_cert_number,
    v_token,
    btrim(p_recipient_name),
    btrim(p_course_topic),
    coalesce(nullif(btrim(p_certificate_type), ''), v_settings.default_certificate_type, 'OF ACHIEVEMENT'),
    upper(btrim(p_achievement_rank)),
    coalesce(p_issue_date, current_date),
    coalesce(nullif(btrim(p_description), ''), v_settings.default_description),
    coalesce(nullif(btrim(p_signatory_name), ''), v_settings.default_signatory_name),
    coalesce(nullif(btrim(p_signatory_designation), ''), v_settings.default_signatory_designation, 'Director'),
    'VALID',
    p_batch_id,
    v_admin_id
  )
  returning * into v_cert;

  insert into public.certificate_audit_logs (
    certificate_id,
    action,
    performed_by,
    performed_by_email,
    additional_details
  ) values (
    v_cert.id,
    case when p_action = 'BULK_GENERATED' then 'BULK_GENERATED' else 'GENERATED' end,
    v_admin_id,
    v_admin_email,
    jsonb_build_object(
      'certificate_number', v_cert.certificate_number,
      'achievement_rank', v_cert.achievement_rank,
      'recipient_name', v_cert.recipient_name,
      'batch_id', p_batch_id
    )
  );

  return v_cert;
end;
$$;

revoke all on function public.issue_certificate(text, text, text, date, text, text, text, text, uuid, text) from public, anon;
grant execute on function public.issue_certificate(text, text, text, date, text, text, text, text, uuid, text) to authenticated, service_role;

-- 12. Admin-only atomic certificate revocation RPC
create or replace function public.revoke_certificate(
  p_certificate_id uuid,
  p_reason text default null
)
returns public.certificates
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_admin_id uuid;
  v_admin_email text;
  v_cert public.certificates%rowtype;
begin
  select a.id, a.email
  into v_admin_id, v_admin_email
  from public.admins a
  where a.id = (select auth.uid())
    and a.is_active = true;

  if v_admin_id is null then
    raise exception 'Unauthorized: active administrator access required' using errcode = '42501';
  end if;

  select * into v_cert
  from public.certificates
  where id = p_certificate_id
  for update;

  if v_cert.id is null then
    raise exception 'Certificate not found' using errcode = 'P0002';
  end if;

  if v_cert.certificate_status = 'REVOKED' then
    raise exception 'Certificate is already revoked' using errcode = '22023';
  end if;

  update public.certificates
  set
    certificate_status = 'REVOKED',
    revoked_at = now(),
    revoked_by = v_admin_id,
    revocation_reason = nullif(btrim(p_reason), '')
  where id = p_certificate_id
  returning * into v_cert;

  insert into public.certificate_audit_logs (
    certificate_id,
    action,
    performed_by,
    performed_by_email,
    additional_details
  ) values (
    v_cert.id,
    'REVOKED',
    v_admin_id,
    v_admin_email,
    jsonb_build_object(
      'certificate_number', v_cert.certificate_number,
      'reason', v_cert.revocation_reason,
      'revoked_at', v_cert.revoked_at
    )
  );

  return v_cert;
end;
$$;

revoke all on function public.revoke_certificate(uuid, text) from public, anon;
grant execute on function public.revoke_certificate(uuid, text) to authenticated, service_role;

-- 13. Admin-only dashboard stats RPC (single fast aggregate query)
create or replace function public.get_dashboard_stats()
returns table (
  total_certificates bigint,
  valid_certificates bigint,
  revoked_certificates bigint,
  generated_today bigint,
  bronze_count bigint,
  silver_count bigint,
  gold_count bigint,
  platinum_count bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not private.is_active_admin() then
    raise exception 'Unauthorized: active administrator access required' using errcode = '42501';
  end if;

  return query
  select
    count(*)::bigint as total_certificates,
    count(*) filter (where certificate_status = 'VALID')::bigint as valid_certificates,
    count(*) filter (where certificate_status = 'REVOKED')::bigint as revoked_certificates,
    count(*) filter (where (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date)::bigint as generated_today,
    count(*) filter (where achievement_rank = 'BRONZE')::bigint as bronze_count,
    count(*) filter (where achievement_rank = 'SILVER')::bigint as silver_count,
    count(*) filter (where achievement_rank = 'GOLD')::bigint as gold_count,
    count(*) filter (where achievement_rank = 'PLATINUM')::bigint as platinum_count
  from public.certificates;
end;
$$;

revoke all on function public.get_dashboard_stats() from public, anon;
grant execute on function public.get_dashboard_stats() to authenticated, service_role;

-- 14. Public branding metadata getter (for public verification page logo/company info)
create or replace function public.get_public_branding()
returns table (
  company_name text,
  tagline text,
  website_url text,
  contact_email text,
  logo_url text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    company_name,
    tagline,
    website_url,
    contact_email,
    logo_url
  from public.company_settings
  where id = 1
  limit 1;
$$;

revoke all on function public.get_public_branding() from public;
grant execute on function public.get_public_branding() to anon, authenticated, service_role;

-- 14b. Admin-only peek at next certificate number (does NOT consume sequence)
create or replace function public.get_next_certificate_number()
returns bigint
language plpgsql
stable
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_last bigint;
  v_start bigint;
  v_max_cert bigint;
begin
  if not private.is_active_admin() then
    raise exception 'Unauthorized: active administrator access required' using errcode = '42501';
  end if;

  select s.last_value, s.start_value
  into v_last, v_start
  from pg_sequences s
  where s.schemaname = 'private'
    and s.sequencename = 'certificate_number_seq';

  select max(certificate_number) into v_max_cert from public.certificates;

  if v_last is null then
    return greatest(coalesce(v_start, 1010), coalesce(v_max_cert + 1, 1010));
  end if;

  return greatest(v_last + 1, coalesce(v_max_cert + 1, 1010));
end;
$$;

revoke all on function public.get_next_certificate_number() from public, anon;
grant execute on function public.get_next_certificate_number() to authenticated, service_role;

-- Keep public.admins.email synchronized when an administrator updates their Supabase Auth email
create or replace function private.sync_admin_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.admins
    set email = new.email, updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_admin_email on auth.users;
create trigger trg_sync_admin_email
  after update of email on auth.users
  for each row execute function private.sync_admin_email();

-- 15. Optional Supabase Storage bucket for custom uploaded company logos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('branding', 'branding', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "branding_public_read" on storage.objects;
create policy "branding_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'branding');

drop policy if exists "branding_admin_insert" on storage.objects;
create policy "branding_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'branding' and private.is_active_admin());

drop policy if exists "branding_admin_update" on storage.objects;
create policy "branding_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'branding' and private.is_active_admin())
  with check (bucket_id = 'branding' and private.is_active_admin());

drop policy if exists "branding_admin_delete" on storage.objects;
create policy "branding_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'branding' and private.is_active_admin());
