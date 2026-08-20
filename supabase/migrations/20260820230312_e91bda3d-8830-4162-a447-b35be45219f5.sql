ALTER TABLE public.articles DROP CONSTRAINT IF EXISTS articles_access_check;
UPDATE public.articles SET access = 'Premium' WHERE access = 'Abonnés';
ALTER TABLE public.articles ADD CONSTRAINT articles_access_check CHECK (access IN ('Gratuit','Premium'));