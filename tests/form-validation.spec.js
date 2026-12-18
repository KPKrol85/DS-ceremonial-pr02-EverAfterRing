import { expect, test } from "@playwright/test";
import { acceptProjectNotice, seedStorage, PROJECT_NOTICE_STORAGE_KEY, THEME_STORAGE_KEY } from "./support/app.js";

// Resolves a token from `css/tokens.css` under the active theme, so border expectations follow
// the theme instead of repeating its colour values here.
const resolveToken = (page, property, token) =>
  page.evaluate(
    ([cssProperty, name]) => {
      const probe = document.createElement("span");
      probe.style.setProperty(cssProperty, `var(${name})`);
      document.body.append(probe);
      const value = getComputedStyle(probe).getPropertyValue(cssProperty);
      probe.remove();
      return value;
    },
    [property, token]
  );

const borderColors = (field) =>
  field.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor];
  });

const expectBorderToken = async (field, token) => {
  const expected = await resolveToken(field.page(), "color", token);
  await expect.poll(() => borderColors(field)).toEqual([expected, expected, expected, expected]);
};

const NORMAL_BORDER = "--color-form-border";
const INVALID_BORDER = "--color-error";

// `js/modules/form.js` applies `novalidate` itself, so a submit with a required value missing is
// handled by the module rather than by the browser's own bubbles, and the state it writes is what
// assistive technology reads. This covers that state only, not the form's validation rules.
test("a submit with a required value missing exposes the first invalid field as invalid", async ({ page }) => {
  // The project notice traps focus while it is open, so the accepted state is seeded before load.
  await acceptProjectNotice(page);
  await page.goto("/contact.html");

  const name = page.getByRole("textbox", { name: "Imię i nazwisko" });

  await expect(name).not.toHaveAttribute("aria-invalid");
  // An untouched required field is not styled as invalid before the module marks it.
  await expectBorderToken(name, NORMAL_BORDER);

  await page.getByRole("button", { name: "Wyślij zapytanie" }).click();

  // `name` is the first `[data-validate]` field in the form, so it is the one the module reports.
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toBeFocused();
  // Asserted through the computed description rather than through the error element, so the
  // existing `aria-describedby` relationship is part of what passes.
  await expect(name).toHaveAccessibleDescription("To pole jest wymagane.");
  await expectBorderToken(name, INVALID_BORDER);

  await name.fill("Anna Kowalska");

  // A field that became valid must not keep the invalid state, and its message is cleared with it.
  await expect(name).not.toHaveAttribute("aria-invalid");
  await expect(name).toHaveAccessibleDescription("");
  await expectBorderToken(name, NORMAL_BORDER);
});

