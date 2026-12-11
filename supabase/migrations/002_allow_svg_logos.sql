-- ============================================================================
-- Allow SVG uploads (`image/svg+xml`) in the `portfolio-media` Storage bucket
-- for company, institution, and organization logos.
-- Application-level upload validation restricts SVGs strictly to logo folders
-- (`logos/companies/`, `logos/education/`, `logos/organizations/`) and
-- sanitizes/optimizes SVG XML before uploading.
-- Executable directly in the Supabase SQL Editor (idempotent).
-- ============================================================================

update storage.buckets
set allowed_mime_types = array[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml'
]
where id = 'portfolio-media';
