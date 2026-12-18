import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

// This spec checks the shared shell and theme bootstrap on three of the eleven MPA pages.
// The sample covers the home, offer, and contact pages.
const pages = [
  {
    path: "/",
    title: "EverAfter Ring – Planowanie ślubów z klasą",
    heading: "EverAfter Ring – tworzymy śluby, które zostają w pamięci na zawsze."
  },
  {
    path: "/offer.html",
    title: "Oferta – Pakiety EverAfter Ring",
    heading: "Wybierz zakres wsparcia idealny dla Waszej historii."
  },
  {
    path: "/contact.html",
    title: "Kontakt z autorem – EverAfter Ring",
    heading: "Kontakt z autorem projektu"
  }
];

pages.forEach(({ path, title, heading }) => {
  test(`${path} renders its document and the shared shell`, async ({ page }) => {
    await acceptProjectNotice(page);

    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error));

    await page.goto(path);

    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);

    // Readiness evidence rather than a bare response check: the shared header and footer are
    // resolved into the document and the synchronous theme bootstrap has run.
    await expect(page.getByRole("banner").getByRole("navigation", { name: "Główna nawigacja" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    expect(pageErrors).toEqual([]);
  });
});

test("service processes expose named groups with ordered steps", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/services.html");

  const main = page.getByRole("main");
  await expect(main.getByRole("group", { name: /^Proces / })).toHaveCount(10);
  const names = [
    "Proces wyboru lokalizacji",
    "Proces wsparcia logistycznego",
    "Proces koncepcji stylistycznej",
    "Proces florystyki i światła",
    "Proces doboru aut ślubnych",
    "Proces organizacji transportu gości",
    "Proces przygotowania scenariusza wydarzenia",
    "Proces opieki w dniu ślubu",
    "Proces selekcji partnerów",
    "Proces koordynacji współpracy z dostawcami"
  ];

  for (const [index, name] of names.entries()) {
    const list = main.getByRole("group", { name, exact: true }).getByRole("list");
    await expect(list).toHaveJSProperty("tagName", "OL");
    await expect(list.getByRole("listitem")).toHaveCount(index === 0 ? 4 : 3);
  }
});

test("the direct-contact region contains the named location region", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/contact.html");

  const main = page.getByRole("main");
  const contact = main.getByRole("region", { name: "Kontakt bezpośredni z autorem", exact: true });
  const location = contact.getByRole("region", { name: "Tarnów, Polska", exact: true });
  await expect(contact.getByRole("heading", { name: "Kontakt bezpośredni z autorem", level: 2 })).toBeVisible();
  await expect(location.getByRole("heading", { name: "Tarnów, Polska", level: 3 })).toBeVisible();
  await expect(location.getByRole("link", { name: "Otwórz lokalizację w Google Maps" })).toBeVisible();
  await expect(main.getByRole("complementary")).toHaveCount(0);
});
