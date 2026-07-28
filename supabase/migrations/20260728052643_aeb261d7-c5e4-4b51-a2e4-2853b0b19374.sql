CREATE TABLE public.parcours_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  label text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.parcours_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parcours_categories TO authenticated;
GRANT ALL ON public.parcours_categories TO service_role;

ALTER TABLE public.parcours_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view parcours categories" ON public.parcours_categories FOR SELECT USING (true);
CREATE POLICY "Owner can insert parcours categories" ON public.parcours_categories FOR INSERT TO authenticated WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update parcours categories" ON public.parcours_categories FOR UPDATE TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid) WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete parcours categories" ON public.parcours_categories FOR DELETE TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_parcours_categories_updated_at BEFORE UPDATE ON public.parcours_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.parcours_categories (slug, label, display_order) VALUES
  ('journalisme', 'Expériences journalistiques', 1),
  ('autres', 'Autres expériences', 2),
  ('engagements', 'Engagements bénévoles dans les médias', 3),
  ('formations', 'Formations', 4);
