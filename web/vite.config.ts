import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Served from a sub-path on GitHub Pages (e.g. /essay-coach/); "/" everywhere else.
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Essay Coach",
        short_name: "Essay Coach",
        description: "Age-aware essay feedback and writing practice that works offline.",
        theme_color: "#4338ca",
        background_color: "#f7f7fb",
        id: "./",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "any",
        lang: "en",
        dir: "ltr",
        categories: ["education", "productivity"],
        shortcuts: [
          { name: "Check an essay", short_name: "Write", url: "./#/", icons: [{ src: "pwa-192.png", sizes: "192x192" }] },
          { name: "Practice exercises", short_name: "Practice", url: "./#/practice", icons: [{ src: "pwa-192.png", sizes: "192x192" }] },
        ],
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Precache the app shell, the analysis worker and the spelling dictionary so checks work offline.
        globPatterns: ["**/*.{js,css,html,svg,png,aff,dic}"],
        // The on-device photo reader (~7 MB) is downloaded only when first used, then cached below.
        globIgnores: ["**/tesseract/**"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/tesseract/"),
            handler: "CacheFirst",
            options: { cacheName: "ocr-engine", expiration: { maxEntries: 10 } },
          },
        ],
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  worker: { format: "es" },
  server: {
    // In development, forward AI review requests to the local proxy server.
    proxy: { "/api": "http://localhost:8787" },
  },
  preview: { proxy: { "/api": "http://localhost:8787" } },
});