const readBoundary = (field) =>
  field.evaluate((element) => {
    const rgba = (color) => color.slice(color.indexOf("(") + 1, -1).split(",").map(Number);
    const over = ([r, g, b, alpha = 1], background) =>
      [r, g, b].map((channel, index) => channel * alpha + background[index] * (1 - alpha));
    const luminance = (color) => color.reduce((sum, channel, index) => {
      const srgb = channel / 255;
      const linear = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
    const contrast = (first, second) => {
      const a = luminance(first);
      const b = luminance(second);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };

    // Resolve the flat backgrounds behind the control from the actual ancestor styles.
    const backgrounds = [];
    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const background = rgba(getComputedStyle(ancestor).backgroundColor);
      backgrounds.push(background);
      if ((background[3] ?? 1) === 1) break;
    }
    const outside = backgrounds.reduceRight((base, background) => over(background, base), [255, 255, 255]);
    const style = getComputedStyle(element);
    const inside = over(rgba(style.backgroundColor), outside);
    // The control fill extends under a translucent border when clipped to the border box.
    const borderBackdrop = style.backgroundClip.split(",").at(-1).trim() === "border-box" ? inside : outside;
    const borders = ["top", "right", "bottom", "left"].map((side) => {
      const color = style.getPropertyValue("border-" + side + "-color");
      const rendered = over(rgba(color), borderBackdrop);
      return {
        side, color,
        width: style.getPropertyValue("border-" + side + "-width"),
        style: style.getPropertyValue("border-" + side + "-style"),
        insideContrast: contrast(rendered, inside),
        outsideContrast: contrast(rendered, outside)
      };
    });

    const { width, height } = element.getBoundingClientRect();
    return {
      id: element.id,
      size: { width, height },
      borders,
      focusVisible: element.matches(":focus-visible"),
      outline: {
        color: style.outlineColor,
        style: style.outlineStyle,
        width: style.outlineWidth,
        offset: style.outlineOffset,
        outsideContrast: contrast(over(rgba(style.outlineColor), outside), outside)
      }
    };
  });

const expectBoundary = ({ id, borders }, expectedColor) => {
  for (const { side, color, width, style, insideContrast, outsideContrast } of borders) {
    const edge = "#" + id + " " + side + " border";
    expect({ color, width, style }, edge).toEqual({ color: expectedColor, width: "1px", style: "solid" });
    expect(insideContrast, edge + " against the control fill").toBeGreaterThanOrEqual(3);
    expect(outsideContrast, edge + " against the surrounding surface").toBeGreaterThanOrEqual(3);
  }
};

const expectFocusOutline = ({ id, focusVisible, outline }, focusColor) => {
  expect(focusVisible, "#" + id + " has keyboard focus").toBe(true);
  expect(outline, "#" + id + " focus outline").toMatchObject({
    color: focusColor, style: "solid", width: "2px", offset: "1px"
  });
  expect(outline.outsideContrast, "#" + id + " focus outline against the surrounding surface").toBeGreaterThanOrEqual(3);
};

for (const theme of ["light", "dark"]) {
  for (const width of [390, 1440]) {
    test("contact field boundaries meet contrast requirements in " + theme + " at " + width + "px", async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await seedStorage(page, { [PROJECT_NOTICE_STORAGE_KEY]: "true", [THEME_STORAGE_KEY]: theme });
      await page.goto("/contact.html");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const normalColor = await resolveToken(page, "color", NORMAL_BORDER);
      const invalidColor = await resolveToken(page, "color", INVALID_BORDER);
      const focusColor = await resolveToken(page, "color", "--color-focus-ring");
      expect(new Set([normalColor, invalidColor, focusColor]).size).toBe(3);

      const form = contactForm(page);
      const fields = form.locator('input:not([type="hidden"]):not([name="bot-field"]), select, textarea');
      await expect(fields).toHaveCount(9);
      const controls = await fields.all();
      const sizes = [];
      for (const control of controls) {
        await expect(control).toBeVisible();
        await expect(control).not.toHaveAttribute("aria-invalid");
        const boundary = await readBoundary(control);
        expectBoundary(boundary, normalColor);
        sizes.push(boundary.size);
      }

      // Establish keyboard modality before moving focus to each control, including native date inputs.
      await page.keyboard.press("Tab");
      for (const control of controls) {
        await control.focus();
        const boundary = await readBoundary(control);
        expectBoundary(boundary, normalColor);
        expectFocusOutline(boundary, focusColor);
      }

      await form.getByRole("button", { name: "Wyślij zapytanie" }).click();
      await expect(form.locator('[data-validate][aria-invalid="true"]')).toHaveCount(8);
      for (const [index, control] of controls.entries()) {
        const validates = (await control.getAttribute("data-validate")) !== null;
        if (validates) {
          await expect(control).toHaveAttribute("aria-invalid", "true");
          await expect(control).toHaveAccessibleDescription("To pole jest wymagane.");
        } else {
          await expect(control).not.toHaveAttribute("aria-invalid");
        }
        const boundary = await readBoundary(control);
        expectBoundary(boundary, validates ? invalidColor : normalColor);
        const label = "#" + boundary.id + " size after validation";
        const before = sizes[index];
        expect(boundary.size.width, label).toBe(before.width);
        // The optional phone can stretch vertically when the adjacent date displays its error.
        if (validates) expect(boundary.size.height, label).toBe(before.height);
      }

      await page.keyboard.press("Tab");
      for (const control of controls) {
        await control.focus();
        const boundary = await readBoundary(control);
        const invalid = (await control.getAttribute("aria-invalid")) === "true";
        expectBoundary(boundary, invalid ? invalidColor : normalColor);
        expectFocusOutline(boundary, focusColor);
      }
    });
  }
}

