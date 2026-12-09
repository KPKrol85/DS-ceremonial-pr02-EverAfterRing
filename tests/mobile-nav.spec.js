import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

// Mobile navigation is used below 1024 px.
test.use({ viewport: { width: 390, height: 844 } });

test("the mobile navigation opens from the toggle and closes with Escape", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Przełącz menu nawigacji" });
  // The initialized panel stays rendered off-canvas while inert so it can animate.
  const panel = page.locator("[data-nav-panel]");
  const brand = page.locator(".brand");
  const themeToggle = page.getByRole("button", { name: "Włącz tryb ciemny" });
  const homeLink = panel.getByRole("link", { name: "Strona główna" });
  const contactAction = panel.getByRole("link", { name: "Zapytaj o projekt" });

  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("hidden", "");
  await expect(panel).toHaveAttribute("inert", "");

  await brand.focus();
  await page.keyboard.press("Tab");
  await expect(themeToggle).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();

  await toggle.click();

  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(panel).not.toHaveAttribute("hidden", "");
  await expect(panel).not.toHaveAttribute("inert");
  await expect(panel).toHaveAttribute("data-open", "true");
  await expect(homeLink).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(contactAction).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(homeLink).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link", { name: "Oferta" })).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("hidden", "");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).not.toHaveAttribute("data-open");
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(themeToggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(brand).toBeFocused();
  await panel.locator(".nav__link").first().evaluate((link) => link.focus());
  await expect(brand).toBeFocused();
});

test("the toggle and navigation links close the mobile panel", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Przełącz menu nawigacji" });
  const closedPanel = page.locator("[data-nav-panel][hidden][inert]:not([data-open])");
  const offerLink = page.getByRole("navigation", { name: "Główna nawigacja" }).getByRole("link", { name: "Oferta" });

  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(closedPanel).toHaveCount(1);
  await expect(toggle).toBeFocused();

  await toggle.press("Enter");
  // Keep the current document so the link's close handler can be observed.
  await offerLink.evaluate((link) => {
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
  });
  await offerLink.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(closedPanel).toHaveCount(1);
  await expect(toggle).toBeFocused();
});

test("the navigation reconciles focus and interactivity at the desktop breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 844 });
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.locator("[data-nav-toggle]");
  const panel = page.locator("[data-nav-panel]");
  const homeLink = panel.getByRole("link", { name: "Strona główna" });
  const contactAction = panel.getByRole("link", { name: "Zapytaj o projekt" });

  await expect(panel).toHaveAttribute("inert", "");
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 844 });

  await expect(toggle).toBeHidden();
  await expect(panel).not.toHaveAttribute("hidden");
  await expect(panel).not.toHaveAttribute("inert");
  await expect(homeLink).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link", { name: "Oferta" })).toBeFocused();

  await page.setViewportSize({ width: 1023, height: 844 });

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("hidden", "");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(toggle).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(homeLink).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(contactAction).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 844 });

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).not.toHaveAttribute("data-open");
  await expect(contactAction).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Włącz tryb ciemny" })).toBeFocused();
});

test("the desktop navigation keeps focus when the browser drops the hidden toggle's focus first", async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 844 });
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.locator("[data-nav-toggle]");
  const panel = page.locator("[data-nav-panel]");
  const homeLink = panel.getByRole("link", { name: "Strona główna" });
  const themeToggle = page.getByRole("button", { name: "Włącz tryb ciemny" });

  await expect(panel).toHaveAttribute("inert", "");
  await toggle.focus();
  await expect(toggle).toBeFocused();
  // Chromium blurs a focused element that stops rendering in a separate task, which can run before
  // the breakpoint `change` event. `resize` fires earlier in the same rendering update, so blurring
  // the toggle there reproduces that order deterministically.
  await toggle.evaluate((element) => {
    window.addEventListener("resize", () => element.blur(), { once: true });
  });
  await page.setViewportSize({ width: 1024, height: 844 });

  await expect(toggle).toBeHidden();
  await expect(panel).not.toHaveAttribute("inert");
  await expect(homeLink).toBeFocused();

  // Focus that has already moved from the toggle to an unrelated control stays there.
  await page.setViewportSize({ width: 1023, height: 844 });
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(themeToggle).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 844 });

  await expect(toggle).toBeHidden();
  await expect(panel).not.toHaveAttribute("inert");
  await expect(themeToggle).toBeFocused();
});

test.describe("navigation without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the mobile panel is skipped and desktop navigation stays reachable", async ({ page }) => {
    await page.goto("/");

    const navigation = page.getByRole("navigation", { name: "Główna nawigacja" });
    const brand = page.locator(".brand");

    await expect(navigation).toHaveCount(0);
    await brand.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Włącz tryb ciemny" })).toBeFocused();

    await page.setViewportSize({ width: 1024, height: 844 });

    const homeLink = navigation.getByRole("link", { name: "Strona główna" });
    await expect(homeLink).toBeVisible();
    await brand.focus();
    await page.keyboard.press("Tab");
    await expect(homeLink).toBeFocused();
  });
});
