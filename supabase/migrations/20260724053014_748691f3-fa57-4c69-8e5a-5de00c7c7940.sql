-- Restrict articles write policies to owner
DROP POLICY "Authenticated can insert articles" ON public.articles;
DROP POLICY "Authenticated can update articles" ON public.articles;
DROP POLICY "Authenticated can delete articles" ON public.articles;
DROP POLICY "Authenticated can view all articles" ON public.articles;

CREATE POLICY "Owner can view all articles" ON public.articles
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can insert articles" ON public.articles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update articles" ON public.articles
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete articles" ON public.articles
  FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

-- Restrict dataviz_projects write policies to owner
DROP POLICY "Authenticated can insert dataviz" ON public.dataviz_projects;
DROP POLICY "Authenticated can update dataviz" ON public.dataviz_projects;
DROP POLICY "Authenticated can delete dataviz" ON public.dataviz_projects;
DROP POLICY "Authenticated can view all dataviz" ON public.dataviz_projects;

CREATE POLICY "Owner can view all dataviz" ON public.dataviz_projects
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can insert dataviz" ON public.dataviz_projects
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update dataviz" ON public.dataviz_projects
  FOR UPDATE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid)
  WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete dataviz" ON public.dataviz_projects
  FOR DELETE TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

-- Recreate media_outlets owner policies restricted to authenticated role
DROP POLICY "Owner can view all media outlets" ON public.media_outlets;
DROP POLICY "Owner can insert media outlets" ON public.media_outlets;
DROP POLICY "Owner can update media outlets" ON public.media_outlets;
DROP POLICY "Owner can delete media outlets" ON public.media_outlets;

CREATE POLICY "Owner can view all media outlets" ON public.media_outlets
  FOR SELECT TO authenticated
  USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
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