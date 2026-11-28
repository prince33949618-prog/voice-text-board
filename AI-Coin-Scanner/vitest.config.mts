import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@db": path.resolve(import.meta.dirname, "database"),
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
