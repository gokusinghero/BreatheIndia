import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** Strict Content Security Policy injected into production HTML builds. */
export const PRODUCTION_CSP: string = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com https://generativelanguage.googleapis.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests"
].join("; ");

/**
 * Injects strict Meta CSP exclusively into production HTML builds so
 * local Vite HMR styles function without weakening security policy.
 *
 * @returns Vite plugin transforming index.html during production builds.
 */
function productionCspPlugin(): Plugin {
  return {
    name: "production-strict-csp",
    apply: "build",
    transformIndexHtml(html: string): string {
      return html.replace(
        "<head>",
        `<head>\n  <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`
      );
    }
  };
}

export default defineConfig({
  plugins: [react(), productionCspPlugin()],
  build: {
    outDir: "dist",
    sourcemap: false,
    minify: "esbuild"
  }
});
