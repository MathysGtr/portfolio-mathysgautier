import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/redaction/")({
  head: () => ({
    meta: [{ title: "Rédaction" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: RedactionAuth,
});

function RedactionAuth() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/redaction/dashboard", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate({ to: "/redaction/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6 py-16">
      <p className="eyebrow text-copper">Espace privé</p>
      <h1 className="mt-4 font-serif text-4xl">Rédaction</h1>
      <p className="mt-2 text-sm text-muted-foreground">Connexion à l'espace de rédaction.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div>
          <label
            className="block text-xs uppercase tracking-widest text-muted-foreground"
            htmlFor="email"
          >
            E-mail
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-paper px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label
            className="block text-xs uppercase tracking-widest text-muted-foreground"
            htmlFor="password"
          >
            Mot de passe
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-border bg-paper px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
        >
          {loading ? "…" : "Se connecter"}
        </button>
      </form>
    </section>
  );
}