// Fictional values that satisfy every constraint in `contact.html`: the `email` type, the
// 10–400 `guests` range, and an option of each required select chosen by its visible label.
const VALID_INQUIRY = {
  name: "Anna Kowalska",
  email: "anna.kowalska@example.com",
  date: "2027-06-19",
  city: "Kraków",
  budget: "50 000 – 80 000 zł",
  package: "Signature",
  guests: "120",
  message: "Planujemy przyjęcie w plenerze i prosimy o propozycję pakietu."
};

// The `action` of the contact form, which is also the Netlify Forms success page.
const FORM_ACTION = "/thank-you.html";

const contactForm = (page) => page.locator("form[data-contact-form]");

const fillValidInquiry = async (form, overrides = {}) => {
  const values = { ...VALID_INQUIRY, ...overrides };

  await form.getByRole("textbox", { name: "Imię i nazwisko" }).fill(values.name);
  await form.getByRole("textbox", { name: "Email", exact: true }).fill(values.email);
  await form.getByLabel("Data wydarzenia").fill(values.date);
  await form.getByRole("textbox", { name: "Miasto / region" }).fill(values.city);
  await form.getByRole("combobox", { name: "Budżet" }).selectOption({ label: values.budget });
  await form.getByRole("combobox", { name: "Preferowany pakiet" }).selectOption({ label: values.package });
  await form.getByRole("spinbutton", { name: "Liczba gości" }).fill(values.guests);
  await form.getByRole("textbox", { name: "Wiadomość" }).fill(values.message);
};

for (const packageName of ["Essential", "Signature", "Full Service"]) {
  test(`the ${packageName} inquiry link preselects its package in the contact form`, async ({ page }) => {
    await acceptProjectNotice(page);
    await page.goto("/offer.html");

    const card = page.locator(".card--package").filter({ has: page.getByText(packageName, { exact: true }) });
    const inquiryLink = card.getByRole("link", { name: `Zapytaj o przykładowy pakiet ${packageName}`, exact: true });
    const destination = `contact.html?package=${encodeURIComponent(packageName)}`;

    await expect(inquiryLink).toHaveAttribute("href", destination);
    await inquiryLink.click();

    await expect(page).toHaveURL(new URL(destination, page.url()).href);
    const packageSelect = contactForm(page).getByRole("combobox", { name: "Preferowany pakiet" });
    await expect(packageSelect).toHaveValue(packageName);
    await expect(packageSelect).toBeEnabled();
    await expect(packageSelect).not.toHaveAttribute("aria-invalid");
  });
}

const unselectedPackageCases = [
  { title: "a missing package parameter", query: "" },
  { title: "an unknown package parameter", query: "?package=Unknown" },
  { title: "an empty package parameter", query: "?package=" },
  { title: "a package parameter with different letter case", query: "?package=essential" },
  { title: "a package parameter with surrounding spaces", query: "?package=%20Essential%20" }
];

