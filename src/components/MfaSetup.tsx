import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Factor = { id: string; status: string; friendly_name?: string };

/**
 * Gestion du second facteur (TOTP) pour l'espace rédaction.
 * Permet d'enrôler une application d'authentification (Google Authenticator,
 * 1Password, Raivo…) et de la retirer.
 */
export function MfaSetup() {
  const [factors, setFactors] = useState<Factor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) setError(error.message);
    else setFactors((data?.totp ?? []) as Factor[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const verified = factors.filter((f) => f.status === "verified");

  async function startEnroll() {
    setError(null);
    setBusy(true);
    try {
      // Nettoie d'éventuels enrôlements inachevés
      for (const f of factors.filter((f) => f.status !== "verified")) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Authenticator ${new Date().toLocaleDateString("fr-FR")}`,
      });
      if (error) throw error;
      setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setBusy(false);
    }
  }

  async function confirmEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!enroll) return;
    setError(null);
    setBusy(true);
    try {
      const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({
        factorId: enroll.id,
      });
      if (cErr) throw cErr;
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId: enroll.id,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (vErr) throw vErr;
      setEnroll(null);
      setCode("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code invalide");
    } finally {
      setBusy(false);
    }
  }

  async function remove(factorId: string) {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (error) setError(error.message);
    await refresh();
    setBusy(false);
  }

  return (
    <div className="rounded-lg border border-border p-4">
      <h2 className="font-serif text-lg">Double authentification</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Un code à 6 chiffres, généré par ton application d’authentification, sera demandé à chaque
        connexion.
      </p>

      {loading ? (
        <p className="mt-3 text-sm text-muted-foreground">Chargement…</p>
      ) : verified.length > 0 ? (
        <div className="mt-4 space-y-2">
          {verified.map((f) => (
            <div key={f.id} className="flex items-center justify-between gap-4 text-sm">
              <span>✅ Activée — {f.friendly_name ?? "Application d’authentification"}</span>
              <button
                type="button"
                onClick={() => void remove(f.id)}
                disabled={busy}
                className="rounded-md border border-border px-3 py-1 text-xs hover:bg-muted disabled:opacity-50"
              >
                Désactiver
              </button>
            </div>
          ))}
        </div>
      ) : enroll ? (
        <form onSubmit={confirmEnroll} className="mt-4 space-y-3">
          <img src={enroll.qr} alt="QR code à scanner" className="h-44 w-44 bg-white p-2" />
          <p className="text-xs text-muted-foreground">
            Clé manuelle : <code className="break-all">{enroll.secret}</code>
          </p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Code à 6 chiffres"
            className="w-48 rounded-md border border-border bg-paper px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || code.trim().length < 6}
              className="rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
            >
              Activer
            </button>
            <button
              type="button"
              onClick={() => setEnroll(null)}
              className="rounded-md border border-border px-4 py-2 text-sm"
            >
              Annuler
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => void startEnroll()}
          disabled={busy}
          className="mt-4 rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
        >
          Activer la double authentification
        </button>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
