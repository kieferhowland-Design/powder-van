/// <reference types="vitest" />
import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";
import pkg from "./package.json";

// Served from https://<user>.github.io/powder-van/
export default defineConfig({
  base: "/powder-van/",
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    preact(),
    VitePWA({
      registerType: "autoUpdate",
      filename: "sw.js", // same name as v1, so installed phones pick up the new worker
      includeAssets: ["icons/icon-v3.svg", "icons/apple-touch-icon-v3.png"],
      manifest: {
        name: "Untracked",
        short_name: "Untracked",
        description: "Find the deepest snow. Know where to sleep.",
        start_url: "./#powder",
        scope: "./",
        display: "standalone",
        background_color: "#eaf1f8",
        theme_color: "#eaf1f8",
        icons: [
          { src: "icons/icon-192-v3.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512-v3.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-512-v3.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Pages load from the network first (so a new version, and its icons, show up as soon as there's
        // signal) and fall back to the saved copy offline. Only scripts, styles and images are precached.
        globPatterns: ["**/*.{js,css,svg,png,webmanifest}"],
        navigateFallback: null,
        runtimeCaching: [
          { urlPattern: ({ request }) => request.mode === "navigate", handler: "NetworkFirst",
            options: { cacheName: "pages", networkTimeoutSeconds: 4 } },
          { urlPattern: ({ url }) => url.hostname === "api.open-meteo.com", handler: "NetworkFirst",
            options: { cacheName: "forecast", networkTimeoutSeconds: 8, expiration: { maxEntries: 20, maxAgeSeconds: 7 * 86400 } } },
          { urlPattern: ({ url }) => url.pathname.endsWith("/intel.json"), handler: "NetworkFirst",
            options: { cacheName: "intel", networkTimeoutSeconds: 6 } },
          { urlPattern: ({ url }) => url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com", handler: "StaleWhileRevalidate",
            options: { cacheName: "fonts", expiration: { maxEntries: 20 } } },
        ],
      },
    }),
  ],
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