for (const { title, query } of unselectedPackageCases) {
  test(`${title} keeps the placeholder and required package validation`, async ({ page }) => {
    await acceptProjectNotice(page);

    const submissions = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && new URL(request.url()).pathname === FORM_ACTION) {
        submissions.push(request.url());
      }
    });

    await page.goto(`/contact.html${query}`);

    const form = contactForm(page);
    const packageSelect = form.getByRole("combobox", { name: "Preferowany pakiet" });
    await expect(packageSelect).toHaveValue("");
    await expect(packageSelect.locator("option:checked")).toHaveText("Wybierz pakiet");
    await expect(packageSelect.locator("option")).toHaveCount(4);
    expect(await packageSelect.evaluate((select) => select.validity.valueMissing)).toBe(true);

    // All other required fields are valid, leaving the unchanged placeholder as the only error.
    await fillValidInquiry(form, { package: "Wybierz pakiet" });
    await form.getByRole("button", { name: "Wyślij zapytanie" }).click();

    await expect(packageSelect).toHaveValue("");
    await expect(packageSelect).toHaveAttribute("aria-invalid", "true");
    await expect(packageSelect).toHaveAccessibleDescription("To pole jest wymagane.");
    await expect(packageSelect).toBeFocused();
    await expect(form.locator("[data-validate][aria-invalid]")).toHaveCount(1);
    await expect(form.locator("[data-form-status]")).toHaveText("Uzupełnij zaznaczone pola, aby wysłać zapytanie.");
    expect(new URL(page.url()).pathname).toBe("/contact.html");
    expect(submissions).toEqual([]);
  });
}

test("a user can change a preselected package and submit the current value in the native Netlify payload", async ({ page }) => {
  await acceptProjectNotice(page);

  const submissions = [];
  await page.route(`**${FORM_ACTION}`, async (route) => {
    const request = route.request();
    if (request.method() !== "POST") {
      await route.continue();
      return;
    }

    submissions.push(request.postData() ?? "");
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<!doctype html><title>Dziękujemy</title>"
    });
  });

  await page.goto("/contact.html?package=Essential");

  const form = contactForm(page);
  const packageSelect = form.getByRole("combobox", { name: "Preferowany pakiet" });
  await expect(packageSelect).toHaveValue("Essential");
  await expect(packageSelect).toBeEnabled();

  // The shared helper changes Essential to the valid inquiry's Signature through the select.
  await fillValidInquiry(form);
  await expect(packageSelect).toHaveValue(VALID_INQUIRY.package);
  await expect(page).toHaveURL(/\/contact\.html\?package=Essential$/);
  await form.getByRole("button", { name: "Wyślij zapytanie" }).click();
  await page.waitForURL(`**${FORM_ACTION}`);

  expect(submissions).toHaveLength(1);
  const payload = new URLSearchParams(submissions[0]);
  expect(payload.get("form-name")).toBe("kontakt-everafterring");
  expect(payload.get("package")).toBe(VALID_INQUIRY.package);
});

test("the form introduction names KP_Code Digital Studio as the recipient of a demonstration project", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/contact.html");

  const formSection = page.locator("section").filter({ has: contactForm(page) });
  const disclosure = formSection.getByText("Formularz wysyła wiadomość do autora projektu");

  await expect(disclosure).toBeVisible();
  await expect(disclosure).toContainText("KP_Code Digital Studio");
  await expect(disclosure).toContainText("charakter demonstracyjny");
});

