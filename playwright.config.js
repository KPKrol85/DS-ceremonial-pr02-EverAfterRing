import { defineConfig, devices } from "@playwright/test";

// `npm run test:smoke` builds `dist/` before invoking Playwright. The suite uses Vite preview
// with the security headers from dist/_headers. The pinned host matches the base URL.
const previewPort = 8182;
const baseURL = `http://127.0.0.1:${previewPort}`;

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/support/preview.mjs",
  use: {
    baseURL,
    // `js/theme-bootstrap.js` falls back to `prefers-color-scheme` when no theme is stored,
    // so the scheme is pinned to keep the unstored-preference case deterministic.
    colorScheme: "light"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ]
});
