CREATE TABLE public.article_views (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  viewed_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT INSERT ON public.article_views TO anon;
GRANT INSERT, SELECT ON public.article_views TO authenticated;
GRANT ALL ON public.article_views TO service_role;

ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can record a view"
ON public.article_views FOR INSERT TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Owner can view article views"
ON public.article_views FOR SELECT TO authenticated
USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can update article views"
ON public.article_views FOR UPDATE TO authenticated
USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Owner can delete article views"
ON public.article_views FOR DELETE TO authenticated
USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE INDEX article_views_article_id_viewed_at_idx ON public.article_views (article_id, viewed_at DESC);