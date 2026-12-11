-- ============================================================================
-- Divyansh Gemini Portfolio — Complete Supabase Database, RLS & Storage Setup
-- Executable directly in the Supabase SQL Editor (idempotent where possible).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Shared Trigger Helper: automatically maintain updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Admin Authorization Table & Helper Function
-- Only users explicitly listed in public.admin_users are authorized as admins.
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Core Portfolio Tables
-- ----------------------------------------------------------------------------

-- 3.1 Site Sections (visibility & display order)
create table if not exists public.site_sections (
  key text primary key check (
    key in (
      'hero',
      'experience',
      'education',
      'projects',
      'photography',
      'achievements',
      'contact'
    )
  ),
  title text not null check (length(trim(title)) > 0),
  is_visible boolean not null default true,
  display_order smallint not null unique check (display_order >= 1),
  updated_at timestamptz not null default now()
);

-- 3.2 Site Settings (single-row global config + hero + contact section intro)
create table if not exists public.site_settings (
  id boolean primary key default true check (id = true),
  name text not null check (length(trim(name)) > 0),
  professional_title text not null check (length(trim(professional_title)) > 0),
  email text not null check (length(trim(email)) > 0),
  profile_image_url text,
  profile_image_path text,
  profile_image_alt text not null default '',
  resume_url text,
  copyright_text text not null check (length(trim(copyright_text)) > 0),
  site_description text not null default '',
  hero_headline text not null check (length(trim(hero_headline)) > 0),
  hero_professional_title text not null check (length(trim(hero_professional_title)) > 0),
  hero_description text not null check (length(trim(hero_description)) > 0),
  hero_resume_url text,
  contact_heading text not null default 'Let''s talk.',
  contact_description text not null default 'Have an idea, opportunity, or just want to say hello?',
  contact_form_heading text not null default 'Send me a message.',
  updated_at timestamptz not null default now()
);

-- 3.3 Social Links (explicit drag-and-drop sort_order)
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (
    platform in ('github', 'linkedin', 'x', 'stackoverflow', 'medium', 'other')
  ),
  label text not null check (length(trim(label)) > 0),
  url text not null check (url ~* '^https?://'),
  sort_order integer not null default 1 check (sort_order >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.4 Experience (strictly chronological by start_date DESC; no sort_order)
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (length(trim(company_name)) > 0),
  company_logo_url text,
  company_logo_path text,
  role text not null check (length(trim(role)) > 0),
  start_date date not null,
  end_date date,
  is_current boolean not null default false,
  description text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experiences_dates_valid check (
    (is_current = true and end_date is null)
    or (is_current = false and (end_date is null or end_date >= start_date))
  )
);

-- 3.5 Education (strictly chronological by start_date DESC; no sort_order)
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution_name text not null check (length(trim(institution_name)) > 0),
  institution_logo_url text,
  institution_logo_path text,
  degree text not null check (length(trim(degree)) > 0),
  field text,
  start_date date not null,
  end_date date,
  cgpa text,
  description text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint education_dates_valid check (
    end_date is null or end_date >= start_date
  )
);

-- 3.6 Projects (independent is_visible & is_featured)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  short_description text not null check (length(trim(short_description)) > 0),
  cover_image_url text,
  cover_image_path text,
  cover_image_alt text,
  technologies text[] not null default '{}',
  github_url text check (github_url is null or github_url ~* '^https?://'),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.7 Photography (image required; all EXIF/metadata optional; independent visibility & featured)
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled photograph' check (length(trim(title)) > 0),
  image_url text not null check (length(trim(image_url)) > 0),
  image_path text,
  thumbnail_url text,
  width integer not null default 1200 check (width > 0),
  height integer not null default 900 check (height > 0),
  description text,
  location text,
  capture_date date,
  camera text,
  lens text,
  focal_length text,
  aperture text,
  shutter_speed text,
  iso text,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.8 Achievements (chronological by achievement_date DESC)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  achievement_date date not null,
  year smallint generated always as (extract(year from achievement_date)::smallint) stored,
  title text not null check (length(trim(title)) > 0),
  organization text not null check (length(trim(organization)) > 0),
  organization_logo_url text,
  organization_logo_path text,
  description text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.9 Achievement Media (image-only, cascading delete, explicit sort_order ASC)
