import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";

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
  const [removeFactor, setRemoveFactor] = useState<Factor | null>(null);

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
    if (busy || verified.length >= 2) return;
    setError(null);
    setBusy(true);
    try {
      // Nettoie d'éventuels enrôlements inachevés
      for (const f of factors.filter((f) => f.status !== "verified")) {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
        if (error) throw error;
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `${verified.length ? "Appareil de secours" : "Appareil principal"} — ${new Date().toLocaleString("fr-FR")} (${Date.now()})`,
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
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      setRemoveFactor(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de retirer cet appareil.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelEnroll() {
    if (!enroll || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: enroll.id });
      if (error) throw error;
      setEnroll(null);
      setCode("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d’annuler l’activation.");
    } finally {
      setBusy(false);
    }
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
                onClick={() => { setError(null); setRemoveFactor(f); }}
                disabled={busy}
                className="rounded-md border border-border px-3 py-1 text-xs hover:bg-muted disabled:opacity-50"
              >
                Désactiver
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {!loading && (enroll ? (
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
            aria-label="Code à 6 chiffres"
            maxLength={6}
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
              onClick={() => void cancelEnroll()}
              disabled={busy}
              className="rounded-md border border-border px-4 py-2 text-sm"
            >
              Annuler
            </button>
          </div>
        </form>
      ) : verified.length < 2 ? (
        <button
          type="button"
          onClick={() => void startEnroll()}
          disabled={busy}
          className="mt-4 rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
        >
          {verified.length ? "Ajouter un appareil de secours" : "Activer la double authentification"}
        </button>
      ) : null)}

      {!loading && verified.length === 1 && (
        <p className="mt-2 text-sm text-muted-foreground">
          Enregistre un second appareil pour pouvoir te connecter si le premier est indisponible.
        </p>
      )}

      <AlertDialog open={!!removeFactor} onOpenChange={(open) => { if (!open && !busy) setRemoveFactor(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer cet appareil ?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeFactor?.friendly_name ?? "Application d’authentification"} ne pourra plus générer de code pour ce compte.
              {verified.length <= 1
                ? " Il s’agit du dernier appareil : les modifications seront bloquées jusqu’à l’activation d’un nouvel appareil."
                : " L’autre appareil restera utilisable pour la double authentification."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Annuler</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(event) => {
              event.preventDefault();
              if (removeFactor) void remove(removeFactor.id);
            }}>Confirmer la désactivation</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
