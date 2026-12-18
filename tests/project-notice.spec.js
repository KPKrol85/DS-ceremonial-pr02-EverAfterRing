import { expect, test } from "@playwright/test";
import { acceptProjectNotice, PROJECT_NOTICE_STORAGE_KEY } from "./support/app.js";

const projectNotice = (page) => page.getByRole("dialog", { name: "Informacja o projekcie" });

const expectReadableLegalPage = async (page) => {
  // The marker confirms that theme initialization ran in the shared `onReady()` callback.
  // The following assertions check the notice state and stored acceptance separately.
  await expect(page.getByRole("banner").locator("[data-theme-toggle]")).toHaveAttribute("data-initialized", "true");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("[data-project-notice]")).toHaveAttribute("hidden", "");
  await expect(projectNotice(page)).toBeHidden();
  await expect(page.locator("body")).not.toHaveClass(/\bis-project-notice-open\b/);
  expect(
    await page.evaluate((key) => window.localStorage.getItem(key), PROJECT_NOTICE_STORAGE_KEY)
  ).toBeNull();

  const skipLink = page.getByRole("link", { name: "Przejdź do treści" });
  await skipLink.focus();
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("banner").getByRole("link", { name: "EverAfter Ring - powrót do strony głównej" })).toBeFocused();
  await expect(page.locator("[data-project-notice] :focus")).toHaveCount(0);
};

for (const [path, linkName] of [
  ["terms.html", "Regulamin"],
  ["privacy-policy.html", "Polityka prywatności"],
  ["cookies.html", "Cookies"]
]) {
  test(`a direct visit to ${path} skips the notice without accepting it`, async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.goto(`/${path}`);
    await expectReadableLegalPage(page);

    expect(pageErrors).toEqual([]);
  });

  test(`the notice links to readable ${path} and reopens on return without acceptance`, async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error));
    await page.goto("/");

    const dialog = projectNotice(page);
    await expect(dialog).toBeVisible();
    const links = dialog.getByRole("group", { name: "Linki informacyjne", exact: true });
    await links.getByRole("link", { name: linkName, exact: true }).click();
    await page.waitForURL(`**/${path}`);
    await expectReadableLegalPage(page);

    await page.getByRole("banner").getByRole("link", { name: "EverAfter Ring - powrót do strony głównej" }).click();
    await page.waitForURL("**/index.html");
    await expect(dialog).toBeVisible();
    await expect(dialog).toBeFocused();
    await expect(page.locator("body")).toHaveClass(/\bis-project-notice-open\b/);
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    expect(
      await page.evaluate((key) => window.localStorage.getItem(key), PROJECT_NOTICE_STORAGE_KEY)
    ).toBeNull();
    expect(pageErrors).toEqual([]);
  });
}

test("a first visit opens the project notice and Escape closes it", async ({ page }) => {
  // No seeding: the fresh context is exactly the unaccepted first-visit state the module reads.
  await page.goto("/");

  const dialog = projectNotice(page);

  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(dialog).toBeHidden();
  // The notice opens itself on load, so there is no opener to restore focus to; the module
  // releases focus instead, which must leave it outside the now-hidden dialog.
  await expect(page.locator("body")).toBeFocused();
});

test("a stored acceptance keeps the project notice closed", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(projectNotice(page)).toBeHidden();
});

