-- ============================================================================
-- Graduate360 backend schema (curated from Gemini's draft)
-- ============================================================================
-- Run in the Supabase SQL Editor (postgres role) on a fresh project.
--
-- Design goals:
--   1. Graduates can never write verified skill levels (claim vs. verified split).
--   2. The database itself derives the combined verified level, confidence and
--      source type from the two independent pathways (third_party + ai_audit),
--      so a buggy server can never store an inconsistent combined score.
--   3. Cross-role reads are scoped with Row-Level Security (RLS), not the UI.
--   4. Listings are gated by moderation; applications/enrolments cannot duplicate.
--
-- Notes:
--   * Gemini's draft only created verified_skills + audit_runs. This curated
--     schema adds the supporting Graduate360 tables plus the missing tables,
--     RPCs, constraints, indexes and RLS policies described in the plan.
--   * This file assumes Supabase's auth schema/functions already exist
--     (auth.users, auth.uid(), authenticated/anon/service_role roles).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Helper: keep updated_at honest on helper-managed tables
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Core Graduate360 records (mirror of src/types/index.ts)
-- ----------------------------------------------------------------------------
create table if not exists public.universities (
  id text primary key,
  name text not null,
  short_name text not null,
  location text not null,
  active boolean not null default true,
  contact_name text,
  email text,
  registered_at timestamptz not null default now()
);

create table if not exists public.employers (
  id text primary key,
  name text not null,
  industry text not null,
  location text not null,
  size text,
  registration_no text,
  description text,
  website text,
  status text not null default 'pending' check (status in ('approved', 'pending', 'rejected')),
  status_note text,
  active boolean not null default true,
  contact_name text,
  email text,
  registered_at timestamptz not null default now()
);

create table if not exists public.graduates (
  id text primary key,
  name text not null,
  email text not null,
  university_id text not null references public.universities(id),
  faculty text,
  programme text not null,
  field_id text not null,
  level text not null check (level in ('diploma', 'bachelor', 'master', 'phd')),
  graduation_year integer not null,
  cgpa numeric(3, 2) not null check (cgpa >= 0 and cgpa <= 4),
  location text,
  -- Self-reported levels ONLY. Never use this column for matches, readiness or
  -- employer-facing "verified" badges; verified skills live in verified_skills.
  claimed_skills jsonb not null default '{}'::jsonb,
  experience_months integer not null default 0 check (experience_months >= 0),
  interests text[] not null default '{}',
  employment_status text not null default 'seeking'
    check (employment_status in ('employed', 'underemployed', 'seeking', 'unemployed', 'further_study')),
  current_title text,
  current_employer text,
  current_salary numeric(10, 2),
  expected_salary numeric(10, 2),
  active boolean not null default true,
  discoverable boolean not null default true,
  bio text,
  avatar text,
  resume_name text,
  registered_at timestamptz not null default now()
);

-- Authenticated identity -> application role/subject mapping.
-- Rows are provisioned server-side (or by an admin); clients cannot edit them.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('graduate', 'university', 'employer', 'admin')),
  graduate_id text references public.graduates(id) on delete set null,
  university_id text references public.universities(id) on delete set null,
  employer_id text references public.employers(id) on delete set null,
  verified_email text not null,
  created_at timestamptz not null default now(),
  constraint profiles_role_link check (
    (role = 'graduate' and graduate_id is not null and university_id is null and employer_id is null) or
    (role = 'university' and university_id is not null and graduate_id is null and employer_id is null) or
    (role = 'employer' and employer_id is not null and graduate_id is null and university_id is null) or
    (role = 'admin' and graduate_id is null and university_id is null and employer_id is null)
  )
);

