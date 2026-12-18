DO $$
DECLARE
  t record;
  aal2 constant text := '((select auth.jwt() ->> ''aal'') = ''aal2'')';
BEGIN
  FOR t IN
    SELECT n.nspname AS s, c.relname AS r
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r' AND c.relrowsecurity
      AND (n.nspname = 'public' OR (n.nspname = 'storage' AND c.relname = 'objects'))
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "mfa_requise_insert" ON %I.%I', t.s, t.r);
    EXECUTE format('DROP POLICY IF EXISTS "mfa_requise_update" ON %I.%I', t.s, t.r);
    EXECUTE format('DROP POLICY IF EXISTS "mfa_requise_delete" ON %I.%I', t.s, t.r);
    EXECUTE format('CREATE POLICY "mfa_requise_insert" ON %I.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK %s', t.s, t.r, aal2);
    EXECUTE format('CREATE POLICY "mfa_requise_update" ON %I.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING %s WITH CHECK %s', t.s, t.r, aal2, aal2);
    EXECUTE format('CREATE POLICY "mfa_requise_delete" ON %I.%I AS RESTRICTIVE FOR DELETE TO authenticated USING %s', t.s, t.r, aal2);
  END LOOP;
END $$;