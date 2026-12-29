import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Mail, MailOpen, Phone, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const MESSAGES_KEY = ["contact-messages"] as const;

function useContactMessages() {
  return useQuery({
    queryKey: MESSAGES_KEY,
    queryFn: async () => {
      // Conservation limitée à 12 mois (voir /confidentialite).
      const limit = new Date();
      limit.setFullYear(limit.getFullYear() - 1);
      await supabase.from("contact_messages").delete().lt("created_at", limit.toISOString());
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: 60_000,
  });
}

export function UnreadMessagesBadge() {
  const { data } = useContactMessages();
  const unread = data?.filter((message) => !message.read_at).length ?? 0;
  if (!unread) return null;
  return (
    <span className="ml-2 rounded-full bg-ocean px-1.5 text-[11px] font-semibold text-paper">
      {unread}
      <span className="sr-only"> non lus</span>
    </span>
  );
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });

export function MessagesSection() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useContactMessages();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: MESSAGES_KEY });

  const setRead = useMutation({
    mutationFn: async ({ id, read }: { id: string; read: boolean }) => {
      const { error } = await supabase
        .from("contact_messages")
        .update({ read_at: read ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contact_messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  if (isPending) return <Loader2 className="h-5 w-5 animate-spin" aria-label="Chargement" />;
  if (error) return <p className="text-sm text-destructive">Impossible de charger les messages.</p>;
  if (!data.length)
    return <p className="text-sm text-muted-foreground">Aucun message pour le moment.</p>;

  return (
    <ul className="space-y-4">
      {(setRead.error || remove.error) && (
        <li role="alert" className="text-sm text-destructive">
          L’action a échoué. Reconnectez-vous puis réessayez.
        </li>
      )}
      {data.map((message) => (
        <li
          key={message.id}
          className={`rounded-2xl border border-border p-5 ${message.read_at ? "" : "border-l-4 border-l-ocean bg-ocean/5"}`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">
              {message.name}
              {message.outlet && (
                <span className="font-normal text-muted-foreground"> · {message.outlet}</span>
              )}
              {!message.read_at && <span className="ml-2 text-xs text-ocean">Nouveau</span>}
            </h3>
            <time className="text-xs text-muted-foreground" dateTime={message.created_at}>
              {formatDate(message.created_at)}
            </time>
          </div>
          <p className="mt-1 text-sm font-medium">{message.subject}</p>
          {message.deadline && (
            <p className="text-sm text-muted-foreground">Échéance : {message.deadline}</p>
          )}
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">
            {message.message}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {[message.email, message.phone].filter(Boolean).join(" · ")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {message.email && (
              <Button asChild size="sm">
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent(`Re : ${message.subject}`)}`}
                >
                  <Mail aria-hidden="true" /> Répondre
                </a>
              </Button>
            )}
            {message.phone && (
              <Button asChild size="sm" variant="outline">
                <a href={`tel:${message.phone.replace(/[^\d+]/g, "")}`}>
                  <Phone aria-hidden="true" /> Appeler
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRead.mutate({ id: message.id, read: !message.read_at })}
            >
              <MailOpen aria-hidden="true" /> {message.read_at ? "Marquer non lu" : "Marquer lu"}
            </Button>
            <Button
              size="sm"
              variant={confirmId === message.id ? "destructive" : "ghost"}
              onClick={() =>
                confirmId === message.id ? remove.mutate(message.id) : setConfirmId(message.id)
              }
              onBlur={() => setConfirmId(null)}
            >
              <Trash2 aria-hidden="true" />{" "}
              {confirmId === message.id ? "Confirmer la suppression" : "Supprimer"}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
