INSERT INTO public.parcours_categories (slug, label, display_order)
SELECT 'competences', 'Compétences', 5
WHERE NOT EXISTS (SELECT 1 FROM public.parcours_categories WHERE slug='competences');
INSERT INTO public.parcours_categories (slug, label, display_order)
SELECT 'langues', 'Langues', 6
WHERE NOT EXISTS (SELECT 1 FROM public.parcours_categories WHERE slug='langues');