// Each case reaches a message branch through the field's own constraint
// and leaves it on blur, which is where the module validates a single field outside a submit.
const fieldCases = [
  {
    title: "an email without a valid format",
    locate: (form) => form.getByRole("textbox", { name: "Email", exact: true }),
    makeInvalid: (field) => field.fill("anna.kowalska"),
    message: "Podaj poprawny adres e-mail, np. anna@example.com.",
    makeValid: (field) => field.fill(VALID_INQUIRY.email)
  },
  {
    title: "a guest count below the 10–400 range",
    locate: (form) => form.getByRole("spinbutton", { name: "Liczba gości" }),
    makeInvalid: (field) => field.fill("5"),
    message: "Podaj liczbę gości od 10 do 400.",
    makeValid: (field) => field.fill(VALID_INQUIRY.guests)
  },
  {
    title: "a guest count above the 10–400 range",
    locate: (form) => form.getByRole("spinbutton", { name: "Liczba gości" }),
    makeInvalid: (field) => field.fill("500"),
    message: "Podaj liczbę gości od 10 do 400.",
    makeValid: (field) => field.fill(VALID_INQUIRY.guests)
  },
  {
    title: "a guest count outside dynamically changed limits",
    locate: (form) => form.getByRole("spinbutton", { name: "Liczba gości" }),
    makeInvalid: async (field) => {
      await field.evaluate((input) => {
        input.min = "20";
        input.max = "200";
      });
      await field.fill("5");
    },
    message: "Podaj liczbę gości od 20 do 200.",
    makeValid: (field) => field.fill(VALID_INQUIRY.guests)
  },
  ...["min", "max"].map((boundary) => ({
    title: `a guest range error without the ${boundary} boundary`,
    locate: (form) => form.getByRole("spinbutton", { name: "Liczba gości" }),
    makeInvalid: async (field) => {
      await field.evaluate((input, attribute) => input.removeAttribute(attribute), boundary);
      await field.fill(boundary === "min" ? "500" : "5");
    },
    message: "Sprawdź poprawność pola.",
    makeValid: (field) => field.fill(VALID_INQUIRY.guests)
  })),
  {
    title: "a guest count with an unsupported step mismatch",
    locate: (form) => form.getByRole("spinbutton", { name: "Liczba gości" }),
    makeInvalid: (field) => field.fill("10.5"),
    message: "Sprawdź poprawność pola.",
    makeValid: (field) => field.fill(VALID_INQUIRY.guests)
  },
  {
    title: "a non-email type mismatch",
    locate: (form) => form.getByRole("textbox", { name: "Email", exact: true }),
    makeInvalid: async (field) => {
      await field.evaluate((input) => {
        input.type = "url";
      });
      await field.fill("invalid-url");
    },
    message: "Wprowadź poprawny format.",
    makeValid: (field) => field.fill("https://example.com")
  },
  {
    title: "a required budget left on its placeholder option",
    locate: (form) => form.getByRole("combobox", { name: "Budżet" }),
    // The placeholder is the default selection, so focusing and leaving the select is enough.
    makeInvalid: (field) => field.focus(),
    message: "To pole jest wymagane.",
    makeValid: (field) => field.selectOption({ label: VALID_INQUIRY.budget })
  },
  {
    title: "a required message left empty",
    locate: (form) => form.getByRole("textbox", { name: "Wiadomość" }),
    makeInvalid: (field) => field.focus(),
    message: "To pole jest wymagane.",
    makeValid: (field) => field.fill(VALID_INQUIRY.message)
  }
];

for (const { title, locate, makeInvalid, message, makeValid } of fieldCases) {
  test(`${title} is exposed as invalid and recovers once corrected`, async ({ page }) => {
    await acceptProjectNotice(page);
    await page.goto("/contact.html");

    const field = locate(contactForm(page));

    await makeInvalid(field);
    await field.blur();

    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(message);
    await expectBorderToken(field, INVALID_BORDER);

    // The module clears the state on `input` as soon as the field's validity holds again.
    await makeValid(field);

    await expect(field).not.toHaveAttribute("aria-invalid");
    await expect(field).toHaveAccessibleDescription("");
    await expectBorderToken(field, NORMAL_BORDER);
  });
}

