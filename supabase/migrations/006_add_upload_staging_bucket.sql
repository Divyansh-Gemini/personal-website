-- ============================================================================
-- Private staging bucket (`portfolio-uploads-tmp`) for direct-to-Storage
-- admin raster image uploads (> 3.5 MB, up to 20 MiB) to bypass Vercel's
-- 4.5 MB serverless function request body limit.
--
-- Security & lifecycle guarantees:
-- - Bucket is PRIVATE (`public = false`) so raw unstripped photos (with EXIF
--   / GPS metadata) are never publicly readable.
-- - Only authenticated admins (`public.is_admin()`) can create signed upload
--   URLs, download staged objects for server-side Sharp processing, and delete
--   staged objects.
-- - Bucket enforces raster-only MIME types (no SVG) and a 20 MiB raw ceiling,
--   while optimized output in `portfolio-media` remains capped at 10 MiB.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-uploads-tmp',
  'portfolio-uploads-tmp',
  false,
  20971520, -- 20 MiB raw raster input limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can view staged uploads" on storage.objects;
create policy "Admins can view staged uploads"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'portfolio-uploads-tmp'
    and (select public.is_admin())
  );

drop policy if exists "Admins can upload staged uploads" on storage.objects;
create policy "Admins can upload staged uploads"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'portfolio-uploads-tmp'
    and (select public.is_admin())
  );

drop policy if exists "Admins can delete staged uploads" on storage.objects;
create policy "Admins can delete staged uploads"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'portfolio-uploads-tmp'
    and (select public.is_admin())
  );
