-- ============================================================================
-- Support partial capture dates on public.photos:
--   - 'year'  (e.g. 2024 -> stored as 2024-01-01 with precision 'year')
--   - 'month' (e.g. Nov 2024 -> stored as 2024-11-01 with precision 'month')
--   - 'day'   (e.g. 16 Nov 2024 -> stored as 2024-11-16 with precision 'day')
-- Keeps capture_date as a native DATE column so chronological indexing and
-- sorting (capture_date DESC NULLS LAST) continue to work seamlessly.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

alter table public.photos
  add column if not exists capture_date_precision text;

update public.photos
set capture_date_precision = 'day'
where capture_date is not null
  and capture_date_precision is null;

alter table public.photos
  drop constraint if exists photos_capture_date_precision_valid;

alter table public.photos
  add constraint photos_capture_date_precision_valid check (
    (capture_date is null and capture_date_precision is null)
    or (
      capture_date is not null
      and capture_date_precision in ('year', 'month', 'day')
    )
  );

notify pgrst, 'reload schema';
