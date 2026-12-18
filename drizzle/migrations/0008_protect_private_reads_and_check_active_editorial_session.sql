DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['articles','dataviz_projects','highlights','instagram_posts','media_outlets','parcours_entries','parcours_facts','podcast_episodes','projets'] LOOP
    EXECUTE format('CREATE POLICY mfa_requise_lecture_privee ON public.%I AS RESTRICTIVE FOR SELECT TO authenticated USING (is_published OR (SELECT auth.jwt()->>''aal'') = ''aal2'')', t);
  END LOOP;
END $$;
CREATE POLICY mfa_requise_lecture_privee ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT auth.jwt()->>'aal') = 'aal2' OR (bucket_id = 'article-images' AND public.is_public_media(name)));
CREATE FUNCTION public.editorial_session_is_active() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT COALESCE(auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid
    AND auth.jwt()->>'aal' = 'aal2'
    AND EXISTS (
      SELECT 1 FROM auth.sessions s
      WHERE s.id::text = auth.jwt()->>'session_id'
        AND s.user_id = auth.uid()
        AND (s.not_after IS NULL OR s.not_after > now())
    ), false);
$$;
REVOKE ALL ON FUNCTION public.editorial_session_is_active() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editorial_session_is_active() TO authenticated;
COMMENT ON FUNCTION public.editorial_session_is_active() IS 'Checks only the current verified owner session; no caller-supplied identity and no session data returned.';
DO $$
DECLARE t text; expected bigint; actual bigint;
BEGIN
  FOREACH t IN ARRAY ARRAY['articles','dataviz_projects','highlights','instagram_posts','media_outlets','parcours_entries','parcours_facts','podcast_episodes','projets'] LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO expected;
    PERFORM set_config('request.jwt.claims', '{"sub":"b06ca5ae-8294-4c34-a9f6-67134ce8e4a7","role":"authenticated","aal":"aal1"}', true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    EXECUTE format('SELECT count(*) FROM public.%I WHERE NOT is_published', t) INTO actual;
    IF actual <> 0 THEN RAISE EXCEPTION 'Password-only draft read on %', t; END IF;
    EXECUTE 'RESET ROLE';
    PERFORM set_config('request.jwt.claims', '{"sub":"b06ca5ae-8294-4c34-a9f6-67134ce8e4a7","role":"authenticated","aal":"aal2"}', true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
    IF actual <> expected THEN RAISE EXCEPTION 'Verified owner cannot read all rows on %', t; END IF;
    IF public.editorial_session_is_active() THEN RAISE EXCEPTION 'Missing session accepted'; END IF;
    EXECUTE 'RESET ROLE';
  END LOOP;
  PERFORM set_config('request.jwt.claims', '{}', true);
END $$;