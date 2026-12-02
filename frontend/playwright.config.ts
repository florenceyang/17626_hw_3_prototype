import { defineConfig } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 5173);
// Use localhost (not 127.0.0.1) so IPv4/IPv6-only resolution matches whatever
// Vite binds to on the host (macOS resolves localhost to ::1).
const baseURL = `http://localhost:${port}`;

// R2, R10: one phone-sized Chromium project; tests are named by US#-AS# / FR-### IDs.
// Feature 002 (CR-4): the dev server now holds the mock office store in a
// single in-process Map. Running tests serially avoids cross-test interference
// without requiring a per-test namespace.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    timezoneId: "America/New_York",
  },
  projects: [{ name: "phone-chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: true,
  },
});