create table if not exists public.achievement_media (
  id uuid primary key default gen_random_uuid(),
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  image_url text not null check (length(trim(image_url)) > 0),
  image_path text,
  alt_text text not null check (length(trim(alt_text)) > 0),
  caption text,
  sort_order integer not null default 1 check (sort_order >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.10 Contact Messages (private; newest first)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  email text not null check (length(trim(email)) between 3 and 254),
  message text not null check (length(trim(message)) between 1 and 5000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3.11 Contact Rate Limits (max 10 messages/day/device; privacy-preserving hash)
create table if not exists public.contact_rate_limits (
  identifier_hash text not null,
  submission_date date not null default (now() at time zone 'utc')::date,
  submission_count integer not null default 1 check (submission_count >= 1),
  updated_at timestamptz not null default now(),
  primary key (identifier_hash, submission_date)
);

-- ----------------------------------------------------------------------------
-- 4. Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_social_links_sort_order
  on public.social_links (sort_order asc);

create index if not exists idx_experiences_public_order
  on public.experiences (is_visible, start_date desc);

create index if not exists idx_education_public_order
  on public.education (is_visible, start_date desc);

create index if not exists idx_projects_visibility_featured
  on public.projects (is_visible, is_featured, created_at desc);

create index if not exists idx_photos_visibility_featured
  on public.photos (is_visible, is_featured, capture_date desc nulls last, created_at desc);

create index if not exists idx_achievements_public_order
  on public.achievements (is_visible, achievement_date desc);

create index if not exists idx_achievement_media_gallery_order
  on public.achievement_media (achievement_id, sort_order asc);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

create index if not exists idx_contact_messages_unread
  on public.contact_messages (is_read, created_at desc);

create index if not exists idx_contact_rate_limits_date
  on public.contact_rate_limits (submission_date);

-- ----------------------------------------------------------------------------
-- 5. Updated-At Triggers
-- ----------------------------------------------------------------------------
drop trigger if exists trg_site_sections_updated_at on public.site_sections;
create trigger trg_site_sections_updated_at
  before update on public.site_sections
  for each row execute function public.set_updated_at();

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_social_links_updated_at on public.social_links;
create trigger trg_social_links_updated_at
  before update on public.social_links
  for each row execute function public.set_updated_at();

drop trigger if exists trg_experiences_updated_at on public.experiences;
create trigger trg_experiences_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

drop trigger if exists trg_education_updated_at on public.education;
create trigger trg_education_updated_at
  before update on public.education
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_photos_updated_at on public.photos;
create trigger trg_photos_updated_at
  before update on public.photos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_achievements_updated_at on public.achievements;
create trigger trg_achievements_updated_at
  before update on public.achievements
  for each row execute function public.set_updated_at();

drop trigger if exists trg_achievement_media_updated_at on public.achievement_media;
create trigger trg_achievement_media_updated_at
  before update on public.achievement_media
  for each row execute function public.set_updated_at();

drop trigger if exists trg_contact_rate_limits_updated_at on public.contact_rate_limits;
create trigger trg_contact_rate_limits_updated_at
  before update on public.contact_rate_limits
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Atomic Rate-Limited Contact Submission RPC (Max 10 / Day / Device)
-- ----------------------------------------------------------------------------
create or replace function public.submit_contact_message(
  p_identifier_hash text,
  p_name text,
  p_email text,
  p_message text,
  p_daily_limit integer default 10
)
returns table (
  allowed boolean,
  remaining integer,
  message_id uuid
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_count integer;
  v_message_id uuid;
begin
  if p_identifier_hash is null or length(trim(p_identifier_hash)) < 16 then
    raise exception 'Invalid rate-limit identifier';
  end if;

  -- Clean up expired rate-limit records older than 7 days
  delete from public.contact_rate_limits
  where submission_date < (v_today - interval '7 days')::date;

  -- Atomically increment daily counter only if below p_daily_limit
  insert into public.contact_rate_limits (identifier_hash, submission_date, submission_count)
  values (p_identifier_hash, v_today, 1)
  on conflict (identifier_hash, submission_date)
  do update set
    submission_count = public.contact_rate_limits.submission_count + 1,
    updated_at = now()
  where public.contact_rate_limits.submission_count < p_daily_limit
  returning submission_count into v_count;

  if v_count is null then
    return query select false, 0, null::uuid;
    return;
  end if;

  insert into public.contact_messages (name, email, message)
  values (trim(p_name), trim(p_email), trim(p_message))
  returning id into v_message_id;

  return query select true, greatest(p_daily_limit - v_count, 0), v_message_id;
end;
$$;

revoke all on function public.submit_contact_message(text, text, text, text, integer) from public;
grant execute on function public.submit_contact_message(text, text, text, text, integer) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
alter table public.site_sections enable row level security;
alter table public.site_settings enable row level security;
alter table public.social_links enable row level security;
alter table public.experiences enable row level security;
alter table public.education enable row level security;
alter table public.projects enable row level security;
alter table public.photos enable row level security;
alter table public.achievements enable row level security;
alter table public.achievement_media enable row level security;
alter table public.contact_messages enable row level security;
alter table public.contact_rate_limits enable row level security;

-- Helper for public section check inside RLS
create or replace function public.is_section_visible(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.is_visible from public.site_sections s where s.key = p_key),
    false
  );
$$;

revoke all on function public.is_section_visible(text) from public;
grant execute on function public.is_section_visible(text) to anon, authenticated;

-- 7.1 site_sections
drop policy if exists "Public can read site sections" on public.site_sections;
create policy "Public can read site sections"
  on public.site_sections for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage site sections" on public.site_sections;
create policy "Admins can manage site sections"
  on public.site_sections for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.2 site_settings
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Admins can manage site settings"
  on public.site_settings for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.3 social_links
drop policy if exists "Public can read social links" on public.social_links;
create policy "Public can read social links"
  on public.social_links for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage social links" on public.social_links;
create policy "Admins can manage social links"
  on public.social_links for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.4 experiences
drop policy if exists "Public can read visible experiences" on public.experiences;
create policy "Public can read visible experiences"
  on public.experiences for select
  to anon, authenticated
  using (
    is_visible = true
    and (select public.is_section_visible('experience'))
  );

drop policy if exists "Admins can manage experiences" on public.experiences;
create policy "Admins can manage experiences"
  on public.experiences for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.5 education
drop policy if exists "Public can read visible education" on public.education;
create policy "Public can read visible education"
  on public.education for select
  to anon, authenticated
  using (
    is_visible = true
    and (select public.is_section_visible('education'))
  );

drop policy if exists "Admins can manage education" on public.education;
create policy "Admins can manage education"
  on public.education for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.6 projects
drop policy if exists "Public can read visible projects" on public.projects;
create policy "Public can read visible projects"
  on public.projects for select
  to anon, authenticated
  using (
    is_visible = true
    and (select public.is_section_visible('projects'))
  );

drop policy if exists "Admins can manage projects" on public.projects;
create policy "Admins can manage projects"
  on public.projects for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.7 photos
drop policy if exists "Public can read visible photos" on public.photos;
create policy "Public can read visible photos"
  on public.photos for select
  to anon, authenticated
  using (
    is_visible = true
    and (select public.is_section_visible('photography'))
  );

drop policy if exists "Admins can manage photos" on public.photos;
create policy "Admins can manage photos"
  on public.photos for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.8 achievements
drop policy if exists "Public can read visible achievements" on public.achievements;
create policy "Public can read visible achievements"
  on public.achievements for select
  to anon, authenticated
  using (
    is_visible = true
    and (select public.is_section_visible('achievements'))
  );

drop policy if exists "Admins can manage achievements" on public.achievements;
create policy "Admins can manage achievements"
  on public.achievements for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.9 achievement_media
drop policy if exists "Public can read media of visible achievements" on public.achievement_media;
create policy "Public can read media of visible achievements"
  on public.achievement_media for select
  to anon, authenticated
  using (
    (select public.is_section_visible('achievements'))
    and exists (
      select 1
      from public.achievements a
      where a.id = achievement_media.achievement_id
        and a.is_visible = true
    )
  );

drop policy if exists "Admins can manage achievement media" on public.achievement_media;
create policy "Admins can manage achievement media"
  on public.achievement_media for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 7.10 contact_messages (strictly private — admin read/update/delete only; inserts go via RPC)
drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages"
  on public.contact_messages for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins can update contact messages" on public.contact_messages;
create policy "Admins can update contact messages"
  on public.contact_messages for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages"
  on public.contact_messages for delete
  to authenticated
  using ((select public.is_admin()));

-- Note: public.contact_rate_limits and public.admin_users intentionally have
-- RLS enabled with NO client-facing policies so no public/authenticated client
-- can query or mutate them directly.

-- ----------------------------------------------------------------------------
-- 8. Supabase Storage Bucket & Storage RLS Policies
-- Folders: profile/, logos/companies/, logos/education/, logos/organizations/,
--          projects/, photography/, achievements/
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
  on storage.objects for select
  to public
  using (bucket_id = 'portfolio-media');

drop policy if exists "Admins can upload portfolio media" on storage.objects;
create policy "Admins can upload portfolio media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_admin())
  );

drop policy if exists "Admins can update portfolio media" on storage.objects;
create policy "Admins can update portfolio media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_admin())
  )
  with check (
    bucket_id = 'portfolio-media'
    and (select public.is_admin())
  );

drop policy if exists "Admins can delete portfolio media" on storage.objects;
create policy "Admins can delete portfolio media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'portfolio-media'
    and (select public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- 9. Initial Default Seed Data (Idempotent)
-- ----------------------------------------------------------------------------
insert into public.site_sections (key, title, is_visible, display_order)
values
  ('hero', 'hero', true, 1),
  ('experience', 'experience', true, 2),
  ('education', 'education', true, 3),
  ('projects', 'projects', true, 4),
  ('photography', 'photography', true, 5),
  ('achievements', 'achievements', true, 6),
  ('contact', 'contact', true, 7)
on conflict (key) do nothing;

insert into public.site_settings (
  id,
  name,
  professional_title,
  email,
  profile_image_url,
  profile_image_alt,
  resume_url,
  copyright_text,
  site_description,
  hero_headline,
  hero_professional_title,
  hero_description,
  hero_resume_url
)
values (
  true,
  'Divyansh Gemini',
  'Android App Developer',
  'divyanshgemini3232@gmail.com',
  null,
  'Portrait of Divyansh Gemini',
  null,
  '© 2026 Divyansh Gemini',
  'Personal portfolio of Divyansh Gemini — Android App Developer crafting mobile applications, web tools, and photography.',
  'Hi, I''m Divyansh Gemini.',
  'Android App Developer',
  'I enjoy building Android apps and bringing ideas to life through code.',
  null
)
on conflict (id) do nothing;

-- ============================================================================
-- FINAL MANUAL STEP — REGISTER YOUR ADMIN USER
-- 1. Go to Supabase Dashboard -> Authentication -> Users -> Add user
--    (disable "Allow new users to sign up" in Authentication -> Sign In / Providers)
-- 2. Replace the email below with your admin user email and run:
--
-- insert into public.admin_users (user_id, email)
-- select id, email
-- from auth.users
-- where email = 'divyanshgemini3232@gmail.com'
-- on conflict (user_id) do nothing;
-- ============================================================================
