-- media_outlets: recreate owner policies explicitly scoped to the authenticated role
DROP POLICY IF EXISTS "Owner can insert media outlets" ON public.media_outlets;
DROP POLICY IF EXISTS "Owner can update media outlets" ON public.media_outlets;
DROP POLICY IF EXISTS "Owner can delete media outlets" ON public.media_outlets;
DROP POLICY IF EXISTS "Owner can view all media outlets" ON public.media_outlets;

CREATE POLICY "Owner can insert media outlets" ON public.media_outlets
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update media outlets" ON public.media_outlets
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete media outlets" ON public.media_outlets
  FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can view all media outlets" ON public.media_outlets
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

-- parcours_entries: same hardening (currently granted to the public role)
DROP POLICY IF EXISTS "Owner can insert parcours entries" ON public.parcours_entries;
DROP POLICY IF EXISTS "Owner can update parcours entries" ON public.parcours_entries;
DROP POLICY IF EXISTS "Owner can delete parcours entries" ON public.parcours_entries;
DROP POLICY IF EXISTS "Owner can view all parcours entries" ON public.parcours_entries;

CREATE POLICY "Owner can insert parcours entries" ON public.parcours_entries
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update parcours entries" ON public.parcours_entries
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete parcours entries" ON public.parcours_entries
  FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can view all parcours entries" ON public.parcours_entries
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

-- parcours_facts: same hardening
DROP POLICY IF EXISTS "Owner can insert parcours facts" ON public.parcours_facts;
DROP POLICY IF EXISTS "Owner can update parcours facts" ON public.parcours_facts;
DROP POLICY IF EXISTS "Owner can delete parcours facts" ON public.parcours_facts;
DROP POLICY IF EXISTS "Owner can view all parcours facts" ON public.parcours_facts;

CREATE POLICY "Owner can insert parcours facts" ON public.parcours_facts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update parcours facts" ON public.parcours_facts
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete parcours facts" ON public.parcours_facts
  FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can view all parcours facts" ON public.parcours_facts
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);