DROP POLICY IF EXISTS "Public can read article images" ON storage.objects;

CREATE POLICY "Public can read published article images"
ON storage.objects FOR SELECT
TO public
USING (
  bucket_id = 'article-images'
  AND (
    EXISTS (SELECT 1 FROM public.articles a WHERE a.is_published AND a.image_url LIKE '%' || storage.objects.name)
    OR EXISTS (SELECT 1 FROM public.highlights h WHERE h.is_published AND h.image_url LIKE '%' || storage.objects.name)
    OR EXISTS (SELECT 1 FROM public.parcours_entries p WHERE p.is_published AND p.logo_url LIKE '%' || storage.objects.name)
  )
);

CREATE POLICY "Owner can read all article images"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'article-images'
  AND auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid
);