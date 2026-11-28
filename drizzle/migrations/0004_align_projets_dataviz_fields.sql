ALTER TABLE public.projets
 ADD COLUMN publication_type text,
 ADD COLUMN date_label text,
 ADD COLUMN tools text[] NOT NULL DEFAULT '{}'::text[],
 ADD COLUMN charts jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.projets ALTER COLUMN visualization_type SET DEFAULT 'datawrapper';
UPDATE public.projets SET publication_type = theme,
 charts = CASE WHEN visualization_type = 'datawrapper' AND chart IS NOT NULL THEN jsonb_build_array(chart || '{"kind":"chart"}'::jsonb) ELSE '[]'::jsonb END;
