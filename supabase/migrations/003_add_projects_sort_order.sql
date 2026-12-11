-- ============================================================================
-- Add explicit manual ordering (`sort_order`) to `public.projects` so the
-- admin can reorder projects and have that order reflected on both the
-- homepage featured showcase and the public Projects page.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

-- 1. Add `sort_order` column if it does not already exist
alter table public.projects
  add column if not exists sort_order integer;

-- 2. Backfill existing rows sequentially (preserving current newest-first order)
with ranked as (
  select
    id,
    row_number() over (order by created_at desc, id asc) as rn
  from public.projects
)
update public.projects p
set sort_order = ranked.rn
from ranked
where p.id = ranked.id
  and (p.sort_order is null or p.sort_order < 1);

-- 3. Enforce NOT NULL, default, and positive check constraint
alter table public.projects
  alter column sort_order set default 1,
  alter column sort_order set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'projects_sort_order_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_sort_order_check check (sort_order >= 1);
  end if;
end;
$$;

-- 4. Indexes for admin & public project ordering
create index if not exists idx_projects_sort_order
  on public.projects (sort_order asc, created_at desc);

create index if not exists idx_projects_public_sort_order
  on public.projects (is_visible, is_featured, sort_order asc, created_at desc);