for (const dismissal of ["acceptance", "Escape", "backdrop"]) {
  test(`the project notice isolates the background and restores it after ${dismissal}`, async ({ page, context }) => {
    // Set up pre-existing state before the app initializes from the parsed document.
    await page.addInitScript((hasExplicitRole) => {
      document.addEventListener("readystatechange", () => {
        const footer = document.querySelector("footer");
        footer.querySelector(".footer__bottom").setAttribute("inert", "inert");
        if (hasExplicitRole) footer.setAttribute("role", "contentinfo");
        document.querySelector("[data-theme-toggle]").focus();
      }, { once: true });
    }, dismissal === "acceptance");
    await page.goto("/");

    const dialog = projectNotice(page);
    const themeToggle = page.locator("[data-theme-toggle]");
    const footer = page.locator("footer");
    const footerBottom = footer.locator(".footer__bottom");
    await expect(dialog).toBeFocused();
    await expect(dialog.locator("xpath=ancestor-or-self::*[@inert]")).toHaveCount(0);

    const cdp = await context.newCDPSession(page);
    const accessibleNodes = async () => {
      const { nodes } = await cdp.send("Accessibility.getFullAXTree");
      return nodes.filter((node) => !node.ignored);
    };
    const landmarks = ["banner", "main", "contentinfo", "navigation"];
    const openTree = await accessibleNodes();
    expect(openTree.filter((node) => landmarks.includes(node.role.value))).toEqual([]);
    expect(openTree.some((node) => node.name?.value === "Tryb ciemny")).toBe(false);
    expect(openTree.some((node) => node.role.value === "dialog" && node.name?.value === "Informacja o projekcie")).toBe(true);

    await themeToggle.evaluate((element) => element.focus());
    await expect(dialog).toBeFocused();
    // Bypass the visual overlay for hit testing so only inert can exclude the theme button.
    expect(await themeToggle.evaluate((element) => {
      const overlay = document.querySelector("[data-project-notice]");
      overlay.style.pointerEvents = "none";
      const { x, y, width, height } = element.getBoundingClientRect();
      const hit = document.elementFromPoint(x + width / 2, y + height / 2);
      overlay.style.removeProperty("pointer-events");
      return element.contains(hit);
    })).toBe(false);

    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Regulamin" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    const accept = dialog.getByRole("button", { name: "Akceptuję" });
    await expect(accept).toBeFocused();

    if (dismissal === "acceptance") await page.keyboard.press("Enter");
    else if (dismissal === "Escape") await page.keyboard.press("Escape");
    else await page.locator("[data-project-notice-close]").click({ position: { x: 5, y: 5 } });

    await expect(dialog).toBeHidden();
    await expect(themeToggle).toBeFocused();
    await expect(footerBottom).toHaveAttribute("inert", "inert");
    expect(await footer.getAttribute("role")).toBe(dismissal === "acceptance" ? "contentinfo" : null);
    const closedTree = await accessibleNodes();
    expect(closedTree.map((node) => node.role.value)).toEqual(expect.arrayContaining(landmarks));
    expect(closedTree.some((node) => node.name?.value === "Linki prawne")).toBe(false);
    await cdp.detach();

    await themeToggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
}

test("keyboard focus stays contained in the open project notice and wraps at both ends", async ({ page }) => {
  await page.goto("/");

  const dialog = projectNotice(page);
  const focusables = [
    dialog.getByRole("link", { name: "Regulamin" }),
    dialog.getByRole("link", { name: "Polityka prywatności" }),
    dialog.getByRole("link", { name: "Cookies" }),
    dialog.getByRole("button", { name: "Akceptuję" })
  ];
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const focusedInsideDialog = dialog.locator(":focus");

  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();

  // Entering from the programmatically focused container: Tab lands on the first element.
  await page.keyboard.press("Tab");
  await expect(first).toBeFocused();

  // Forward order through the dialog, then wraparound from the last element to the first.
  for (const element of focusables.slice(1)) {
    await page.keyboard.press("Tab");
    await expect(element).toBeFocused();
  }
  await page.keyboard.press("Tab");
  await expect(first).toBeFocused();

  // Backward wraparound from the first element to the last.
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();

  // Entering from the container in the other direction is independent of the forward entry,
  // so the container is refocused first: Shift+Tab lands on the last element.
  await dialog.focus();
  await expect(dialog).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(last).toBeFocused();

  // Repeated navigation in both directions, beyond one full cycle, never leaves the dialog.
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let step = 0; step < focusables.length * 2 + 1; step += 1) {
      await page.keyboard.press(key);
      await expect(focusedInsideDialog).toHaveCount(1);
    }
  }
});

