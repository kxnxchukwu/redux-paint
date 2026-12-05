/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
  },
  css: {
    lightningcss: {
      // xp.css ships one invalid selector (":before:not([value])"), which the
      // minifier would otherwise reject. Recover and drop just that rule.
      errorRecovery: true,
    },
  },
  build: {
    // Netlify publishes this folder (see netlify.toml).
    outDir: "build",
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    css: false,
  },
});
