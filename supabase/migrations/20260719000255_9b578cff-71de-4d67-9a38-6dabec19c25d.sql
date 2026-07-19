
CREATE TABLE public.projets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  theme TEXT,
  description TEXT,
  visualization_type TEXT NOT NULL CHECK (visualization_type IN ('instagram','datawrapper')),
  instagram_url TEXT,
  chart JSONB,
  display_order INTEGER,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.projets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projets TO authenticated;
GRANT ALL ON public.projets TO service_role;

ALTER TABLE public.projets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published projets" ON public.projets
  FOR SELECT TO public USING (is_published = true);

CREATE POLICY "Owner can view all projets" ON public.projets
  FOR SELECT TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can insert projets" ON public.projets
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can update projets" ON public.projets
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can delete projets" ON public.projets
  FOR DELETE TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_projets_updated_at
  BEFORE UPDATE ON public.projets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
