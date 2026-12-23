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

const previousButton = (lightbox) => lightbox.getByRole("button", { name: "Poprzednie zdjęcie" });
const nextButton = (lightbox) => lightbox.getByRole("button", { name: "Następne zdjęcie" });

// Every control in its focus order; the cycle is walked once in each direction from `start`.
const expectFocusCycle = async (lightbox, start) => {
  const controls = [previousButton, nextButton, fullscreenButton, closeButton].map((control) => control(lightbox));
  await expect(lightbox.getByRole("button")).toHaveCount(controls.length);
  await expect(start(lightbox)).toBeFocused();

  const first = [previousButton, nextButton, fullscreenButton, closeButton].indexOf(start);
  for (const [key, step] of [["Tab", 1], ["Shift+Tab", -1]]) {
    for (let moved = 1; moved <= controls.length; moved += 1) {
      const control = controls[(first + step * moved + controls.length * 2) % controls.length];
      await lightbox.page().keyboard.press(key);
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

// The authored cards in document order are the expected gallery.
const readCards = (page) =>
  page.locator(".card:has([data-lightbox-trigger])").evaluateAll((cards) =>
    cards.map((card) => ({
      title: card.querySelector(".card__title").textContent.trim(),
      description: card.querySelector(".card__title + p").textContent.trim(),
      alt: card.querySelector("img").alt,
      candidates: [...card.querySelectorAll("picture [srcset]")].map((source) => source.getAttribute("srcset"))
    }))
  );

const expectPhoto = async (lightbox, cards, index) => {
  const { title, description, alt, candidates } = cards[index];
  await expect(lightbox.locator("[data-lightbox-position]")).toHaveText(`${index + 1} / ${cards.length}`);
  await expect(lightbox.getByRole("status")).toHaveText(`Zdjęcie ${index + 1} z ${cards.length}: ${title}`);
  await expect(lightbox).toHaveAccessibleName(title);
  await expect(lightbox).toHaveAccessibleDescription(description);
  await expect(lightbox.getByRole("img")).toHaveCount(1);
  await expect(lightbox.getByRole("img")).toHaveAttribute("alt", alt);
  expect(await lightbox.locator("picture [srcset]").evaluateAll(
    (sources) => sources.map((source) => source.getAttribute("srcset"))
  )).toEqual(candidates);
};

const disableNativeFullscreen = (page) =>
  page.addInitScript(() => {
    Element.prototype.requestFullscreen = undefined;
  });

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
  await expectFocusCycle(lightbox, closeButton);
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
  await expectFocusCycle(lightbox, fullscreenButton);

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
  await expectFocusCycle(lightbox, fullscreenButton);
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

test("every portfolio photo opens at its own position in the gallery", async ({ page }) => {
  await loadPortfolio(page);
  const cards = await readCards(page);
  expect(cards).toHaveLength(9);
  expect(cards[0]).toMatchObject({ title: FIRST_TITLE, description: FIRST_DESCRIPTION });
  const lightbox = getLightbox(page);

  for (const [index, { title }] of cards.entries()) {
    const trigger = portfolioTrigger(page, title);
    await trigger.press("Enter");
    await expectPhoto(lightbox, cards, index);
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test("buttons and arrow keys move through the whole gallery and wrap at both ends", async ({ page }) => {
  await loadPortfolio(page);
  const cards = await readCards(page);
  const last = cards.length - 1;
  const lightbox = getLightbox(page);
  const trigger = portfolioTrigger(page);
  await trigger.press("Enter");

  await previousButton(lightbox).click();
  await expectPhoto(lightbox, cards, last);
  await nextButton(lightbox).click();
  await expectPhoto(lightbox, cards, 0);
  for (let index = 1; index <= last; index += 1) {
    await page.keyboard.press("ArrowRight");
    await expectPhoto(lightbox, cards, index);
  }
  await page.keyboard.press("ArrowRight");
  await expectPhoto(lightbox, cards, 0);
  await page.keyboard.press("ArrowLeft");
  await expectPhoto(lightbox, cards, last);
  // Navigation keeps the focus on the control that was used last.
  await expect(nextButton(lightbox)).toBeFocused();
  await expectMode(lightbox);

  // Clicking the photo moves the focus out of the controls, and the arrow keys keep working.
  await lightbox.getByRole("img").click();
  await page.keyboard.press("ArrowLeft");
  await expectPhoto(lightbox, cards, last - 1);

  // Modified arrows stay with the browser and a held key moves by a single photo.
  await page.keyboard.press("Shift+ArrowRight");
  await expectPhoto(lightbox, cards, last - 1);
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  await expectPhoto(lightbox, cards, last);

  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(lightbox).toBeHidden();

  // The next opening starts from the selected photo, not from the last one displayed.
  await portfolioTrigger(page, cards[2].title).press("Enter");
  await expectPhoto(lightbox, cards, 2);
});

for (const mode of ["native", "fallback"]) {
  test(`gallery navigation keeps ${mode} fullscreen active`, async ({ page }) => {
    if (mode === "fallback") await disableNativeFullscreen(page);
    await loadPortfolio(page);
    const cards = await readCards(page);
    const lightbox = getLightbox(page);
    const trigger = portfolioTrigger(page);
    await trigger.press("Enter");
    await fullscreenButton(lightbox).click();
    await expectMode(lightbox, mode);

    for (const [navigate, index] of [
      [() => nextButton(lightbox).click(), 1],
      [() => page.keyboard.press("ArrowRight"), 2],
      [() => previousButton(lightbox).click(), 1],
      [() => page.keyboard.press("ArrowLeft"), 0],
      [() => page.keyboard.press("ArrowLeft"), cards.length - 1]
    ]) {
      await navigate();
      await expectPhoto(lightbox, cards, index);
      await expectMode(lightbox, mode);
      await expectNativeFullscreen(page, mode === "native");
    }
    await expect(lightbox.locator("[data-lightbox-position]")).toBeVisible();

    await page.keyboard.press("Escape");
    await expectMode(lightbox);
    await expectPhoto(lightbox, cards, cards.length - 1);
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 }
]) {
  test(`gallery controls stay visible and clear of the photo at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await disableNativeFullscreen(page);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await loadPortfolio(page);
    await portfolioTrigger(page).press("Enter");
    const lightbox = getLightbox(page);
    const image = lightbox.getByRole("img");

    for (const mode of [undefined, "fallback"]) {
      if (mode) await fullscreenButton(lightbox).click();
      await expectMode(lightbox, mode);
      await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
      await expect(image).toBeInViewport({ ratio: 1 });
      const photo = await image.boundingBox();
      expect(photo.width / photo.height).toBeCloseTo(4 / 3, 1);

      const position = lightbox.locator("[data-lightbox-position]");
      for (const control of [...await lightbox.getByRole("button").all(), position]) {
        await expect(control).toBeInViewport({ ratio: 1 });
        const box = await control.boundingBox();
        expect(box.y + box.height).toBeLessThanOrEqual(photo.y);
        if (control === position) continue;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  });
}

test("the controls stay in place while the next photo is loading", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await loadPortfolio(page);
  await portfolioTrigger(page).press("Enter");
  const lightbox = getLightbox(page);
  const loaded = () => lightbox.getByRole("img").evaluate((image) => image.complete && image.naturalWidth > 0);
  await expect.poll(loaded).toBe(true);
  const before = await nextButton(lightbox).boundingBox();

  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route("**/portfolio-img/**", async (route) => {
    await held;
    await route.continue();
  });
  await nextButton(lightbox).click();
  await expect(lightbox).toHaveAccessibleName("Garden Elegance");
  expect(await loaded()).toBe(false);
  expect(await nextButton(lightbox).boundingBox()).toEqual(before);
  release();
  await expect.poll(loaded).toBe(true);
  expect(await nextButton(lightbox).boundingBox()).toEqual(before);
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
    await expect(image).toHaveCSS("touch-action", "pan-y pinch-zoom");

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

  // Real touch input through the protocol, so the browser applies `touch-action` as on a device.
  const dragPhoto = async (page, input, offsets, { secondFinger = false } = {}) => {
    const { x, y, width, height } = await getLightbox(page).getByRole("img").boundingBox();
    const start = { x: x + width / 2, y: y + height / 2, id: 0 };
    // Both fingers travel together, so the page keeps its scale and later swipes stay readable.
    const second = { x: start.x + 60, y: start.y + 40, id: 1 };
    const shift = (point, dx, dy) => ({ ...point, x: point.x + dx, y: point.y + dy });
    const send = (type, touchPoints) => input.send("Input.dispatchTouchEvent", { type, touchPoints });

    await send("touchStart", [start]);
    if (secondFinger) await send("touchStart", [start, second]);
    for (const [dx, dy] of offsets) {
      await send("touchMove", (secondFinger ? [start, second] : [start]).map((point) => shift(point, dx, dy)));
    }
    await send("touchEnd", []);
  };
  const LEFT = [[-20, 2], [-60, 5], [-100, 8]];
  const RIGHT = [[20, 2], [60, 5], [100, 8]];

  for (const mode of [undefined, "native", "fallback"]) {
    test(`horizontal swipes navigate in ${mode ?? "standard"} view without other gestures interfering`, async ({ page, context }) => {
      if (mode === "fallback") await disableNativeFullscreen(page);
      await loadPortfolio(page);
      const cards = await readCards(page);
      const last = cards.length - 1;
      await portfolioTrigger(page).tap();
      const lightbox = getLightbox(page);
      if (mode) await fullscreenButton(lightbox).tap();
      await expectMode(lightbox, mode);
      const input = await context.newCDPSession(page);

      await dragPhoto(page, input, LEFT);
      await expectPhoto(lightbox, cards, 1);
      await dragPhoto(page, input, RIGHT);
      await expectPhoto(lightbox, cards, 0);
      await dragPhoto(page, input, RIGHT);
      await expectPhoto(lightbox, cards, last);

      for (const [offsets, options] of [
        [[[-15, 0], [-30, 0]]],
        [[[-60, 0], [-100, 0], [-20, 0]]],
        [[[0, -30], [-5, -100]]],
        [[[-30, -30], [-70, -70]]],
        [LEFT, { secondFinger: true }]
      ]) {
        await dragPhoto(page, input, offsets, options);
        await expectPhoto(lightbox, cards, last);
        await expectMode(lightbox, mode);
      }

      // A swipe between two taps separates them, so neither pair is read as a double tap.
      const image = lightbox.getByRole("img");
      await image.tap();
      await dragPhoto(page, input, LEFT);
      await expectPhoto(lightbox, cards, 0);
      await image.tap();
      await expectMode(lightbox, mode);
      await expect(lightbox).toBeVisible();

      await closeButton(lightbox).tap();
      await expect(lightbox).toBeHidden();
      await expect(portfolioTrigger(page)).toBeFocused();
    });
  }

  test("a pinch-zoomed page keeps horizontal drags for panning", async ({ page, context }) => {
    await loadPortfolio(page);
    const cards = await readCards(page);
    await portfolioTrigger(page).tap();
    const lightbox = getLightbox(page);
    const image = lightbox.getByRole("img");
    const input = await context.newCDPSession(page);

    await input.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    await expect(image).toHaveCSS("touch-action", "manipulation");
    // Swipes are synthesized here because protocol coordinates depend on the zoomed viewport.
    const swipe = () => image.evaluate((element) => {
      const fire = (type, clientX) => element.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX, clientY: 300 })
      );
      fire("pointerdown", 250);
      fire("pointermove", 150);
      fire("pointerup", 150);
    });
    await swipe();
    await expectPhoto(lightbox, cards, 0);

    await input.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
    await expect(image).toHaveCSS("touch-action", "pan-y pinch-zoom");
    await swipe();
    await expectPhoto(lightbox, cards, 1);
  });
});
