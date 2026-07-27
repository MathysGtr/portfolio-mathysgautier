CREATE TABLE public.parcours_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('journalisme','autres','engagements','formations')),
  period TEXT NOT NULL,
  duration TEXT,
  role TEXT NOT NULL,
  place TEXT NOT NULL,
  type TEXT,
  city TEXT,
  logo_url TEXT,
  logo_alt TEXT,
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  href TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.parcours_facts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('competences','langues')),
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.parcours_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parcours_entries TO authenticated;
GRANT ALL ON public.parcours_entries TO service_role;
GRANT SELECT ON public.parcours_facts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.parcours_facts TO authenticated;
GRANT ALL ON public.parcours_facts TO service_role;

ALTER TABLE public.parcours_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcours_facts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published parcours entries" ON public.parcours_entries FOR SELECT USING (is_published = true);
CREATE POLICY "Owner can view all parcours entries" ON public.parcours_entries FOR SELECT USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can insert parcours entries" ON public.parcours_entries FOR INSERT WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update parcours entries" ON public.parcours_entries FOR UPDATE USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid) WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete parcours entries" ON public.parcours_entries FOR DELETE USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE POLICY "Public can view published parcours facts" ON public.parcours_facts FOR SELECT USING (is_published = true);
CREATE POLICY "Owner can view all parcours facts" ON public.parcours_facts FOR SELECT USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can insert parcours facts" ON public.parcours_facts FOR INSERT WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can update parcours facts" ON public.parcours_facts FOR UPDATE USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid) WITH CHECK (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);
CREATE POLICY "Owner can delete parcours facts" ON public.parcours_facts FOR DELETE USING (auth.uid() = 'b06ca5ae-8294-4c34-a9f6-67134ce8e4a7'::uuid);

CREATE TRIGGER update_parcours_entries_updated_at BEFORE UPDATE ON public.parcours_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_parcours_facts_updated_at BEFORE UPDATE ON public.parcours_facts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.parcours_entries (category, period, duration, role, place, type, city, href, bullets, display_order, is_published) VALUES
('journalisme','Mai 2026 — Juillet 2026','3 mois','Datajournaliste','Le Parisien','stage','Paris, 75015','/portfolio#section-parisien','["Veille, recherche de sujets et de jeux de données traités ensuite sur R.","Rédaction d’articles (décryptages, récit-molette, module interactif) parus en ligne."]'::jsonb,1,true),
('journalisme','Juin 2025 — Juillet 2025','2 mois','Journaliste PQR','Citoyens.com','stage','Nogent-sur-Marne, 94130','/portfolio#section-citoyens','["Réalisation d’une quinzaine de reportages dans le Val-de-Marne et en Seine-Saint-Denis (santé, initiatives, culture, sécurité).","Recherche et vérification d’informations, interviews, reportages, photographies, enquêtes, rédaction, participation aux conférences de rédaction."]'::jsonb,2,true),
('journalisme','Janvier 2019','1 semaine','Observation en milieu professionnel','France Télévisions','stage','Paris, 75015',NULL,'["Suivi de deux journalistes : Justine Weyl (reportage sur le prélèvement à la source) et Linh-Lan Dao (reportage sous forme de dessins)."]'::jsonb,3,true),
('autres','Sept. 2025 — Mai 2026','9 mois','Étudiant relais et ambassadeur','Université Paris Cité','job étudiant','Paris, 75013',NULL,'["Accompagnement des étudiant·e·s sur les questions relatives aux bourses et au logement.","Contribution à l’organisation d’évènements visant à l’intégration des étudiant·e·s."]'::jsonb,1,true),
('autres','Mai 2023 — Avril 2024','12 mois','Parcours civique','e-Enfance / 3018','stage','Paris, 75002',NULL,'["Collaboration à la construction du plaidoyer de l’association.","Support aux actions de communication et prise en charge de projets concernant les risques des usages numériques."]'::jsonb,2,true),
('engagements','Sept. 2025 — Mai 2026','9 mois','Pôle « Chronique 2027 »','Sciences Po TV',NULL,'Paris, 75007','/portfolio#section-chronique','["Réalisation de capsules vidéo sur les élections municipales de 2026 pour le compte Instagram du média."]'::jsonb,1,true),
('engagements','Sept. 2024 — Mai 2025','9 mois','Producteur du podcast « Abroad »','Radio Germaine',NULL,'Paris, 75007','/portfolio#section-abroad','["Préparation et animation de 18 émissions en autonomie.","Modernisation de la ligne éditoriale du podcast, davantage tournée vers l’actualité."]'::jsonb,2,true),
('formations','2026 — 2028','2 ans','Master de journalisme','École de Journalisme de Sciences Po Paris',NULL,'Paris, 75007',NULL,'[]'::jsonb,1,true),
('formations','2022 — 2026','4 ans','BASc « Algorithmes et décisions »','Sciences Po Paris & Université Paris Cité',NULL,'Paris, 75007 & 75013',NULL,'["Sciences Po Paris : GPA 4.0 / 4.0, mention « Cum Laude » (Top 10 %) en 2e année.","Université Paris Cité : mention « Très bien » en L1, L2 et L3."]'::jsonb,2,true),
('formations','2024 — 2025','1 an','Échange universitaire — Politics, Media and Communication','University of Helsinki',NULL,'Helsinki, Finlande',NULL,'[]'::jsonb,3,true);

INSERT INTO public.parcours_facts (category, label, value, display_order, is_published) VALUES
('competences','Programmation','R · Python · SQL',1,true),
('competences','Montage','Adobe Premiere Pro · Audacity',2,true),
('competences','Autre','Permis B (en cours d’obtention)',3,true),
('langues','Français','Langue maternelle',1,true),
('langues','Anglais','Avancé — B2+ / C1',2,true),
('langues','Italien','Intermédiaire — B1+',3,true);