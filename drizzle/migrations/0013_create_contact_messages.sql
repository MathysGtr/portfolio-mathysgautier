-- Messages du formulaire de contact, lisibles uniquement dans /redaction.
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text CHECK (char_length(email) <= 254),
  phone text CHECK (char_length(phone) <= 30),
  outlet text CHECK (char_length(outlet) <= 120),
  deadline text CHECK (char_length(deadline) <= 80),
  subject text NOT NULL CHECK (char_length(subject) <= 150),
  message text NOT NULL CHECK (char_length(message) <= 3000),
  read_at timestamptz
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Les visiteurs n'ont aucun accès direct : seul le serveur du site enregistre les messages.
REVOKE ALL ON public.contact_messages FROM anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

CREATE POLICY messages_owner_read ON public.contact_messages
  FOR SELECT TO authenticated USING ((SELECT public.editorial_session_is_active()));
CREATE POLICY messages_owner_update ON public.contact_messages
  FOR UPDATE TO authenticated
  USING ((SELECT public.editorial_session_is_active()))
  WITH CHECK ((SELECT public.editorial_session_is_active()));
CREATE POLICY messages_owner_delete ON public.contact_messages
  FOR DELETE TO authenticated USING ((SELECT public.editorial_session_is_active()));

-- Règle du projet : double authentification exigée sur chaque table (politiques restrictives).
CREATE POLICY mfa_requise_lecture_privee ON public.contact_messages
  AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT public.editorial_session_is_active()));
CREATE POLICY mfa_requise_update ON public.contact_messages
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING ((SELECT public.editorial_session_is_active()))
  WITH CHECK ((SELECT public.editorial_session_is_active()));
CREATE POLICY mfa_requise_delete ON public.contact_messages
  AS RESTRICTIVE FOR DELETE TO authenticated USING ((SELECT public.editorial_session_is_active()));