test("the live validation summary follows failed submissions and clears when the form recovers", async ({ page, context }) => {
  await acceptProjectNotice(page);

  const submissions = [];
  await page.route(`**${FORM_ACTION}`, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    submissions.push(route.request().postData());
    await route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Dziękujemy</title>" });
  });
  await page.goto("/contact.html");

  const form = contactForm(page);
  const status = form.locator("[data-form-status]");
  const submit = form.getByRole("button", { name: "Wyślij zapytanie" });
  const email = form.getByRole("textbox", { name: "Email", exact: true });
  const budget = form.getByRole("combobox", { name: "Budżet" });
  const message = "Uzupełnij zaznaczone pola, aby wysłać zapytanie.";
  await expect(status).toBeEmpty();

  const cdp = await context.newCDPSession(page);
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "[data-form-status]" });
  const { nodes: [statusNode] } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
  expect(statusNode).toMatchObject({
    ignored: false,
    role: { value: "status" }
  });
  expect(statusNode.properties.find(({ name }) => name === "live")?.value.value).toBe("polite");
  await cdp.detach();

  const trailingSpace = () => submit.evaluate((button) =>
    button.form.getBoundingClientRect().bottom - button.getBoundingClientRect().bottom
  );
  expect(await trailingSpace()).toBeCloseTo(0);

  const summaryObserver = await status.evaluateHandle((element) => {
    let updates = 0;
    new MutationObserver((records) => { updates += records.length; }).observe(element, { childList: true });
    return () => updates;
  });
  const summaryUpdates = () => summaryObserver.evaluate((updates) => updates());

  await fillValidInquiry(form, { email: "anna.kowalska", budget: "Wybierz zakres" });
  await expect(status).toBeEmpty();
  expect(await summaryUpdates()).toBe(0);
  await submit.click();

  await expect(status).toHaveText(message);
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription("Podaj poprawny adres e-mail, np. anna@example.com.");
  await expect(budget).toHaveAttribute("aria-invalid", "true");
  expect(await summaryUpdates()).toBe(1);

  await email.fill(VALID_INQUIRY.email);
  await expect(email).not.toHaveAttribute("aria-invalid");
  await expect(status).toHaveText(message);
  expect(await summaryUpdates()).toBe(1);

  await submit.click();
  await expect(budget).toBeFocused();
  await expect(status).toHaveText(message);
  expect(await summaryUpdates()).toBe(2);
  await expect(page).toHaveURL("/contact.html");
  expect(submissions).toEqual([]);

  await budget.selectOption({ label: VALID_INQUIRY.budget });
  await expect(form.locator("[data-validate][aria-invalid]")).toHaveCount(0);
  await expect(status).toBeEmpty();
  expect(await summaryUpdates()).toBe(3);
  expect(await trailingSpace()).toBeCloseTo(0);
  await summaryObserver.dispose();

  await submit.click();
  await page.waitForURL(`**${FORM_ACTION}`);
  expect(submissions).toHaveLength(1);
  expect(new URLSearchParams(submissions[0]).get("email")).toBe(VALID_INQUIRY.email);
});

test("a valid submit sends the Netlify Forms payload as a native POST to the success page", async ({ page }) => {
  await acceptProjectNotice(page);

  const submissions = [];
  // Only the form's own POST is intercepted. It is answered locally, so the test depends on
  // neither Netlify nor how Vite preview treats a POST to a static file.
  await page.route(`**${FORM_ACTION}`, async (route) => {
    const request = route.request();
    if (request.method() !== "POST") {
      await route.continue();
      return;
    }

    submissions.push({
      method: request.method(),
      url: request.url(),
      contentType: await request.headerValue("content-type"),
      body: request.postData() ?? ""
    });

    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: "<!doctype html><title>Dziękujemy</title>"
    });
  });

  await page.goto("/contact.html");

  const form = contactForm(page);
  await expect(form).toHaveAttribute("action", FORM_ACTION);
  await expect(form).toHaveAttribute("method", "POST");
  await fillValidInquiry(form);

  // The submit handler re-validates every field and prevents the submission if any is invalid,
  // so no invalid state before the click plus an issued POST means validation let it through.
  await expect(form.locator("[data-validate][aria-invalid]")).toHaveCount(0);

  await form.getByRole("button", { name: "Wyślij zapytanie" }).click();

  // The browser itself navigates to the action with the intercepted response.
  await page.waitForURL(`**${FORM_ACTION}`);

  expect(submissions).toHaveLength(1);
  const [submission] = submissions;

  expect(submission.method).toBe("POST");
  expect(new URL(submission.url).pathname).toBe(FORM_ACTION);
  expect(submission.contentType).toContain("application/x-www-form-urlencoded");

  const payload = new URLSearchParams(submission.body);

  expect(payload.get("form-name")).toBe("kontakt-everafterring");
  for (const [fieldName, value] of Object.entries(VALID_INQUIRY)) {
    expect(payload.get(fieldName), `submitted value of "${fieldName}"`).toBe(value);
  }
  // The honeypot must be sent, and sent empty, for Netlify to accept the submission as human.
  expect(payload.has("bot-field")).toBe(true);
  expect(payload.get("bot-field")).toBe("");
});
