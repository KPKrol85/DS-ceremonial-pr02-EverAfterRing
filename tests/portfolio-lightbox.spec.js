import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

// Royal Classic is the featured story before the portfolio index in `portfolio.html`.
const FIRST_TITLE = "Royal Classic";
const FIRST_DESCRIPTION = "Pałacowa elegancja z akcentami złota i ciepłego światła.";
const STANDARD_SIZES = "(min-width: 1200px) 1100px, 92vw";

const loadPortfolio = async (page) => {
  await acceptProjectNotice(page);
  await page.goto("/portfolio.html");
};

const portfolioTrigger = (page, title = FIRST_TITLE) => page.getByRole("button", { name: `Powiększ zdjęcie: ${title}` });
const getLightbox = (page) => page.locator("[data-lightbox]");
const fullscreenButton = (lightbox) => lightbox.locator("[data-lightbox-fullscreen]");
const closeButton = (lightbox) => lightbox.getByRole("button", { name: "Zamknij powiększenie" });

const expectFocusCycle = async (start, other) => {
  await expect(start).toBeFocused();
  for (const key of ["Tab", "Shift+Tab"]) {
    for (const control of [other, start]) {
      await start.page().keyboard.press(key);
      await expect(control).toBeFocused();
      await expect(control).toHaveCSS("outline-style", "solid");
    }
  }
};

const expectMode = async (lightbox, mode) => {
  if (mode) await expect(lightbox).toHaveAttribute("data-fullscreen", mode);
  else await expect(lightbox).not.toHaveAttribute("data-fullscreen");

  await expect(fullscreenButton(lightbox)).toHaveAccessibleName(mode ? "Wyłącz pełny ekran" : "Włącz pełny ekran");
  await expect(lightbox.locator(mode ? ".lightbox__enter-fullscreen" : ".lightbox__exit-fullscreen")).toHaveCSS("display", "none");

  const pictureSources = lightbox.locator("picture source, picture img");
  await expect(pictureSources).toHaveCount(3);
  for (const source of await pictureSources.all()) {
    await expect(source).toHaveAttribute("sizes", mode ? "100vw" : STANDARD_SIZES);
  }
};

const expectNativeFullscreen = async (page, active) => {
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className ?? null)).toBe(
    active ? "lightbox__figure" : null
  );
};

