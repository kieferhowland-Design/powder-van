import { defineConfig } from "vitest/config";

// Its own config, so Vitest doesn't pick up the app's vite.config.ts one folder up.
export default defineConfig({ test: { include: ["test/**/*.test.ts"], environment: "node" } });
