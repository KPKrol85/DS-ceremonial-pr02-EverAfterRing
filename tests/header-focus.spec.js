import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

const expectClearOfHeader = async (control) => {
  await expect(control).toBeFocused();
  await expect.poll(() => control.evaluate((element) => {
    const header = document.querySelector(".site-header").getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    // Include the existing focus ring in the bounds checked against the header and viewport.
    return element.matches(":focus-visible") && rect.top - 3 >= header.bottom && rect.bottom + 3 <= innerHeight;
  })).toBe(true);
};

const placeUnderHeader = (control) =>
  control.evaluate((element) => {
    const header = document.querySelector(".site-header").getBoundingClientRect();
    window.scrollBy({ top: element.getBoundingClientRect().top - header.bottom / 3, behavior: "instant" });
  });

for (const colorScheme of ["light", "dark"]) {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    test(`focus clears the sticky header in ${colorScheme} mode at ${width}px`, async ({ page }) => {
      await acceptProjectNotice(page);
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/contact.html");
      await page.evaluate(() => document.fonts.ready);

      const header = page.locator(".site-header");
      const main = page.getByRole("main");
      const name = main.getByRole("textbox", { name: "Imię i nazwisko" });
      const submit = main.getByRole("button", { name: "Wyślij zapytanie" });
      await expect(header).not.toHaveClass(/site-header--scrolled/);

      const skip = page.getByRole("link", { name: "Przejdź do treści" });
      await page.keyboard.press("Tab");
      await expect(skip).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#main$/);
      await expect.poll(() => main.evaluate((element) =>
        element.getBoundingClientRect().top >= document.querySelector(".site-header").getBoundingClientRect().bottom
      )).toBe(true);
      await expect(header).not.toHaveClass(/site-header--scrolled/);
      await page.keyboard.press("Tab");
      await expectClearOfHeader(name);

      await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
      await expect(header).toHaveClass(/site-header--scrolled/);

      const beforeSubmit = main.getByRole("link", { name: "Polityce prywatności" });
      const afterSubmit = main.getByRole("link", { name: "studio@kpcode.pl" });
      for (const [key, adjacent] of [["Shift+Tab", afterSubmit], ["Tab", beforeSubmit]]) {
        await adjacent.evaluate((element) => element.focus({ preventScroll: true }));
        await placeUnderHeader(submit);
        await page.keyboard.press(key);
        await expectClearOfHeader(submit);
      }

      await placeUnderHeader(name);
      await main.locator("[data-contact-form]").evaluate((form) => form.requestSubmit());
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expectClearOfHeader(name);
    });
  }
}

test("the scroll offset follows the header across resizing and its padding transition", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact.html");
  await page.evaluate(() => document.fonts.ready);

  const header = page.locator(".site-header");
  const offsetMatchesHeader = () => header.evaluate((element) => {
    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart);
    return Math.abs(scrollPadding - element.getBoundingClientRect().height - 4) < 0.1;
  });
  const headerHeight = () => header.evaluate(async (element) => {
    await Promise.allSettled(element.getAnimations({ subtree: true }).map((animation) => animation.finished));
    return element.getBoundingClientRect().height;
  });

  await expect.poll(offsetMatchesHeader).toBe(true);
  const mobileHeight = await headerHeight();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(headerHeight).toBeGreaterThan(mobileHeight);
  await expect.poll(offsetMatchesHeader).toBe(true);

  // A larger root font changes the header's rendered size without a viewport resize.
  const desktopHeight = await headerHeight();
  await page.evaluate(() => document.documentElement.style.fontSize = "125%");
  await expect.poll(headerHeight).toBeGreaterThan(desktopHeight);
  await expect.poll(offsetMatchesHeader).toBe(true);

  const expandedHeight = await headerHeight();
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }));
  await expect(header).toHaveClass(/site-header--scrolled/);
  await expect.poll(headerHeight).toBeLessThan(expandedHeight);
  await expect.poll(offsetMatchesHeader).toBe(true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(header).not.toHaveClass(/site-header--scrolled/);
  await expect.poll(headerHeight).toBe(expandedHeight);
  await expect.poll(offsetMatchesHeader).toBe(true);
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});
