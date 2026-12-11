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
