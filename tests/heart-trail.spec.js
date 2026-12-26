import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

const MAX_PARTICLES = 24;
const MAX_LIFETIME = 1300;

// Tall enough to show the whole contact card without scrolling.
test.use({ viewport: { width: 1280, height: 1600 } });

const getArea = (page) => page.locator("[data-heart-trail]");

// Records every canvas frame as the list of heart sizes drawn in it. The page clock is paused, so
// frames advance only through `page.clock.runFor()`.
const loadContact = async (page) => {
  await acceptProjectNotice(page);
  await page.addInitScript(() => {
    window.trailFrames = [];
    const { clearRect, fill } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      window.trailFrames.push([]);
      return clearRect.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.fill = function (...args) {
      const { a, b } = this.getTransform();
      window.trailFrames.at(-1).push(Math.hypot(a, b) / window.devicePixelRatio);
      return fill.apply(this, args);
    };
  });
  await page.clock.install({ time: 0 });
  await page.goto("/contact.html");
  await page.clock.pauseAt(60_000);
};

const getFrames = (page) => page.evaluate(() => window.trailFrames);
const countDrawnHearts = async (page) => (await getFrames(page)).flat().length;

const countPaintedPixels = (page) =>
  getArea(page).locator("canvas").evaluate((canvas) => {
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    return data.filter((value, index) => index % 4 === 3 && value > 0).length;
  });

// Each step is longer than the emission distance and lasts one emission interval.
const sweepMouse = async (page, steps) => {
  const { x, y, width, height } = await getArea(page).boundingBox();
  for (let step = 0; step < steps; step += 1) {
    await page.mouse.move(x + 20 + ((step * 30) % (width - 40)), y + height / 2);
    await page.clock.runFor(50);
  }
};

const leaveArea = (page) => page.mouse.move(5, 5);

const expectIdle = async (page) => {
  expect(await countPaintedPixels(page)).toBe(0);
  const { length } = await getFrames(page);
  await page.clock.runFor(500);
  expect(await getFrames(page)).toHaveLength(length);
};

test("mouse movement releases hearts that fade out and leave the canvas idle", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await loadContact(page);

  const area = getArea(page);
  await expect(area).toHaveAttribute("aria-hidden", "true");
  await expect(area.locator("canvas")).toHaveCSS("pointer-events", "none");

  // A pointer resting inside the area releases nothing.
  await area.hover();
  await page.clock.runFor(500);
  expect(await getFrames(page)).toEqual([]);

  await sweepMouse(page, 20);
  expect(await countPaintedPixels(page)).toBeGreaterThan(0);

  await leaveArea(page);
  const remaining = (await getFrames(page)).at(-1).length;
  await page.clock.runFor(100);
  const fading = (await getFrames(page)).at(-1).length;
  expect(fading).toBeGreaterThan(0);
  expect(fading).toBeLessThanOrEqual(remaining);

  await page.clock.runFor(MAX_LIFETIME);
  await expectIdle(page);

  const sizes = (await getFrames(page)).flat();
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(6);
  expect(Math.max(...sizes)).toBeLessThanOrEqual(14);
  expect(errors).toEqual([]);
});

test("continuous movement never exceeds the particle limit or runs a second frame loop", async ({ page }) => {
  // The longest lifetime makes the emission rate alone exceed the limit.
  await page.addInitScript(() => {
    Math.random = () => 0.999;
  });
  await loadContact(page);
  await sweepMouse(page, 60);

  expect(Math.max(...(await getFrames(page)).map((hearts) => hearts.length))).toBe(MAX_PARTICLES);

  const { length } = await getFrames(page);
  await page.clock.runFor(160);
  expect((await getFrames(page)).length - length).toBeLessThanOrEqual(11);
});

test("the effect follows the motion preference while the page is open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await loadContact(page);
  await sweepMouse(page, 5);
  expect(await countDrawnHearts(page)).toBe(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await sweepMouse(page, 5);
  expect(await countPaintedPixels(page)).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => countPaintedPixels(page)).toBe(0);
  await expectIdle(page);
  const drawn = await countDrawnHearts(page);
  await sweepMouse(page, 5);
  expect(await countDrawnHearts(page)).toBe(drawn);
});

test("hiding the document clears the hearts and stops the animation", async ({ page }) => {
  await loadContact(page);
  await sweepMouse(page, 5);
  expect(await countPaintedPixels(page)).toBeGreaterThan(0);

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expectIdle(page);
});

test("touch input releases no hearts where the mouse does", async ({ page, context }) => {
  await loadContact(page);
  const area = getArea(page);

  // Without a scroll gesture to claim the drag, every touch move reaches the area.
  await area.evaluate((element) => {
    element.style.touchAction = "none";
    window.touchMoves = 0;
    element.addEventListener("pointermove", ({ pointerType }) => {
      if (pointerType === "touch") window.touchMoves += 1;
    });
  });

  const { x, y } = await area.boundingBox();
  const input = await context.newCDPSession(page);
  const send = (type, touchPoints) => input.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", [{ x: x + 40, y: y + 100 }]);
  for (let step = 1; step <= 6; step += 1) {
    await send("touchMove", [{ x: x + 40 + step * 40, y: y + 100 }]);
    await page.clock.runFor(50);
  }
  await send("touchEnd", []);
  await input.detach();

  expect(await page.evaluate(() => window.touchMoves)).toBeGreaterThan(1);
  expect(await countDrawnHearts(page)).toBe(0);

  await sweepMouse(page, 5);
  expect(await countDrawnHearts(page)).toBeGreaterThan(0);
});

test("the decoration leaves contact links, form input, and keyboard order untouched", async ({ page }) => {
  await loadContact(page);
  const name = page.getByRole("textbox", { name: "Imię i nazwisko" });
  await name.click();
  await sweepMouse(page, 5);
  expect(await countPaintedPixels(page)).toBeGreaterThan(0);

  await page.keyboard.type("Anna Kowalska");
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("Anna Kowalska");

  // Trial clicks run the full hit-testing without following the links.
  const card = page.getByRole("region", { name: "Kontakt bezpośredni z autorem" });
  const mapLink = card.getByRole("link", { name: "Otwórz lokalizację w Google Maps" });
  await card.getByRole("link", { name: "studio@kpcode.pl" }).click({ trial: true });
  await card.getByRole("link", { name: "+48 533 537 091" }).click({ trial: true });
  await mapLink.click({ trial: true });

  await mapLink.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("contentinfo").locator(":focus")).toHaveCount(1);
});

test.describe("contact card on a touch viewport", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("the decoration takes no space", async ({ page }) => {
    await loadContact(page);
    const area = getArea(page);
    expect((await area.boundingBox()).height).toBe(0);

    const cardHeight = () => area.evaluate((element) => element.parentElement.getBoundingClientRect().height);
    const height = await cardHeight();
    await area.evaluate((element) => {
      element.style.display = "none";
    });
    expect(await cardHeight()).toBe(height);
  });
});
