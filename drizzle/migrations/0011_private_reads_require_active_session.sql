DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['articles','dataviz_projects','highlights','instagram_posts','media_outlets','parcours_entries','parcours_facts','podcast_episodes','projets'] LOOP
    EXECUTE format('ALTER POLICY mfa_requise_lecture_privee ON public.%I USING (is_published OR (SELECT public.editorial_session_is_active()))', t);
  END LOOP;
END $$;

CREATE POLICY mfa_requise_lecture_privee ON public.content_views AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT public.editorial_session_is_active()));

ALTER POLICY mfa_requise_lecture_privee ON storage.objects USING ((SELECT public.editorial_session_is_active()) OR (bucket_id = 'article-images' AND public.is_public_media(name)));

DO $$
DECLARE t text; published bigint; total bigint; actual bigint; sid uuid;
  owner constant text := 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7';
BEGIN
  SELECT s.id INTO sid FROM auth.sessions s
   WHERE s.user_id = owner::uuid AND (s.not_after IS NULL OR s.not_after > now()) LIMIT 1;
  FOREACH t IN ARRAY ARRAY['articles','dataviz_projects','highlights','instagram_posts','media_outlets','parcours_entries','parcours_facts','podcast_episodes','projets'] LOOP
    EXECUTE format('SELECT count(*), count(*) FILTER (WHERE is_published) FROM public.%I', t) INTO total, published;
    -- Verified token whose session no longer exists (signed out).
    PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal2', 'session_id', gen_random_uuid())::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
    EXECUTE 'RESET ROLE';
    IF actual <> published THEN RAISE EXCEPTION 'Signed-out token reads % rows on %, expected %', actual, t, published; END IF;
    IF sid IS NOT NULL THEN
      PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal2', 'session_id', sid)::text, true);
      EXECUTE 'SET LOCAL ROLE authenticated';
      EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
      EXECUTE 'RESET ROLE';
      IF actual <> total THEN RAISE EXCEPTION 'Active owner session cannot read all rows on %', t; END IF;
    END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', owner, 'role', 'authenticated', 'aal', 'aal2', 'session_id', gen_random_uuid())::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO actual FROM public.content_views;
  EXECUTE 'RESET ROLE';
  IF actual <> 0 THEN RAISE EXCEPTION 'Signed-out token reads view analytics'; END IF;
  PERFORM set_config('request.jwt.claims', '{}', true);
END $$;