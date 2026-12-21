import { expect, test } from "@playwright/test";
import { acceptProjectNotice, seedStorage } from "./support/app.js";

const key = "everafterringInstallDismissedAt";
const banner = (page) => page.locator("[data-install-banner]");
const stored = (page) => page.evaluate((name) => localStorage.getItem(name), key);

const offer = (page, outcome = "accepted") => page.evaluate((result) => {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  window.calls ??= 0;
  event.userChoice = new Promise((resolve) => {
    window.choose = () => resolve({ outcome: result });
  });
  event.prompt = () => {
    window.calls++;
    if (result === "error") return Promise.reject(new Error("Consumed"));
  };
  window.dispatchEvent(event);
  return event.defaultPrevented;
}, outcome);

const open = async (page, path = "/", accept = true) => {
  await page.clock.install();
  if (accept) await acceptProjectNotice(page);
  await page.goto(path, { waitUntil: "domcontentloaded" });
};

const show = async (page, outcome) => {
  expect(await offer(page, outcome)).toBe(true);
  await page.clock.fastForward(16000);
  await expect(banner(page)).toBeVisible();
};

test("no offer keeps the shell hidden and preserves the manifest without a worker", async ({ page }) => {
  await open(page);
  await page.clock.fastForward(20000);
  await expect(banner(page)).toBeHidden();
  const manifest = await page.request.get("/assets/favicon/site.webmanifest");
  expect(await manifest.json()).toMatchObject({ id: "/index.html", start_url: "/", scope: "/", display: "standalone" });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test("notice, hidden time and page restoration pause the delay", async ({ page }) => {
  await open(page, "/", false);
  await offer(page);
  await page.clock.fastForward(20000);
  await expect(banner(page)).toBeHidden();
  await page.locator("[data-project-notice-accept]").click();
  await page.clock.fastForward(7000);
  const visibility = (hidden) => page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  await visibility(true);
  await page.clock.fastForward(30000);
  await visibility(false);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await page.clock.fastForward(20000);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await page.clock.fastForward(5000);
  await expect(banner(page)).toBeHidden();
  await page.clock.fastForward(3500);
  await expect(banner(page)).toBeVisible();
});

for (const outcome of ["accepted", "dismissed", "error"]) {
  test("one keyboard prompt handles " + outcome, async ({ page }) => {
    await open(page);
    await show(page, outcome);
    const action = page.getByRole("button", { name: "Zainstaluj aplikację" });
    await page.locator("[data-install-close]").focus();
    await page.keyboard.press("Tab");
    await expect(action).toBeFocused();
    expect(await action.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
    expect(await page.evaluate(() => window.calls)).toBe(0);
    await page.keyboard.press("Enter");
    await page.locator("[data-install-action]").dispatchEvent("click");
    expect(await page.evaluate(() => window.calls)).toBe(1);
    await page.evaluate(() => window.choose());
    await expect(banner(page)).toBeHidden();
    await expect(page.locator("[data-install-action]")).not.toBeFocused();
    expect(await offer(page)).toBe(false);
    expect(Boolean(await stored(page))).toBe(outcome === "dismissed");
  });
}

test("external installation consumes the current offer", async ({ page }) => {
  await open(page);
  await show(page);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(banner(page)).toBeHidden();
  expect(await offer(page)).toBe(false);
});

test("dismissal survives navigation until day seven", async ({ page }) => {
  await open(page);
  await show(page);
  await page.getByRole("button", { name: "Zamknij baner instalacji" }).click();
  const timestamp = Number(await stored(page));
  expect(timestamp).toBeGreaterThan(0);
  await page.clock.setSystemTime(timestamp + 6 * 86400000);
  await page.goto("/offer.html");
  expect(await offer(page)).toBe(false);
  await page.clock.setSystemTime(timestamp + 7 * 86400000);
  await page.reload();
  await show(page);
  expect(await stored(page)).toBeNull();
});

test("invalid storage is discarded", async ({ page }) => {
  await seedStorage(page, { [key]: "invalid" });
  await open(page);
  await show(page);
  expect(await stored(page)).toBeNull();
});

test("blocked storage still allows dismissal for this page", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); }
  }));
  await open(page, "/", false);
  await page.locator("[data-project-notice-accept]").click();
  await show(page);
  await page.locator("[data-install-close]").click();
  expect(await offer(page)).toBe(false);
  await expect(banner(page)).toBeHidden();
});

test("legal and utility documents leave browser offers untouched", async ({ page }) => {
  await acceptProjectNotice(page);
  for (const path of ["terms", "cookies", "privacy-policy", "404", "thank-you"]) {
    await page.goto("/" + path + ".html");
    expect(await offer(page)).toBe(false);
    await expect(banner(page)).toBeHidden();
  }
});

test("standalone mode leaves offers untouched", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await open(page);
  expect(await offer(page)).toBe(false);
});

test("mobile navigation and the portfolio dialog take priority", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/portfolio.html");
  await show(page);
  await page.locator("[data-nav-toggle]").click();
  await expect(banner(page)).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(banner(page)).toBeVisible();
  await page.locator("[data-lightbox-trigger]").first().evaluate((el) => el.click());
  await expect(page.locator("[data-lightbox]")).toBeVisible();
  await expect(banner(page)).toBeHidden();
});

test("contact form focus suspends presentation", async ({ page }) => {
  await open(page, "/contact.html");
  await show(page);
  const field = page.locator("form textarea").first();
  await field.focus();
  await expect(banner(page)).toBeHidden();
  await field.blur();
  await expect(banner(page)).toBeVisible();
});

for (const [width, colorScheme] of [[320, "dark"], [1280, "light"]]) {
  test("responsive reduced motion in " + colorScheme, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await open(page);
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.clock.fastForward(16000);
    const height = await page.evaluate(() => document.body.offsetHeight);
    expect(await offer(page)).toBe(true);
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toHaveCSS("animation-name", "none");
    expect(await banner(page).evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.left >= 16 && box.right <= innerWidth - 16 && box.bottom <= innerHeight - 16 &&
        el.scrollWidth <= el.clientWidth && [...el.querySelectorAll("button")].every((button) =>
          button.offsetWidth >= 44 && button.offsetHeight >= 44);
    })).toBe(true);
    expect(await page.evaluate(() => document.body.offsetHeight)).toBe(height);
  });
}
