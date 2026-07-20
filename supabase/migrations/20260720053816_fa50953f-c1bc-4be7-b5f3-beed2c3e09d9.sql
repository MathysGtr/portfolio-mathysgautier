
CREATE TABLE public.media_outlets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  eyebrow text NOT NULL,
  title text NOT NULL,
  place text,
  period text NOT NULL,
  display_order integer,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.media_outlets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_outlets TO authenticated;
GRANT ALL ON public.media_outlets TO service_role;

ALTER TABLE public.media_outlets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published media outlets"
  ON public.media_outlets FOR SELECT
  USING (is_published = true);

CREATE POLICY "Owner can view all media outlets"
  ON public.media_outlets FOR SELECT
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can insert media outlets"
  ON public.media_outlets FOR INSERT
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can update media outlets"
  ON public.media_outlets FOR UPDATE
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can delete media outlets"
  ON public.media_outlets FOR DELETE
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_media_outlets_updated_at
  BEFORE UPDATE ON public.media_outlets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.media_outlets (slug, eyebrow, title, place, period, display_order, is_published) VALUES
  ('parisien', '01 — Stage datajournalisme', 'Le Parisien', 'Service data et innovation', 'MAI 2026 — JUILLET 2026', 1, true),
  ('citoyens', '03 — Stage PQR', 'Citoyens.com', NULL, 'JUIN 2025 — JUILLET 2025', 3, true);

ALTER TABLE public.articles DROP CONSTRAINT IF EXISTS articles_outlet_check;
