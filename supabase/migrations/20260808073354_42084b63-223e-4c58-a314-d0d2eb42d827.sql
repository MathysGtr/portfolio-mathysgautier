CREATE TABLE public.highlights (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type text NOT NULL CHECK (content_type IN ('article','instagram','podcast')),
  content_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  project_presentation text,
  image_url text,
  image_credit text,
  image_alt text,
  is_published boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.highlights TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.highlights TO authenticated;
GRANT ALL ON public.highlights TO service_role;

ALTER TABLE public.highlights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published highlights"
  ON public.highlights FOR SELECT USING (is_published = true);
CREATE POLICY "Owner can view all highlights"
  ON public.highlights FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can insert highlights"
  ON public.highlights FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update highlights"
  ON public.highlights FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete highlights"
  ON public.highlights FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_highlights_updated_at
  BEFORE UPDATE ON public.highlights
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();