-- ----------------------------------------------------------------------------
-- 2. Marketplace, learning and career tables
-- ----------------------------------------------------------------------------
create table if not exists public.jobs (
  id text primary key,
  employer_id text not null references public.employers(id) on delete cascade,
  title text not null,
  department text,
  industry text not null,
  category_id text not null,
  location text not null,
  employment_type text not null
    check (employment_type in ('Full-time', 'Contract', 'Part-time', 'Graduate trainee', 'Internship')),
  salary_min numeric(10, 2) not null check (salary_min >= 0),
  salary_max numeric(10, 2) not null check (salary_max >= salary_min),
  min_education text not null check (min_education in ('diploma', 'bachelor', 'master', 'phd')),
  field_ids text[] not null default '{}',
  min_experience_months integer not null default 0 check (min_experience_months >= 0),
  requirements jsonb not null default '[]'::jsonb,
  description text,
  status text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  moderation text not null default 'pending' check (moderation in ('pending', 'approved', 'rejected', 'suspended')),
  moderation_note text,
  posted_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key,
  job_id text not null references public.jobs(id) on delete cascade,
  graduate_id text not null references public.graduates(id) on delete cascade,
  status text not null default 'submitted'
    check (status in ('submitted', 'review', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn')),
  cover_note text,
  applied_at timestamptz not null default now(),
  history jsonb not null default '[]'::jsonb,
  unique (graduate_id, job_id)
);

create table if not exists public.programmes (
  id text primary key,
  title text not null,
  provider text not null,
  provider_type text not null check (provider_type in ('university', 'employer', 'platform')),
  provider_id text,
  skills jsonb not null default '[]'::jsonb,
  duration_weeks integer not null default 0 check (duration_weeks >= 0),
  hours integer not null default 0 check (hours >= 0),
  cost_rm numeric(10, 2) not null default 0 check (cost_rm >= 0),
  mode text not null default 'Online' check (mode in ('Online', 'In person', 'Hybrid')),
  description text,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.enrolments (
  id text primary key,
  programme_id text not null references public.programmes(id) on delete cascade,
  graduate_id text not null references public.graduates(id) on delete cascade,
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (graduate_id, programme_id)
);

create table if not exists public.career_milestones (
  id text primary key,
  graduate_id text not null references public.graduates(id) on delete cascade,
  title text not null,
  category text not null check (category in ('Career', 'Skills', 'Financial', 'Education')),
  target_date date,
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'done')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Verification tables
-- ----------------------------------------------------------------------------

-- One row per (graduate, skill). Each pathway owns its own columns so neither
-- pathway can overwrite the other (dual verification). The combined fields are
-- generated by Postgres using the same rules as src/lib/scoring.ts:
--
--   verified_level  = max(third_party_level, ai_audit_level) when both exist,
--                     otherwise whichever exists, otherwise 0.
--   confidence_score = dual: min(100, round((third_party_level*20 + ai_confidence)/2) + 10)
--                      third_party only: third_party_level * 20
--                      ai only: ai_confidence_score
--                      neither: 0
--   source_type = 'dual_verified' | 'third_party' | 'ai_audit' | null
create table if not exists public.verified_skills (
  id uuid primary key default gen_random_uuid(),
  graduate_id text not null references public.graduates(id) on delete cascade,
  skill_id text not null,

  third_party_level integer check (third_party_level between 0 and 5),
  third_party_issuer text,
  third_party_reference text,
  third_party_verified_at timestamptz,

  ai_audit_level integer check (ai_audit_level between 0 and 5),
  ai_confidence_score integer check (ai_confidence_score between 0 and 100),
  ai_model_used text,
  ai_artifact_hash text,
  ai_audited_at timestamptz,

  verified_level integer generated always as (
    case
      when third_party_level is not null and ai_audit_level is not null
        then greatest(third_party_level, ai_audit_level)
      when third_party_level is not null then third_party_level
      when ai_audit_level is not null then ai_audit_level
      else 0
    end
  ) stored,
  confidence_score integer generated always as (
    case
      when third_party_level is not null and ai_confidence_score is not null
        then least(100, floor(((third_party_level * 20 + ai_confidence_score) / 2.0) + 0.5)::integer + 10)
      when third_party_level is not null then third_party_level * 20
      when ai_confidence_score is not null then ai_confidence_score
      else 0
    end
  ) stored,
  source_type text generated always as (
    case
      when third_party_level is not null and ai_audit_level is not null then 'dual_verified'
      when third_party_level is not null then 'third_party'
      when ai_audit_level is not null then 'ai_audit'
      else null
    end
  ) stored,

  status text not null default 'attested' check (status in ('attested', 'pending', 'invalidated')),
  updated_at timestamptz not null default now(),

  unique (graduate_id, skill_id),
  constraint verified_skills_third_party_complete check (
    (third_party_level is null and third_party_issuer is null and third_party_verified_at is null)
    or
    (third_party_level is not null and third_party_issuer is not null and third_party_verified_at is not null)
  ),
  constraint verified_skills_ai_complete check (
    (ai_audit_level is null and ai_confidence_score is null and ai_model_used is null
      and ai_artifact_hash is null and ai_audited_at is null)
    or
    (ai_audit_level is not null and ai_confidence_score is not null and ai_model_used is not null
      and ai_artifact_hash is not null and ai_audited_at is not null)
  )
);

-- Immutable log. Unique artifact_hash makes Check Me idempotent: concurrent or
-- repeated requests for the same repo state reuse one audit instead of paying
-- the LLM twice.
create table if not exists public.audit_runs (
  id uuid primary key default gen_random_uuid(),
  graduate_id text not null references public.graduates(id) on delete cascade,
  skill_id text not null,
  artifact_url text not null,
  artifact_hash text not null unique,
  rubric_json jsonb not null,
  provenance_json jsonb not null default '{}'::jsonb,
  llm_output_json jsonb not null,
  model_used text not null,
  latency_ms integer not null default 0 check (latency_ms >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- Signed third-party webhook deliveries. The (issuer, event_id) primary key is
-- the replay/idempotency guard.
create table if not exists public.third_party_events (
  issuer text not null,
  event_id text not null,
  graduate_id text not null references public.graduates(id) on delete cascade,
  skill_id text not null,
  level integer not null check (level between 1 and 5),
  external_ref text,
  issued_at timestamptz not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  primary key (issuer, event_id)
);

create index if not exists audit_runs_rate_limit_idx
  on public.audit_runs (graduate_id, skill_id, created_at desc);
create index if not exists verified_skills_graduate_idx
  on public.verified_skills (graduate_id);
create index if not exists jobs_marketplace_idx
  on public.jobs (moderation, status, employer_id);
create index if not exists applications_job_idx
  on public.applications (job_id);
create index if not exists enrolments_programme_idx
  on public.enrolments (programme_id);
create index if not exists graduates_university_idx
  on public.graduates (university_id);

-- ----------------------------------------------------------------------------
-- 4. Identity helpers (SECURITY DEFINER avoids RLS recursion on profiles)
-- ----------------------------------------------------------------------------
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.current_graduate_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.graduate_id from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.current_university_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.university_id from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.current_employer_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.employer_id from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.can_read_graduate(p_graduate_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.graduates g
    where g.id = p_graduate_id
      and (
        g.id = public.current_graduate_id()
        or (public.current_app_role() = 'university' and g.university_id = public.current_university_id())
        or (public.current_app_role() = 'employer' and g.active and g.discoverable)
        or public.current_app_role() = 'admin'
      )
  )
$$;

create or replace function public.employer_is_live(p_employer_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.employers e
    where e.id = p_employer_id
      and e.status = 'approved'
      and e.active
  )
$$;

create or replace function public.owns_job(p_job_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    where j.id = p_job_id
      and j.employer_id = public.current_employer_id()
  )
$$;

create or replace function public.job_is_visible(p_job_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.employers e on e.id = j.employer_id
    where j.id = p_job_id
      and j.status = 'published'
      and j.moderation = 'approved'
      and e.status = 'approved'
      and e.active
  )
$$;

create or replace function public.owns_programme(p_programme_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.programmes p
    where p.id = p_programme_id
      and (
        (p.provider_type = 'university' and p.provider_id = public.current_university_id())
        or (p.provider_type = 'employer' and p.provider_id = public.current_employer_id())
      )
  )
$$;

-- ----------------------------------------------------------------------------
-- 5. Server-only RPCs for pathway writes
-- ----------------------------------------------------------------------------
-- The service-role client calls these instead of writing verified_skills
-- directly. Each RPC only touches its own pathway's columns, so a third-party
-- endorsement and an AI audit can never erase one another.

create or replace function public.record_ai_verification(
  p_graduate_id text,
  p_skill_id text,
  p_level integer,
  p_confidence integer,
  p_artifact_hash text,
  p_model_used text,
  p_audited_at timestamptz default now()
)
returns public.verified_skills
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.verified_skills;
begin
  if p_level is null or p_level < 0 or p_level > 5 then
    raise exception 'invalid_level' using errcode = '22023';
  end if;
  if p_confidence is null or p_confidence < 0 or p_confidence > 100 then
    raise exception 'invalid_confidence' using errcode = '22023';
  end if;
  if p_artifact_hash is null or length(p_artifact_hash) < 16 then
    raise exception 'invalid_artifact_hash' using errcode = '22023';
  end if;

  insert into public.verified_skills (
    graduate_id, skill_id,
    ai_audit_level, ai_confidence_score, ai_model_used, ai_artifact_hash, ai_audited_at,
    status, updated_at
  )
  values (
    p_graduate_id, p_skill_id,
    p_level, p_confidence, p_model_used, p_artifact_hash, coalesce(p_audited_at, now()),
    'attested', now()
  )
  on conflict (graduate_id, skill_id) do update set
    ai_audit_level = excluded.ai_audit_level,
    ai_confidence_score = excluded.ai_confidence_score,
    ai_model_used = excluded.ai_model_used,
    ai_artifact_hash = excluded.ai_artifact_hash,
    ai_audited_at = excluded.ai_audited_at,
    status = 'attested',
    updated_at = now()
  returning * into r;

  return r;
end;
$$;

create or replace function public.record_third_party_verification(
  p_issuer text,
  p_event_id text,
  p_graduate_id text,
  p_skill_id text,
  p_level integer,
  p_external_ref text,
  p_issued_at timestamptz,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted_event text;
  r public.verified_skills;
begin
  if p_level is null or p_level < 1 or p_level > 5 then
    raise exception 'invalid_level' using errcode = '22023';
  end if;

  insert into public.third_party_events (
    issuer, event_id, graduate_id, skill_id, level, external_ref, issued_at, payload
  )
  values (
    p_issuer, p_event_id, p_graduate_id, p_skill_id, p_level, p_external_ref,
    coalesce(p_issued_at, now()), coalesce(p_payload, '{}'::jsonb)
  )
  on conflict (issuer, event_id) do nothing
  returning event_id into v_inserted_event;

  if v_inserted_event is null then
    -- Redelivery: return the result for the ORIGINAL stored event, keyed by
    -- (issuer, event_id), never the freshly supplied graduate/skill ids.
    return jsonb_build_object(
      'duplicate', true,
      'verification', (
        select to_jsonb(v)
        from public.third_party_events e
        join public.verified_skills v
          on v.graduate_id = e.graduate_id and v.skill_id = e.skill_id
        where e.issuer = p_issuer and e.event_id = p_event_id
      )
    );
  end if;

  insert into public.verified_skills (
    graduate_id, skill_id,
    third_party_level, third_party_issuer, third_party_reference, third_party_verified_at,
    status, updated_at
  )
  values (
    p_graduate_id, p_skill_id,
    p_level, p_issuer, p_external_ref, coalesce(p_issued_at, now()),
    'attested', now()
  )
  on conflict (graduate_id, skill_id) do update set
    third_party_level = excluded.third_party_level,
    third_party_issuer = excluded.third_party_issuer,
    third_party_reference = excluded.third_party_reference,
    third_party_verified_at = excluded.third_party_verified_at,
    status = 'attested',
    updated_at = now()
  returning * into r;

  return jsonb_build_object('duplicate', false, 'verification', to_jsonb(r));
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Row-Level Security
-- ----------------------------------------------------------------------------
alter table public.universities enable row level security;
alter table public.employers enable row level security;
alter table public.graduates enable row level security;
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.programmes enable row level security;
alter table public.enrolments enable row level security;
alter table public.career_milestones enable row level security;
alter table public.verified_skills enable row level security;
alter table public.audit_runs enable row level security;
alter table public.third_party_events enable row level security;

-- Base table privileges. Defence in depth: authenticated clients only receive
-- the verbs each table actually needs, and RLS (6.x) still decides which rows.
-- Verification/profile/directory tables are read-only for authenticated;
-- verification writes go through the service-role RPCs in section 5 only.
grant usage on schema public to authenticated, service_role;
revoke all on all tables in schema public from anon, authenticated;

grant select on all tables in schema public to authenticated;

grant insert, update, delete on public.jobs to authenticated;
grant insert, update on public.applications to authenticated;
revoke update on public.applications from authenticated;
grant update (status, history) on public.applications to authenticated;

grant insert, update on public.programmes to authenticated;
grant insert, update on public.enrolments to authenticated;
revoke update on public.enrolments from authenticated;
grant update (progress, status, completed_at) on public.enrolments to authenticated;

grant insert, update, delete on public.career_milestones to authenticated;

-- Employers may edit listing content but never the primary key or owner.
revoke update on public.jobs from authenticated;
grant update (
  title, department, industry, category_id, location, employment_type,
  salary_min, salary_max, min_education, field_ids, min_experience_months,
  requirements, description, status, moderation, moderation_note, posted_at
) on public.jobs to authenticated;

-- Providers may edit programme content but never ownership columns.
revoke update on public.programmes from authenticated;
grant update (
  title, provider, provider_type, provider_id, skills, duration_weeks,
  hours, cost_rm, mode, description, visible
) on public.programmes to authenticated;

grant all on all tables in schema public to service_role;

-- Helper + RPC execute privileges.
revoke all on function public.current_app_role() from public, anon;
revoke all on function public.current_graduate_id() from public, anon;
revoke all on function public.current_university_id() from public, anon;
revoke all on function public.current_employer_id() from public, anon;
revoke all on function public.can_read_graduate(text) from public, anon;
revoke all on function public.employer_is_live(text) from public, anon;
revoke all on function public.owns_job(text) from public, anon;
revoke all on function public.job_is_visible(text) from public, anon;
revoke all on function public.owns_programme(text) from public, anon;
grant execute on function public.current_app_role() to authenticated, service_role;
grant execute on function public.current_graduate_id() to authenticated, service_role;
grant execute on function public.current_university_id() to authenticated, service_role;
grant execute on function public.current_employer_id() to authenticated, service_role;
grant execute on function public.can_read_graduate(text) to authenticated, service_role;
grant execute on function public.employer_is_live(text) to authenticated, service_role;
grant execute on function public.owns_job(text) to authenticated, service_role;
grant execute on function public.job_is_visible(text) to authenticated, service_role;
grant execute on function public.owns_programme(text) to authenticated, service_role;

revoke all on function public.record_ai_verification(text, text, integer, integer, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.record_third_party_verification(text, text, text, text, integer, text, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.record_ai_verification(text, text, integer, integer, text, text, timestamptz) to service_role;
grant execute on function public.record_third_party_verification(text, text, text, text, integer, text, timestamptz, jsonb) to service_role;

-- 6.1 Directory tables ------------------------------------------------------
create policy "Universities are readable by authenticated users"
  on public.universities for select to authenticated
  using (true);

create policy "Employers readable when approved, own, or admin"
  on public.employers for select to authenticated
  using (
    status = 'approved'
    or id = public.current_employer_id()
    or public.current_app_role() = 'admin'
  );

-- 6.2 Profiles --------------------------------------------------------------
create policy "Profiles readable by owner or admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.current_app_role() = 'admin');

-- 6.3 Graduates -------------------------------------------------------------
create policy "Graduates readable within role scope"
  on public.graduates for select to authenticated
  using (public.can_read_graduate(id));

-- Graduates may edit only self-reported/profile columns, never verification
-- fields (which live in verified_skills anyway).
revoke update on public.graduates from authenticated;
grant update (
  name, faculty, programme, location, cgpa, bio, avatar, resume_name,
  expected_salary, interests, claimed_skills, discoverable,
  employment_status, current_title, current_employer, current_salary
) on public.graduates to authenticated;

create policy "Graduates can update own profile"
  on public.graduates for update to authenticated
  using (id = public.current_graduate_id())
  with check (id = public.current_graduate_id());

-- 6.4 Jobs (moderation gate) ------------------------------------------------
create policy "Jobs readable when approved, own, or admin"
  on public.jobs for select to authenticated
  using (
    (moderation = 'approved' and status = 'published' and public.employer_is_live(employer_id))
    or (public.current_app_role() = 'employer' and employer_id = public.current_employer_id())
    or public.current_app_role() = 'admin'
  );

create policy "Employers can submit own jobs for moderation"
  on public.jobs for insert to authenticated
  with check (
    public.current_app_role() = 'employer'
    and employer_id = public.current_employer_id()
    and moderation = 'pending'
  );

-- Any employer edit must return the listing to moderation; an employer cannot
-- self-approve or keep an approval after changing the listing.
create policy "Employers can update own jobs and resubmit for moderation"
  on public.jobs for update to authenticated
  using (public.current_app_role() = 'employer' and employer_id = public.current_employer_id())
  with check (
    public.current_app_role() = 'employer'
    and employer_id = public.current_employer_id()
    and moderation = 'pending'
  );

create policy "Employers can delete own draft jobs"
  on public.jobs for delete to authenticated
  using (
    public.current_app_role() = 'employer'
    and employer_id = public.current_employer_id()
    and status = 'draft'
  );

create policy "Admins can manage jobs"
  on public.jobs for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- 6.5 Applications ----------------------------------------------------------
create policy "Applications readable by applicant, job owner, or admin"
  on public.applications for select to authenticated
  using (
    graduate_id = public.current_graduate_id()
    or public.owns_job(job_id)
    or public.current_app_role() = 'admin'
  );

create policy "Graduates can apply to visible jobs once"
  on public.applications for insert to authenticated
  with check (
    public.current_app_role() = 'graduate'
    and graduate_id = public.current_graduate_id()
    and status = 'submitted'
    and public.job_is_visible(job_id)
  );

create policy "Employers can update applications to their jobs"
  on public.applications for update to authenticated
  using (public.current_app_role() = 'employer' and public.owns_job(job_id))
  with check (public.current_app_role() = 'employer' and public.owns_job(job_id));

create policy "Graduates can withdraw own applications"
  on public.applications for update to authenticated
  using (public.current_app_role() = 'graduate' and graduate_id = public.current_graduate_id())
  with check (
    public.current_app_role() = 'graduate'
    and graduate_id = public.current_graduate_id()
    and status = 'withdrawn'
  );

-- 6.6 Programmes and enrolments --------------------------------------------
create policy "Programmes readable when visible, owned, or admin"
  on public.programmes for select to authenticated
  using (
    visible
    or (public.current_app_role() = 'university' and provider_type = 'university' and provider_id = public.current_university_id())
    or (public.current_app_role() = 'employer' and provider_type = 'employer' and provider_id = public.current_employer_id())
    or public.current_app_role() = 'admin'
  );

create policy "Providers can publish own programmes"
  on public.programmes for insert to authenticated
  with check (
    (public.current_app_role() = 'university' and provider_type = 'university' and provider_id = public.current_university_id())
    or (public.current_app_role() = 'employer' and provider_type = 'employer' and provider_id = public.current_employer_id())
    or public.current_app_role() = 'admin'
  );

create policy "Providers can update own programmes"
  on public.programmes for update to authenticated
  using (
    (public.current_app_role() = 'university' and provider_type = 'university' and provider_id = public.current_university_id())
    or (public.current_app_role() = 'employer' and provider_type = 'employer' and provider_id = public.current_employer_id())
    or public.current_app_role() = 'admin'
  )
  with check (
    (public.current_app_role() = 'university' and provider_type = 'university' and provider_id = public.current_university_id())
    or (public.current_app_role() = 'employer' and provider_type = 'employer' and provider_id = public.current_employer_id())
    or public.current_app_role() = 'admin'
  );

create policy "Enrolments readable by owner, provider, university, or admin"
  on public.enrolments for select to authenticated
  using (
    graduate_id = public.current_graduate_id()
    or public.owns_programme(programme_id)
    or (public.current_app_role() = 'university' and public.can_read_graduate(graduate_id))
    or public.current_app_role() = 'admin'
  );

create policy "Graduates can enrol in visible programmes once"
  on public.enrolments for insert to authenticated
  with check (
    public.current_app_role() = 'graduate'
    and graduate_id = public.current_graduate_id()
    and exists (select 1 from public.programmes p where p.id = programme_id and p.visible)
  );

create policy "Graduates can update own enrolments"
  on public.enrolments for update to authenticated
  using (public.current_app_role() = 'graduate' and graduate_id = public.current_graduate_id())
  with check (public.current_app_role() = 'graduate' and graduate_id = public.current_graduate_id());

-- 6.7 Career milestones -----------------------------------------------------
create policy "Milestones readable by owner, their university, or admin"
  on public.career_milestones for select to authenticated
  using (
    graduate_id = public.current_graduate_id()
    or (public.current_app_role() = 'university' and public.can_read_graduate(graduate_id))
    or public.current_app_role() = 'admin'
  );

create policy "Graduates manage own milestones"
  on public.career_milestones for all to authenticated
  using (public.current_app_role() = 'graduate' and graduate_id = public.current_graduate_id())
  with check (public.current_app_role() = 'graduate' and graduate_id = public.current_graduate_id());

-- 6.8 Verification tables ---------------------------------------------------
-- Graduates/universities/employers get read-only access within scope. There is
-- deliberately NO insert/update/delete policy: only the service-role backend
-- (which bypasses RLS) can write verified skills and audit logs.
create policy "Verified skills readable within role scope"
  on public.verified_skills for select to authenticated
  using (
    graduate_id = public.current_graduate_id()
    or public.current_app_role() = 'admin'
    or (status = 'attested' and public.can_read_graduate(graduate_id))
  );

create policy "Audit runs readable by their graduate or admin"
  on public.audit_runs for select to authenticated
  using (
    graduate_id = public.current_graduate_id()
    or public.current_app_role() = 'admin'
  );

create policy "Third-party events readable by admin only"
  on public.third_party_events for select to authenticated
  using (public.current_app_role() = 'admin');
