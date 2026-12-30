-- ============================================================================
-- Store optional wall-clock capture time (`HH:MM:SS`) extracted from EXIF
-- metadata on `public.photos` so same-day photographs sort chronologically
-- ("Latest first" / "Oldest first") by when they were actually shot.
--
-- Integrity & backwards compatibility:
-- - Existing photos keep `capture_time = null` and continue sorting smoothly.
-- - `capture_time` is only permitted when `capture_date_precision = 'day'`.
-- - Index `idx_photos_visibility_featured` is updated to include
--   `capture_time desc nulls last` right after `capture_date desc nulls last`.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

alter table public.photos
  add column if not exists capture_time time(0);

alter table public.photos
  drop constraint if exists photos_capture_time_valid;

alter table public.photos
  add constraint photos_capture_time_valid check (
    capture_time is null
    or capture_date_precision = 'day'
  );

drop index if exists public.idx_photos_visibility_featured;
create index if not exists idx_photos_visibility_featured
  on public.photos (
    is_visible,
    is_featured,
    capture_date desc nulls last,
    capture_time desc nulls last,
    created_at desc
  );

notify pgrst, 'reload schema';
