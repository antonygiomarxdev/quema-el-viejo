import { defineConfig } from "vitest/config";

// `--mode preview` tests the build of the preview, and only what makes it different
export default defineConfig(({ mode }) => ({
  test: { include: [mode === "preview" ? "tests/**/*.preview.ts" : "tests/**/*.test.ts"] },
}));
