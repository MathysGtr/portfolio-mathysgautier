import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/redaction/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Rédaction — Tableau de bord" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/redaction" });
    }
    return { user: data.user };
  },
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/redaction", replace: true });
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-16">
      <p className="eyebrow text-copper">Espace privé</p>
      <div className="mt-4 flex items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">Tableau de bord</h1>
        <button
          onClick={handleSignOut}
          className="rounded-md border border-border px-3 py-1.5 text-xs uppercase tracking-widest hover:bg-paper"
        >
          Se déconnecter
        </button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Connecté en tant que {user.email}.</p>
    </section>
  );
}
