CREATE FUNCTION public.is_public_media(media_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT COALESCE(media_name ~* '^[0-9a-f-]{36}\.(webp|mp4|webm|mov)$', false)
    AND (
      EXISTS (
        SELECT 1 FROM public.articles a
        WHERE a.is_published = true
          AND a.image_url = '/api/public/media/' || media_name
      )
      OR EXISTS (
        SELECT 1 FROM public.highlights h
        WHERE h.is_published = true
          AND h.image_url = '/api/public/media/' || media_name
      )
      OR EXISTS (
        SELECT 1 FROM public.dataviz_projects d
        WHERE d.is_published = true
          AND d.charts @> jsonb_build_array(jsonb_build_object('url', '/api/public/media/' || media_name))
      )
      OR EXISTS (
        SELECT 1 FROM public.projets p
        WHERE p.is_published = true
          AND p.charts @> jsonb_build_array(jsonb_build_object('url', '/api/public/media/' || media_name))
      )
    );
$$;

REVOKE ALL ON FUNCTION public.is_public_media(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_public_media(text) TO anon, authenticated;