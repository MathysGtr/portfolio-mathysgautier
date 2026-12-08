import { useEffect, useState } from "react";

import { MEDIA_PROXY_PREFIX, releaseMediaUrl, resolveMediaUrl } from "@/lib/article-image";
import { supabase } from "@/integrations/supabase/client";

/** Aperçu local révoqué à la déconnexion et au démontage. */
export function useMediaUrl(url: string | null | undefined): string {
  const [resolved, setResolved] = useState("");
  useEffect(() => {
    let active = true;
    let localUrl = "";
    setResolved("");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        active = false;
        releaseMediaUrl(localUrl);
        setResolved("");
      }
    });
    if (!url) {
      setResolved("");
    } else if (!url.startsWith(MEDIA_PROXY_PREFIX)) {
      setResolved(url);
    } else {
      void resolveMediaUrl(url).then((u) => {
        if (!active) { releaseMediaUrl(u); return; }
        localUrl = u;
        setResolved(u);
      }).catch(() => { if (active) setResolved(""); });
    }
    return () => {
      active = false;
      subscription.unsubscribe();
      releaseMediaUrl(localUrl);
    };
  }, [url]);
  return resolved;
}
