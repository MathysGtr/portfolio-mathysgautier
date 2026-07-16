
CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql SET search_path = public;

-- articles
CREATE TABLE public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  excerpt TEXT,
  href TEXT,
  date DATE,
  outlet TEXT NOT NULL CHECK (outlet IN ('parisien','citoyens')),
  section TEXT CHECK (section IN ('Articles','Dossiers')),
  access TEXT NOT NULL CHECK (access IN ('Abonnés','Gratuit')),
  favorite BOOLEAN NOT NULL DEFAULT false,
  coauthor TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published articles" ON public.articles FOR SELECT USING (is_published = true);
CREATE POLICY "Authenticated can view all articles" ON public.articles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert articles" ON public.articles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update articles" ON public.articles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete articles" ON public.articles FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_articles_updated_at BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- dataviz_projects
CREATE TABLE public.dataviz_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  date_label TEXT,
  description TEXT,
  tools TEXT[] NOT NULL DEFAULT '{}',
  charts JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.dataviz_projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dataviz_projects TO authenticated;
GRANT ALL ON public.dataviz_projects TO service_role;
ALTER TABLE public.dataviz_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published dataviz" ON public.dataviz_projects FOR SELECT USING (is_published = true);
CREATE POLICY "Authenticated can view all dataviz" ON public.dataviz_projects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert dataviz" ON public.dataviz_projects FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update dataviz" ON public.dataviz_projects FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete dataviz" ON public.dataviz_projects FOR DELETE TO authenticated USING (true);
CREATE TRIGGER update_dataviz_projects_updated_at BEFORE UPDATE ON public.dataviz_projects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
