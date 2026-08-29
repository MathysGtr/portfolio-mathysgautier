// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    build: {
      // Minification (esbuild) déjà active en production ; on ajoute les source maps
      // pour pouvoir déboguer le bundle minifié dans DevTools.
      sourcemap: true,
      cssMinify: true,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes("node_modules")) return;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler|@tanstack)[\\/]/.test(id))
              return "vendor-react";
            if (/[\\/]node_modules[\\/]@supabase[\\/]/.test(id)) return "vendor-supabase";
            if (/[\\/]node_modules[\\/](@tiptap|prosemirror-[^/\\]+)[\\/]/.test(id))
              return "vendor-editor";
            if (/[\\/]node_modules[\\/](mediabunny|webm-muxer|mp4-muxer)[\\/]/.test(id))
              return "vendor-media";
            if (/[\\/]node_modules[\\/](recharts|d3-[^/\\]+|victory-[^/\\]+)[\\/]/.test(id))
              return "vendor-charts";
            return;
          },
        },
      },
    },
  },
});
