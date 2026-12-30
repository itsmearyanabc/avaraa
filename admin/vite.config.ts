import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

/** What the published panel tells browsers to refuse. `vite preview` says the same, so tests run under the same limits. */
function headers(mode: string): Record<string, string> {
  const sent: { key: string; value: string }[] = JSON.parse(readFileSync("firebase.json", "utf8")).hosting.headers[0]
      .headers,
    local = "http://127.0.0.1:9199 http://127.0.0.1:8180",
    list = Object.fromEntries(sent.map((h) => [h.key, h.value]));
  if (mode === "emulator")
    list["Content-Security-Policy"] = list["Content-Security-Policy"].replace(
      /(connect-src|frame-src) [^;]+/g,
      (rule) => `${rule} ${local}`,
    );
  return list;
}

/**
 * Three ways to run the panel, chosen by --mode:
 *   sample      invented people, kept in the browser tab. Nothing is sent anywhere.
 *   emulator    the real code against a copy of the database on this computer.
 *   production  the real database. This is the only one that gets published.
 */
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // The logo and the shared styles belong to the website, one folder up.
  server: { port: 3300, strictPort: true, fs: { allow: [".."] } },
  preview: { port: 3302, strictPort: true, headers: headers(mode) },
  // Firebase is most of the code, and it has to be there before anything else can happen.
  build: { target: "es2022", chunkSizeWarningLimit: 700 },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        test: { name: "rules", include: ["tests/rules/**/*.test.ts"], fileParallelism: false, testTimeout: 30_000 },
      },
    ],
  },
}));
