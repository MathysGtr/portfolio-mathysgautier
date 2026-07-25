import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Fondu discret entre les pages via l'API native View Transitions
    // (désactivé automatiquement si prefers-reduced-motion est actif, cf. styles.css).
    defaultViewTransition: true,
  });

  return router;
};
