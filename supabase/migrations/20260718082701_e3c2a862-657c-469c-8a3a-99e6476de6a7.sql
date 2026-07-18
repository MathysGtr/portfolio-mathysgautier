CREATE TABLE public.instagram_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  excerpt text,
  reel_url text NOT NULL,
  display_order integer,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.instagram_posts TO authenticated;
GRANT SELECT ON public.instagram_posts TO anon;
GRANT ALL ON public.instagram_posts TO service_role;

ALTER TABLE public.instagram_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published instagram posts"
  ON public.instagram_posts FOR SELECT
  TO public
  USING (is_published = true);

CREATE POLICY "Owner can view all instagram posts"
  ON public.instagram_posts FOR SELECT
  TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can insert instagram posts"
  ON public.instagram_posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can update instagram posts"
  ON public.instagram_posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can delete instagram posts"
  ON public.instagram_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_instagram_posts_updated_at
  BEFORE UPDATE ON public.instagram_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();