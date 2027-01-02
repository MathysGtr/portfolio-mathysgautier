import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { isPublicQueryKey } from "./lib/public-query-cache";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Les contenus changent rarement : on évite les refetch à chaque navigation.
        staleTime: 5 * 60 * 1000,
        // Conservé assez longtemps pour alimenter le cache persistant (24 h).
        gcTime: 24 * 60 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });

  // Nonce CSP de la requête (fourni par src/server.ts) : le routeur l'appose lui-même sur
  // ses propres scripts. Côté navigateur, il le relit depuis la balise meta `csp-nonce`.
  const nonce = (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce;

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Fondu discret entre les pages via l'API native View Transitions
    // (désactivé automatiquement si prefers-reduced-motion est actif, cf. styles.css).
    defaultViewTransition: true,
    ...(nonce ? { ssr: { nonce } } : {}),
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
    wrapQueryClient: false,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        query.state.status === "success" && isPublicQueryKey(query.queryKey),
      shouldDehydrateMutation: () => false,
    },
  });

  return router;
};
