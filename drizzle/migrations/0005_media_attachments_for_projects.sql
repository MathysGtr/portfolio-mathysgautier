DROP POLICY IF EXISTS "Visitors read media of published content" ON storage.objects;
CREATE POLICY "Visitors read media of published content" ON storage.objects FOR SELECT TO anon, authenticated USING (
  bucket_id = 'article-images' AND (
    EXISTS (SELECT 1 FROM public.articles a WHERE a.is_published = true AND a.image_url = '/api/public/media/' || storage.objects.name)
    OR EXISTS (SELECT 1 FROM public.highlights h WHERE h.is_published = true AND h.image_url = '/api/public/media/' || storage.objects.name)
    OR EXISTS (SELECT 1 FROM public.dataviz_projects d WHERE d.is_published = true AND d.charts @> jsonb_build_array(jsonb_build_object('url', '/api/public/media/' || storage.objects.name)))
    OR EXISTS (SELECT 1 FROM public.projets p WHERE p.is_published = true AND p.charts @> jsonb_build_array(jsonb_build_object('url', '/api/public/media/' || storage.objects.name)))
  )
);