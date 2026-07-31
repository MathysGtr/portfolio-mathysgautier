ALTER TABLE public.media_outlets
  ALTER COLUMN content_type DROP DEFAULT,
  ALTER COLUMN content_type TYPE text[] USING ARRAY[content_type],
  ALTER COLUMN content_type SET DEFAULT ARRAY['articles']::text[];