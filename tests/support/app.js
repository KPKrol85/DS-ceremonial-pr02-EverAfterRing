// Storage keys owned by the application: `js/theme-bootstrap.js` / `js/modules/theme.js` and
// `js/modules/project-notice.js`. The tests read and seed these instead of redefining them.
export const THEME_STORAGE_KEY = "everafterring-theme";
export const PROJECT_NOTICE_STORAGE_KEY = "everafterringProjectNoticeAccepted";

// Seed each test's fresh browser context before the synchronous theme bootstrap and the
// project notice's storage read during `onReady()`.
// Playwright also runs init scripts in child frames, so seed the top-level document only.
export const seedStorage = (page, entries) =>
  page.addInitScript((items) => {
    if (window !== window.top) return;

    for (const [key, value] of Object.entries(items)) {
      window.localStorage.setItem(key, value);
    }
  }, entries);

// Without stored acceptance, the notice opens on pages that omit `data-project-notice-skip`.
// Tests seed acceptance when they need the header to stay reachable.
export const acceptProjectNotice = (page) =>
  seedStorage(page, { [PROJECT_NOTICE_STORAGE_KEY]: "true" });
