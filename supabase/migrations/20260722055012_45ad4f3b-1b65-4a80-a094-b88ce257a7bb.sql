
ALTER TABLE public.media_outlets ADD COLUMN IF NOT EXISTS content_type TEXT NOT NULL DEFAULT 'articles';

ALTER TABLE public.instagram_posts ADD COLUMN IF NOT EXISTS outlet TEXT;
ALTER TABLE public.instagram_posts ADD COLUMN IF NOT EXISTS date DATE;

ALTER TABLE public.podcast_episodes ADD COLUMN IF NOT EXISTS outlet TEXT;
ALTER TABLE public.podcast_episodes ADD COLUMN IF NOT EXISTS date DATE;

UPDATE public.instagram_posts SET outlet = 'sciences-po-tv' WHERE outlet IS NULL;
UPDATE public.instagram_posts SET date = created_at::date WHERE date IS NULL;

UPDATE public.podcast_episodes SET outlet = 'radio-germaine' WHERE outlet IS NULL;
UPDATE public.podcast_episodes SET date = created_at::date WHERE date IS NULL;

INSERT INTO public.media_outlets (slug, content_type, eyebrow, title, place, period, is_published)
VALUES
  ('sciences-po-tv', 'instagram', '02 — CRÉATEUR DE CONTENU', 'Sciences Po TV', 'Chronique 2027', 'SEPT. 2025 — MAI 2026', true),
  ('radio-germaine', 'podcast', '04 — Producteur podcast', 'Radio Germaine', 'Abroad — Saison 3', 'SEPT. 2024 — MAI 2025', true)
ON CONFLICT (slug) DO NOTHING;
