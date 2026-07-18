CREATE TABLE public.podcast_episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_label text NOT NULL,
  title text NOT NULL,
  excerpt text,
  apple_url text,
  spotify_url text,
  duration text,
  display_order integer,
  is_published boolean NOT NULL DEFAULT false,
  favorite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.podcast_episodes TO authenticated;
GRANT SELECT ON public.podcast_episodes TO anon;
GRANT ALL ON public.podcast_episodes TO service_role;

ALTER TABLE public.podcast_episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published podcast episodes"
  ON public.podcast_episodes FOR SELECT TO public
  USING (is_published = true);

CREATE POLICY "Owner can view all podcast episodes"
  ON public.podcast_episodes FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can insert podcast episodes"
  ON public.podcast_episodes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can update podcast episodes"
  ON public.podcast_episodes FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can delete podcast episodes"
  ON public.podcast_episodes FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_podcast_episodes_updated_at
  BEFORE UPDATE ON public.podcast_episodes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();