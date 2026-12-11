import { defineConfig, devices } from "@playwright/test";

// `npm run test:smoke` builds `dist/` before invoking Playwright. The suite uses Vite preview
// to exercise the built shared shell and inlined theme bootstrap. The pinned preview host
// matches the base URL on every platform.
const previewPort = 8182;
const baseURL = `http://127.0.0.1:${previewPort}`;

export default defineConfig({
  testDir: "./tests",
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
  ],
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${previewPort}`,
    url: baseURL,
    // Playwright starts a fresh preview server for the existing `dist/`.
    reuseExistingServer: false
  }
});
