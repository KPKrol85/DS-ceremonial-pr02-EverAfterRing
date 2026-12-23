import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

// Mobile navigation is used below 1024 px.
test.use({ viewport: { width: 390, height: 844 } });

test("the open mobile navigation cycles in both directions and isolates the background until Escape", async ({ page, context }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Przełącz menu nawigacji" });
  // The initialized panel stays rendered off-canvas while inert so it can animate.
  const panel = page.locator("[data-nav-panel]");
  const brand = page.locator(".brand");
  const themeToggle = page.locator("[data-theme-toggle]");
  const footerLegal = page.locator(".footer__legal");
  await footerLegal.evaluate((element) => { element.inert = true; });
  const homeLink = panel.getByRole("link", { name: "Strona główna" });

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

  const links = panel.getByRole("link");
  await expect(links).toHaveCount(7);
  const [first, ...remaining] = await links.all();
  for (const [key, order] of [
    ["Tab", [...remaining, themeToggle, toggle, first]],
    ["Shift+Tab", [toggle, themeToggle, ...remaining.reverse(), first]]
  ]) {
    for (const control of order) {
      await page.keyboard.press(key);
      await expect(control).toBeFocused();
      await expect(control).toHaveCSS("outline-style", "solid");
    }
  }

  const cdp = await context.newCDPSession(page);
  const accessibleNodes = async () => {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    return nodes.filter((node) => !node.ignored);
  };
  const openTree = await accessibleNodes();
  const backgroundRoles = ["main", "contentinfo"];
  const backgroundNames = ["Przejdź do treści", "EverAfter Ring - powrót do strony głównej"];
  expect(openTree.some((node) => backgroundRoles.includes(node.role.value) || backgroundNames.includes(node.name?.value))).toBe(false);
  expect(openTree.map((node) => node.name?.value)).toEqual(expect.arrayContaining([
    "Główna nawigacja", "Zapytaj o projekt", "Tryb ciemny", "Przełącz menu nawigacji"
  ]));
  await brand.evaluate((element) => element.focus());
  await expect(homeLink).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toHaveAttribute("hidden", "");
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).not.toHaveAttribute("data-open");
  await expect(toggle).toBeFocused();
  const closedTree = await accessibleNodes();
  expect(closedTree.map((node) => node.role.value)).toEqual(expect.arrayContaining(backgroundRoles));
  expect(closedTree.map((node) => node.name?.value)).toEqual(expect.arrayContaining(backgroundNames));
  await cdp.detach();
  await expect(footerLegal).toHaveAttribute("inert", "");

  await page.keyboard.press("Shift+Tab");
  await expect(themeToggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(brand).toBeFocused();
  await panel.locator(".nav__link").first().evaluate((link) => link.focus());
  await expect(brand).toBeFocused();
});

test.describe("theme switching in the open mobile navigation", () => {
  test.use({ hasTouch: true });

  test("pointer, touch and keyboard switch the theme without closing the panel or releasing the background", async ({ page }) => {
    await acceptProjectNotice(page);
    await page.goto("/");

    const html = page.locator("html");
    const toggle = page.locator("[data-nav-toggle]");
    const themeToggle = page.getByRole("button", { name: "Tryb ciemny" });
    const panel = page.locator("[data-nav-panel]");
    const background = [page.locator(".skip-link"), page.locator(".brand"), page.locator("main"), page.locator("footer.site-footer")];

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "light");

    for (const [activate, theme] of [
      [() => themeToggle.click(), "dark"],
      [() => themeToggle.tap(), "light"],
      [() => page.keyboard.press("Enter"), "dark"],
      [() => page.keyboard.press("Space"), "light"]
    ]) {
      await activate();
      await expect(html).toHaveAttribute("data-theme", theme);
      await expect(themeToggle).toHaveAttribute("aria-pressed", String(theme === "dark"));
      await expect(themeToggle).toBeFocused();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(panel).toHaveAttribute("data-open", "true");
      for (const element of background) await expect(element).toHaveAttribute("inert", "");
    }

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    for (const element of background) await expect(element).not.toHaveAttribute("inert");

    // The theme control keeps focus when an open panel gives way to the desktop navigation.
    await page.keyboard.press("Enter");
    await expect(panel.getByRole("link", { name: "Strona główna" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(themeToggle).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(html).toHaveAttribute("data-theme", "dark");
    await page.setViewportSize({ width: 1024, height: 844 });

    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(themeToggle).toBeFocused();
    for (const element of background) await expect(element).not.toHaveAttribute("inert");

    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");
  });
});

test("Space, the pointer, navigation links and the CTA close the mobile panel", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Przełącz menu nawigacji" });
  const closedPanel = page.locator("[data-nav-panel][hidden][inert]:not([data-open])");
  const panel = page.locator("[data-nav-panel]");

  await toggle.press("Space");
  await expect(panel.getByRole("link", { name: "Strona główna" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Space");
  await expect(closedPanel).toHaveCount(1);
  await expect(toggle).toBeFocused();

  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(closedPanel).toHaveCount(1);
  await expect(toggle).toBeFocused();

  for (const [name, destination] of [
    ["Oferta", "/offer.html"],
    ["Zapytaj o projekt", "/contact.html"],
    ["Strona główna", "/"]
  ]) {
    await toggle.press("Enter");
    const link = panel.getByRole("link", { name, exact: true });
    // Observe dismissal before exercising the same link's native activation.
    await link.evaluate((element) => {
      element.addEventListener("click", (event) => event.preventDefault(), { once: true });
    });
    await link.press("Enter");
    await expect(closedPanel).toHaveCount(1);
    await expect(toggle).toBeFocused();

    await toggle.press("Enter");
    await link.press("Enter");
    await expect(page).toHaveURL(destination);
    await expect(closedPanel).toHaveCount(1);
  }

  await expect(panel.locator('[aria-current="page"]')).toHaveAttribute("href", "/");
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
  await expect(page.locator("main")).toHaveAttribute("inert", "");
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Tryb ciemny" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(contactAction).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 844 });

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).not.toHaveAttribute("data-open");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  await expect(contactAction).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Tryb ciemny" })).toBeFocused();
});

test("the desktop navigation keeps focus when the browser drops the hidden toggle's focus first", async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 844 });
  await acceptProjectNotice(page);
  await page.goto("/");

  const toggle = page.locator("[data-nav-toggle]");
  const panel = page.locator("[data-nav-panel]");
  const homeLink = panel.getByRole("link", { name: "Strona główna" });
  const themeToggle = page.getByRole("button", { name: "Tryb ciemny" });

  await expect(panel).toHaveAttribute("inert", "");
  await toggle.press("Enter");
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await expect(page.locator("main")).toHaveAttribute("inert", "");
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
  await expect(page.locator("main")).not.toHaveAttribute("inert");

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
    await expect(page.getByRole("button", { name: "Tryb ciemny" })).toBeFocused();

    await page.setViewportSize({ width: 1024, height: 844 });

    const homeLink = navigation.getByRole("link", { name: "Strona główna" });
    await expect(homeLink).toBeVisible();
    await brand.focus();
    await page.keyboard.press("Tab");
    await expect(homeLink).toBeFocused();
  });
});
