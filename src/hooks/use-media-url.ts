import { useEffect, useState } from "react";

import { MEDIA_PROXY_PREFIX, resolveMediaUrl } from "@/lib/article-image";

/** URL d'aperçu pour la rédaction : signe à la volée les médias protégés. */
export function useMediaUrl(url: string | null | undefined): string {
  const [resolved, setResolved] = useState("");
  useEffect(() => {
    let active = true;
    if (!url) {
      setResolved("");
    } else if (!url.startsWith(MEDIA_PROXY_PREFIX)) {
      setResolved(url);
    } else {
      void resolveMediaUrl(url).then((u) => active && setResolved(u));
    }
    return () => {
      active = false;
    };
  }, [url]);
  return resolved;
}
