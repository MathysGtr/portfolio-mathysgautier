ALTER TABLE public.article_views DROP CONSTRAINT IF EXISTS article_views_article_id_fkey;
ALTER TABLE public.article_views RENAME TO content_views;
ALTER TABLE public.content_views RENAME COLUMN article_id TO content_id;
ALTER TABLE public.content_views ADD COLUMN content_type text NOT NULL DEFAULT 'article';
ALTER TABLE public.content_views ADD CONSTRAINT content_views_content_type_check CHECK (content_type IN ('article','instagram','podcast'));
CREATE INDEX IF NOT EXISTS content_views_content_idx ON public.content_views (content_type, content_id, viewed_at);

DROP POLICY IF EXISTS "Anyone can record a view" ON public.content_views;
DROP POLICY IF EXISTS "Owner can delete article views" ON public.content_views;
DROP POLICY IF EXISTS "Owner can update article views" ON public.content_views;
DROP POLICY IF EXISTS "Owner can view article views" ON public.content_views;

GRANT INSERT ON public.content_views TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_views TO authenticated;
GRANT ALL ON public.content_views TO service_role;

CREATE POLICY "Anyone can record a view" ON public.content_views FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Owner can view content views" ON public.content_views FOR SELECT TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update content views" ON public.content_views FOR UPDATE TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid) WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete content views" ON public.content_views FOR DELETE TO authenticated USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);