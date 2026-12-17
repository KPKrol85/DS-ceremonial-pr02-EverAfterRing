import { expect, test } from "@playwright/test";
import { acceptProjectNotice, seedStorage, PROJECT_NOTICE_STORAGE_KEY, THEME_STORAGE_KEY } from "./support/app.js";

const themeToggle = (page) => page.getByRole("banner").locator("[data-theme-toggle]");
const themeColor = (page) => page.locator('meta[name="theme-color"]');

for (const [theme, colorScheme] of [["dark", "light"], ["light", "dark"]]) {
  test(`a stored ${theme} preference takes precedence over the ${colorScheme} system scheme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seedStorage(page, {
      [PROJECT_NOTICE_STORAGE_KEY]: "true",
      [THEME_STORAGE_KEY]: theme
    });
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(themeToggle(page)).toHaveAttribute("aria-pressed", String(theme === "dark"));
    await expect(themeToggle(page)).toHaveAccessibleName("Tryb ciemny");
  });
}

test("the keyboard-focused theme control retains a system outline in forced colors", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/");

  await page.keyboard.press("Tab"); // Skip link
  await page.keyboard.press("Tab"); // Brand link
  await page.keyboard.press("Tab"); // Theme control

  const toggle = themeToggle(page);
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveCSS("outline-style", "solid");
  await expect(toggle).toHaveCSS("outline-width", "2px");
  const canvasText = await page.locator("body").evaluate((body) => getComputedStyle(body).color);
  await expect(toggle).toHaveCSS("outline-color", canvasText);
});

test("Enter and Space change and persist the theme while keeping the toggle name stable", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = themeToggle(page);

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(toggle).toHaveAccessibleName("Tryb ciemny");
  await expect(themeColor(page)).toHaveAttribute("content", "#faf7f2");

  await toggle.press("Enter");

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toHaveAccessibleName("Tryb ciemny");
  await expect(themeColor(page)).toHaveAttribute("content", "#171311");

  // Reloading proves the choice survived through the storage contract and the bootstrap,
  // without asserting on `localStorage` internals directly.
  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(themeToggle(page)).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toHaveAccessibleName("Tryb ciemny");

  await toggle.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(toggle).toHaveAccessibleName("Tryb ciemny");
  await expect(themeColor(page)).toHaveAttribute("content", "#faf7f2");
});

test.describe("without a stored preference under a dark system scheme", () => {
  // Scoped here so the global light scheme in `playwright.config.js` still governs every other test.
  test.use({ colorScheme: "dark" });

  test("the system dark scheme survives theme initialization", async ({ page }) => {
    await acceptProjectNotice(page);
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(themeToggle(page)).toHaveAttribute("aria-pressed", "true");
    await expect(themeToggle(page)).toHaveAccessibleName("Tryb ciemny");
    await expect(themeColor(page)).toHaveAttribute("content", "#171311");
  });
});

test("a theme change in one tab reaches another open tab of the same context", async ({ context }) => {
  const first = await context.newPage();
  const second = await context.newPage();

  for (const page of [first, second]) {
    await acceptProjectNotice(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  }

  // The second page is neither reloaded nor sent a synthetic event: the browser delivers the
  // `storage` event for the write made by the first page.
  for (const [theme, pressed] of [["dark", "true"], ["light", "false"]]) {
    await themeToggle(first).click();
    for (const page of [first, second]) {
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(themeToggle(page)).toHaveAttribute("aria-pressed", pressed);
      await expect(themeToggle(page)).toHaveAccessibleName("Tryb ciemny");
    }
  }
});