for (const colorScheme of ["light", "dark"]) {
  for (const [width, height] of [[320, 256], [667, 210], [1440, 900]]) {
    test(`the ${colorScheme} project notice keeps keyboard focus visible at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      const dialog = projectNotice(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      await expect(dialog).toBeFocused();
      await expect(page.locator("body")).toHaveCSS("overflow-y", "hidden");

      const dimensions = await dialog.evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return {
          withinViewport: top > 0 && bottom < innerHeight,
          scrollsVertically: element.scrollHeight > element.clientHeight,
          scrollsHorizontally: element.scrollWidth > element.clientWidth
        };
      });
      expect(dimensions).toEqual({
        withinViewport: true,
        scrollsVertically: height < 300,
        scrollsHorizontally: false
      });

      const accept = dialog.getByRole("button", { name: "Akceptuję" });
      const themeFocusColor = await page.locator("html").evaluate((root) =>
        getComputedStyle(root).getPropertyValue("--color-focus-ring")
      );
      const focusOrder = [
        dialog.getByRole("link", { name: "Regulamin", exact: true }),
        dialog.getByRole("link", { name: "Polityka prywatności", exact: true }),
        dialog.getByRole("link", { name: "Cookies", exact: true }),
        accept
      ];

      for (const [key, controls] of [
        ["Tab", focusOrder],
        ["Shift+Tab", focusOrder.slice(0, -1).reverse().concat(accept)]
      ]) {
        for (const control of controls) {
          await page.keyboard.press(key);
          await expect(control).toBeFocused();
          // The notice shares the footer markup but uses the dialog surface.
          await expect(control).toHaveCSS("--color-focus-ring", themeFocusColor);
          await expect.poll(() => control.evaluate((element) => {
            const panel = element.closest('[role="dialog"]');
            const { top, right, bottom, left } = element.getBoundingClientRect();
            const dialogRect = panel.getBoundingClientRect();
            // The common focus ring extends 3 CSS pixels beyond the control.
            const gutter = 3;
            const clipTop = Math.max(0, dialogRect.top + panel.clientTop);
            const clipLeft = Math.max(0, dialogRect.left + panel.clientLeft);
            return element.matches(":focus-visible") &&
              top - gutter >= clipTop &&
              bottom + gutter <= Math.min(innerHeight, clipTop + panel.clientHeight) &&
              left - gutter >= clipLeft &&
              right + gutter <= Math.min(innerWidth, clipLeft + panel.clientWidth);
          })).toBe(true);
        }
      }

      await page.keyboard.press("Enter");
      await expect(dialog).toBeHidden();
      await expect(page.locator("body")).not.toHaveClass(/\bis-project-notice-open\b/);
      expect(await page.evaluate((key) => localStorage.getItem(key), PROJECT_NOTICE_STORAGE_KEY)).toBe("true");
    });
  }
}

test("a click on the backdrop outside the dialog panel closes the project notice", async ({ page }) => {
  await page.goto("/");

  const dialog = projectNotice(page);
  const backdrop = page.locator("[data-project-notice-close]");

  await expect(dialog).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/\bis-project-notice-open\b/);

  // The panel is centred, so the backdrop's top-left corner is outside it; Playwright's
  // actionability check confirms the backdrop itself receives the pointer there.
  await backdrop.click({ position: { x: 5, y: 5 } });

  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).not.toHaveClass(/\bis-project-notice-open\b/);
  await expect(page.locator("body")).toBeFocused();

  // With the trap released, keyboard focus moves into the page instead of the hidden notice.
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCount(1);
  await expect(page.locator("[data-project-notice] :focus")).toHaveCount(0);
});

test("accepting the project notice with its button persists across a reload", async ({ page }) => {
  // No seeding: acceptance must be written by the real button flow.
  await page.goto("/");

  const dialog = projectNotice(page);

  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Akceptuję" }).click();

  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).not.toHaveClass(/\bis-project-notice-open\b/);
  expect(
    await page.evaluate((key) => window.localStorage.getItem(key), PROJECT_NOTICE_STORAGE_KEY)
  ).toBe("true");

  await page.reload();

  // The notice starts hidden in the markup. Wait for the theme toggle to initialize before
  // checking the notice state after reload.
  await expect(page.getByRole("banner").locator("[data-theme-toggle]")).toHaveAttribute("data-initialized", "true");
  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).not.toHaveClass(/\bis-project-notice-open\b/);
});
