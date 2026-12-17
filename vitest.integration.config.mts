import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Integration tests talk to the LOCAL Supabase (npm run db:start first).
// They are kept out of `npm test` so the fast unit tests never need a database.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    environment: "node",
    testTimeout: 30_000,
  },
});
