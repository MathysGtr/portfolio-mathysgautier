-- Writes require the current editorial session to still exist, not only an aal2 token.
-- editorial_session_is_active() already checks owner, aal2 and the auth.sessions row.
-- UPDATE keeps its aal2 USING clause so a revoked session raises an error instead of
-- silently matching no row.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'public.articles','public.content_views','public.dataviz_projects','public.highlights',
    'public.instagram_posts','public.media_outlets','public.parcours_categories',
    'public.parcours_entries','public.parcours_facts','public.podcast_episodes',
    'public.projets','storage.objects'
  ] LOOP
    EXECUTE format('ALTER POLICY mfa_requise_insert ON %s WITH CHECK ((SELECT public.editorial_session_is_active()))', t);
    EXECUTE format('ALTER POLICY mfa_requise_update ON %s WITH CHECK ((SELECT public.editorial_session_is_active()))', t);
    EXECUTE format('ALTER POLICY mfa_requise_delete ON %s USING ((SELECT public.editorial_session_is_active()))', t);
  END LOOP;
END $$;