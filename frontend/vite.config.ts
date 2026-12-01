/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { officeStorePlugin } from "./server/officeStorePlugin";

// Feature 001 (Constitution Principle IV) kept the build fully static. Feature 002
// (specs/002-cr4-off-device-privacy, spec.md §1.3) overrides that principle for a
// single purpose: the mock office store exposed under /api/office/* in dev and
// preview. In production (Vercel), the same contract is served by
// frontend/api/office/requests.ts, so the static client bundle still has no
// server bindings beyond this one endpoint.
export default defineConfig({
  plugins: [react(), officeStorePlugin()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.ts", "tests/component/**/*.test.tsx"],
  },
});