for (const media of [{ colorScheme: "light" }, { colorScheme: "dark" }, { colorScheme: "light", forcedColors: "active" }]) {
  test(`all portfolio images show a two-color inset focus indicator in ${media.forcedColors ? "forced colors" : media.colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ ...media, reducedMotion: "reduce" });
    await loadPortfolio(page);

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Przejdź do treści" })).toBeFocused();
    await page.keyboard.press("Enter");

    const triggers = page.getByRole("button", { name: /^Powiększ zdjęcie:/ });
    await expect(triggers).toHaveCount(9);
    for (const trigger of await triggers.all()) {
      await page.keyboard.press("Tab");
      await expect(trigger).toBeFocused();
      const ring = await trigger.evaluate((element) => {
        const { content, inset, borderTopWidth, borderTopColor, outlineWidth, outlineColor } = getComputedStyle(element, "::after");
        return { content, inset, borderTopWidth, borderTopColor, outlineWidth, outlineColor };
      });
      expect(ring).toMatchObject({ content: '""', inset: "4px", borderTopWidth: "2px", outlineWidth: "2px" });
      expect(ring.borderTopColor).not.toBe(ring.outlineColor);
    }
  });
}

test("a portfolio image opens the shared lightbox and returns focus when it closes", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/portfolio.html");

  const trigger = page.getByRole("button", { name: `Powiększ zdjęcie: ${FIRST_TITLE}` });
  // A closed `dialog` is out of the accessibility tree, so the element is addressed through its
  // authored hook and the dialog semantics are asserted as part of the contract.
  const lightbox = page.locator("[data-lightbox]");

  await expect(trigger).toBeVisible();
  await expect(lightbox).toBeHidden();

  await trigger.dblclick();

  await expect(lightbox).toBeVisible();
  await expectMode(lightbox);
  await expect(lightbox).toHaveRole("dialog");
  await expect(lightbox).toHaveAccessibleName(FIRST_TITLE);
  await expect(lightbox.getByRole("heading", { name: FIRST_TITLE })).toBeVisible();
  await expect(lightbox.getByText(FIRST_DESCRIPTION)).toBeVisible();
  // The enlarged copy carries the card image's own alternative text.
  await expect(
    lightbox.getByRole("img", {
      name: "Pałacowa sala balowa z kryształowym żyrandolem, złoconymi sztukateriami i stołami w świetle świec"
    })
  ).toBeVisible();

  // The close control remains the initial focus target after adding the fullscreen control.
  const close = lightbox.getByRole("button", { name: "Zamknij powiększenie" });
  await expect(close).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();

  // Keyboard activation opens the same lightbox from a single key press.
  await page.keyboard.press("Enter");
  await expect(lightbox).toBeVisible();
  await expectMode(lightbox);
  await expectFocusCycle(close, fullscreenButton(lightbox));
  await close.click();
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.keyboard.press(" ");
  await expect(lightbox).toBeVisible();
  await expectMode(lightbox);
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();

  // A single mouse click is not an opening gesture; it is checked last so no later mouse
  // activity can extend it into a double-click.
  await trigger.click();
  await expect(lightbox).toBeHidden();
});

test("double-click toggles native fullscreen on the photo and responds to an external exit", async ({ page }) => {
  await loadPortfolio(page);
  const trigger = portfolioTrigger(page);
  await trigger.dblclick();
  const lightbox = getLightbox(page);
  const image = lightbox.getByRole("img");
  const candidateSets = (scope) => scope.locator("picture [srcset]").evaluateAll(
    (elements) => elements.map((element) => element.getAttribute("srcset"))
  );

  await expectMode(lightbox);
  const candidates = await candidateSets(trigger);
  expect(candidates).toHaveLength(3);

  await image.dblclick();
  await expectNativeFullscreen(page, true);
  await expectMode(lightbox, "native");
  expect(await candidateSets(lightbox)).toEqual(candidates);
  await expect(lightbox).toHaveAccessibleName(FIRST_TITLE);
  await expect(lightbox).toHaveAccessibleDescription(FIRST_DESCRIPTION);
  await expect(closeButton(lightbox)).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/is-lightbox-open/);

  await image.dblclick();
  await expectNativeFullscreen(page, false);
  await expectMode(lightbox);
  await expect(lightbox.getByText(FIRST_DESCRIPTION)).toBeVisible();

  await fullscreenButton(lightbox).click();
  await expectNativeFullscreen(page, true);
  await page.evaluate(() => document.exitFullscreen());
  await expectNativeFullscreen(page, false);
  await expectMode(lightbox);
  await expect(lightbox).toBeVisible();

  await page.mouse.click(4, 4);
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("Escape leaves native fullscreen before closing and the close control restores focus", async ({ page }) => {
  await loadPortfolio(page);
  const trigger = portfolioTrigger(page);
  await trigger.press("Enter");
  const lightbox = getLightbox(page);
  const fullscreen = fullscreenButton(lightbox);

  await expect(closeButton(lightbox)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(fullscreen).toBeFocused();
  await page.keyboard.press("Enter");
  await expectNativeFullscreen(page, true);
  await expectMode(lightbox, "native");
  await expectFocusCycle(fullscreen, closeButton(lightbox));

  await page.keyboard.press("Escape");
  await expectNativeFullscreen(page, false);
  await expectMode(lightbox);
  await expect(lightbox).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/is-lightbox-open/);
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press("Enter");
  await expectMode(lightbox);
  await fullscreen.click();
  await expectNativeFullscreen(page, true);
  await closeButton(lightbox).click();
  await expectNativeFullscreen(page, false);
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator("body")).not.toHaveClass(/is-lightbox-open/);

  const next = portfolioTrigger(page, "Garden Elegance");
  await next.press("Enter");
  await expectMode(lightbox);
  await expect(lightbox).toHaveAccessibleName("Garden Elegance");
  await expect(closeButton(lightbox)).toBeFocused();
});

test("the keyboard controls and dismissal work with the CSS fallback", async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = undefined;
  });
  await loadPortfolio(page);
  const trigger = portfolioTrigger(page);
  await trigger.press("Enter");
  const lightbox = getLightbox(page);
  const fullscreen = fullscreenButton(lightbox);

  await expect(closeButton(lightbox)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(fullscreen).toBeFocused();
  await page.keyboard.press("Space");
  await expectMode(lightbox, "fallback");
  await expectNativeFullscreen(page, false);
  await expectFocusCycle(fullscreen, closeButton(lightbox));
  await expect(lightbox).toHaveAccessibleDescription(FIRST_DESCRIPTION);

  await page.keyboard.press("Escape");
  await expectMode(lightbox);
  await expect(lightbox).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/is-lightbox-open/);
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press("Enter");
  await expectMode(lightbox);
  await fullscreen.click();
  await expectMode(lightbox, "fallback");
  await closeButton(lightbox).click();
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expectMode(lightbox);
});

test("a rejected native request falls back without an uncaught error", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", { value: true });
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError("Fullscreen request rejected"));
  });
  await loadPortfolio(page);
  const trigger = portfolioTrigger(page);
  await trigger.press("Enter");
  const lightbox = getLightbox(page);
  await fullscreenButton(lightbox).click();
  await expectMode(lightbox, "fallback");
  await expectNativeFullscreen(page, false);

  await fullscreenButton(lightbox).click();
  await expectMode(lightbox);
  await expect(lightbox).toBeVisible();
  expect(errors).toEqual([]);
});

test("a pending native request is issued once and cannot take over a reopened dialog", async ({ page }) => {
  await page.addInitScript(() => {
    // Control the event and promise timing independently of the browser.
    let active = null;
    window.fullscreenCalls = { enter: 0, exit: 0 };
    Object.defineProperties(document, {
      fullscreenEnabled: { value: true },
      fullscreenElement: { get: () => active },
    });
    Element.prototype.requestFullscreen = function () {
      window.fullscreenCalls.enter += 1;
      return new Promise((resolve) => {
        window.finishFullscreenRequest = () => {
          active = this;
          document.dispatchEvent(new Event("fullscreenchange"));
          resolve();
        };
      });
    };
    document.exitFullscreen = async () => {
      window.fullscreenCalls.exit += 1;
      active = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });
  await loadPortfolio(page);
  const trigger = portfolioTrigger(page);
  await trigger.press("Enter");
  const lightbox = getLightbox(page);
  const fullscreen = fullscreenButton(lightbox);
  await fullscreen.click();
  await fullscreen.click();
  expect(await page.evaluate(() => window.fullscreenCalls.enter)).toBe(1);

  await closeButton(lightbox).click();
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
  await portfolioTrigger(page, "Garden Elegance").press("Enter");
  await expectMode(lightbox);

  await page.evaluate(() => window.finishFullscreenRequest());
  await expect.poll(() => page.evaluate(() => window.fullscreenCalls)).toEqual({ enter: 1, exit: 1 });
  await expectMode(lightbox);
  await expect(lightbox).toHaveAccessibleName("Garden Elegance");
  await expect(closeButton(lightbox)).toBeFocused();
});

test.describe("lightbox on a touch viewport", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("a single tap opens the lightbox and two photo taps toggle fullscreen", async ({ page, context }) => {
    await loadPortfolio(page);
    await portfolioTrigger(page).tap();
    const lightbox = getLightbox(page);
    const image = lightbox.getByRole("img");
    await expectMode(lightbox);
    await expect(closeButton(lightbox)).toBeFocused();
    await expect(image).toHaveCSS("touch-action", "manipulation");

    const tapPoint = async () => {
      const { x, y, width, height } = await image.boundingBox();
      return { x: x + width / 2, y: y + height / 2 };
    };
    const tap = ({ x, y }) => page.touchscreen.tap(x, y);
    const point = await tapPoint();
    await tap(point);
    await expectMode(lightbox);

    const input = await context.newCDPSession(page);
    await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await input.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: point.x + 48, y: point.y }] });
    await input.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await input.detach();
    await tap(point);
    await expectMode(lightbox);
    await tap(point);
    await expectNativeFullscreen(page, true);
    await expectMode(lightbox, "native");

    // A compatibility double-click after the touch gesture cannot undo the transition.
    await image.dispatchEvent("dblclick");
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expectNativeFullscreen(page, true);

    const expandedPoint = await tapPoint();
    await tap(expandedPoint);
    await tap(expandedPoint);
    await expectNativeFullscreen(page, false);
    await expectMode(lightbox);
    await expect(lightbox).toBeVisible();
  });
});
