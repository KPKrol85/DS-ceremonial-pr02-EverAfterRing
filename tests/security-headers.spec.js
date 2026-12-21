import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { htmlPages } from "../scripts/html-shell.mjs";
import { acceptProjectNotice } from "./support/app.js";

const securityHeaders = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=(), fullscreen=(self)"
};

test("the built pages load under the generated policy and authorize exactly their executable inline scripts", async ({ page }) => {
  const hashes = new Set();
  const errors = [];
  let policy;

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("requestfailed", (request) => {
    errors.push(`${request.url()}: ${request.failure().errorText}`);
  });
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      window.cspViolations.push(`${event.effectiveDirective}: ${event.blockedURI}`);
    });
  });

  for (const file of htmlPages) {
    const response = await page.goto(file === "index.html" ? "/" : `/${file}`);
    const headers = response.headers();
    expect(response.status(), file).toBe(200);
    expect(headers, file).toMatchObject(securityHeaders);
    expect(headers["strict-transport-security"], file).toBeUndefined();
    expect(headers["content-security-policy"], file).toBeTruthy();
    policy ??= headers["content-security-policy"];
    expect(headers["content-security-policy"], file).toBe(policy);
    expect(await page.evaluate(() => window.cspViolations), file).toEqual([]);

    // Read text from the browser's HTML parser, independently of the build scanner.
    const scripts = await page.locator("script:not([src])").evaluateAll((elements) =>
      elements.filter((element) => element.type !== "application/ld+json").map((element) => element.text)
    );
    expect(scripts, file).toHaveLength(file === "404.html" ? 2 : 1);
    for (const script of scripts) {
      hashes.add(`'sha256-${createHash("sha256").update(script).digest("base64")}'`);
    }
  }

  expect(policy.split("; ")).toEqual([
    "default-src 'none'",
    ["script-src 'self'", ...[...hashes].sort()].join(" "),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
    "worker-src 'none'"
  ]);
  expect(errors).toEqual([]);
});

test("a nested 404 keeps its skip link and query under the generated policy", async ({ page, baseURL }) => {
  await acceptProjectNotice(page);
  const missingPath = "/missing/csp-check?source=preview";
  const response = await page.goto(missingPath);
  expect(response.status()).toBe(404);
  expect(response.headers()).toMatchObject(securityHeaders);
  expect(response.headers()["content-security-policy"]).toContain("base-uri 'self'");
  await expect(page.locator("base")).toHaveAttribute("href", "/");
  await expect(page.locator(".skip-link")).toHaveAttribute("href", `${missingPath}#main`);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${baseURL}${missingPath}#main`);
});

test("the contact honeypot stays clipped and present in the form data", async ({ page }) => {
  await page.goto("/contact.html");
  const honeypot = page.locator(".form__honeypot");
  await expect(honeypot).toHaveAttribute("aria-hidden", "true");
  await expect(honeypot).toHaveCSS("position", "absolute");
  await expect(honeypot).toHaveCSS("clip", "rect(0px, 0px, 0px, 0px)");
  await expect(honeypot.locator("[name=bot-field]")).toHaveAttribute("tabindex", "-1");
  expect(await page.locator("[data-contact-form]").evaluate((form) => new FormData(form).get("bot-field"))).toBe("");
});
