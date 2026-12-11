-- ============================================================================
-- Photograph likes support on public.photos:
--   - Adds non-negative `likes_count` column (default 0)
--   - Adds index for efficient "Most liked" sorting
--   - Exposes atomic `toggle_photo_like(p_photo_id, p_delta)` RPC (SECURITY DEFINER)
--     so public visitors can increment/decrement likes on visible photos only,
--     without granting direct UPDATE permissions on public.photos via RLS.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

alter table public.photos
  add column if not exists likes_count integer not null default 0;

alter table public.photos
  drop constraint if exists photos_likes_count_non_negative;

alter table public.photos
  add constraint photos_likes_count_non_negative check (likes_count >= 0);

create index if not exists idx_photos_likes_count
  on public.photos (likes_count desc, capture_date desc nulls last)
  where is_visible = true;

create or replace function public.toggle_photo_like(
  p_photo_id uuid,
  p_delta integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new_count integer;
begin
  if p_delta not in (-1, 1) then
    raise exception 'Invalid like delta';
  end if;

  if not (select public.is_section_visible('photography')) then
    return null;
  end if;

  update public.photos
  set likes_count = greatest(0, likes_count + p_delta)
  where id = p_photo_id
    and is_visible = true
  returning likes_count into v_new_count;

  return v_new_count;
end;
$$;

revoke all on function public.toggle_photo_like(uuid, integer) from public;
grant execute on function public.toggle_photo_like(uuid, integer) to anon, authenticated;

notify pgrst, 'reload schema';
