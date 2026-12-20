import { expect, test } from "@playwright/test";
import { acceptProjectNotice } from "./support/app.js";

test("the shared primary navigation reaches another MPA document and returns to the canonical homepage", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/");

  const primaryNavigation = page.getByRole("banner").getByRole("navigation", { name: "Główna nawigacja" });
  const offerLink = primaryNavigation.getByRole("link", { name: "Oferta", exact: true });
  const homeLink = primaryNavigation.getByRole("link", { name: "Strona główna", exact: true });

  await expect(offerLink).toBeVisible();
  await offerLink.click();

  await expect(page).toHaveURL(/\/offer\.html$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wybierz zakres wsparcia idealny dla Waszej historii.");

  // The build resolves the active primary-navigation state into the emitted document.
  await expect(offerLink).toHaveAttribute("aria-current", "page");
  await expect(homeLink).toHaveAttribute("href", "/");
  await homeLink.click();

  await expect(page).toHaveURL("/");
  await expect(homeLink).toHaveAttribute("aria-current", "page");
  await expect(primaryNavigation.locator('[aria-current="page"]')).toHaveCount(1);
});
