import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { VitePWA } from "vite-plugin-pwa";
import basicSsl from "@vitejs/plugin-basic-ssl";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function resolveBuildId(): string {
  if (process.env.BUILD_ID) return process.env.BUILD_ID;
  try {
    return execSync("git describe --tags --always --dirty --abbrev=7", { encoding: "utf8" }).trim();
  } catch {
    console.warn("git describe failed; using build id 'unknown'");
    return "unknown";
  }
}

export default defineConfig(() => {
  const base = process.env.BASE_PATH ?? "/librus/";
  return {
    base,
    define: { __BUILD_ID__: JSON.stringify(resolveBuildId()) },
    resolve: { alias: { "@": path.resolve(rootDir, "src") } },
    build: process.env.BUILD_OUT_DIR ? { outDir: process.env.BUILD_OUT_DIR } : {},
    // `pnpm dev:phone` serves over HTTPS on the network: phones need a secure context for crypto and service workers.
    server: process.env.DEV_HTTPS ? { host: true } : {},
    plugins: [
      ...(process.env.DEV_HTTPS ? [basicSsl()] : []),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "prompt",
        injectRegister: false,
        includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon-180x180.png"],
        manifest: {
          name: "Librus – Lista obecności",
          short_name: "Librus",
          description: "Nieoficjalny dziennik szkolny do zabawy w szkołę.",
          lang: "pl",
          display: "standalone",
          orientation: "any",
          start_url: ".",
          scope: ".",
          theme_color: "#ffffff",
          background_color: "#ffffff",
          icons: [
            { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
            { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
          navigateFallback: "index.html",
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"] },
  };
});
