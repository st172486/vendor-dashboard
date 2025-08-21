import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";

export default defineConfig(() => ({
  base: "/",
  plugins: [
    TanStackRouterVite(),
    react(),
    tailwindcss(),
    // Aggressive plugin to completely block all Vite favicon attempts
    {
      name: 'block-vite-favicon',
      configureServer(server) {
        // Only redirect default favicon requests, not our custom SVG
        server.middlewares.use((req, res, next) => {
          if (req.url === '/favicon.ico' ||
            req.url?.includes('apple-touch-icon')) {
            res.setHeader('Content-Type', 'image/svg+xml');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Expires', '0');
            res.setHeader('Pragma', 'no-cache');
            res.writeHead(302, { Location: '/centriq-favicon.svg' });
            res.end();
            return;
          }
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/favicon.ico' ||
            req.url?.includes('apple-touch-icon')) {
            res.setHeader('Content-Type', 'image/svg+xml');
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.writeHead(302, { Location: '/centriq-favicon.svg' });
            res.end();
            return;
          }
          next();
        });
      },
      transformIndexHtml(html) {
        // Only remove Vite's default favicon, not our custom one
        return html.replace(/<link[^>]*href=[^>]*\/favicon\.ico[^>]*>/gi, '')
          .replace(/<link[^>]*href=[^>]*vite[^>]*icon[^>]*>/gi, '');
      }
    }
  ],
  resolve: {
    alias: [{ find: "@", replacement: path.resolve(__dirname, "src") }],
  },
  server: {
    port: 3000,
  },
  preview: {
    port: 3000,
    allowedHosts: ["app-qa.gocentriq.com", "app-staging.gocentriq.com", "app.gocentriq.com", "gocentriq.com"],
  },
  optimizeDeps: {
    include: ["quill", "react-quilljs"],
  },
  build: {
    commonjsOptions: {
      include: [/quill/, /node_modules/],
      transformMixedEsModules: true,
    },
    rollupOptions: {
      external: ['/favicon.ico'], // Prevent Vite from handling default favicon
      output: {
        manualChunks: {
          // Keep route chunks separate and stable
          'campaign-setup': ['./src/routes/campaign-setup.lazy.tsx'],
          'campaign-review': ['./src/routes/campaign-review.lazy.tsx'],
          'campaign-overview': ['./src/routes/campaignOverview.$id.lazy.tsx'],
        },
      },
    },
    // Increase chunk size limit to prevent over-splitting
    chunkSizeWarningLimit: 1000,
  },
  // Disable Vite's default favicon handling
  define: {
    __VITE_IS_MODERN__: true,
  },
}));