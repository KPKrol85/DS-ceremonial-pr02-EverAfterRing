import { createServer } from "node:http";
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

      const requiredIds = ["name", "email", "message"];
      await expect(form.locator("[required]")).toHaveCount(requiredIds.length);
      await form.getByRole("button", { name: "Wyślij zapytanie" }).click();
      await expect(form.locator('[data-validate][aria-invalid="true"]')).toHaveCount(requiredIds.length);
      for (const [index, control] of controls.entries()) {
        const id = await control.getAttribute("id");
        const required = requiredIds.includes(id);
        if (required) {
          await expect(control).toHaveAttribute("required", "");
          await expect(control).toHaveAttribute("aria-invalid", "true");
          await expect(control).toHaveAccessibleDescription("To pole jest wymagane.");
        } else {
          await expect(control).not.toHaveAttribute("aria-invalid");
        }
        const boundary = await readBoundary(control);
        expectBoundary(boundary, required ? invalidColor : normalColor);
        const label = "#" + boundary.id + " size after validation";
        const before = sizes[index];
        expect(boundary.size.width, label).toBe(before.width);
        expect(boundary.size.height, label).toBe(before.height);
      }

      const guests = form.getByRole("spinbutton", { name: "Liczba gości (opcjonalnie)", exact: true });
      await guests.fill("5");
      await guests.blur();
      await expect(guests).toHaveAttribute("aria-invalid", "true");
      await expect(guests).toHaveAccessibleDescription("Podaj liczbę gości od 10 do 400.");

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

const VALID_CONTACT = {
  name: "Anna Kowalska",
  email: "anna.kowalska@example.com",
  message: "Piszę w sprawie witryny EverAfter Ring."
};

const VALID_INQUIRY = {
  ...VALID_CONTACT,
  date: "2027-06-19",
  city: "Kraków",
  budget: "50 000 – 80 000 zł",
  package: "Signature",
  guests: "120",
  message: "Planujemy przyjęcie w plenerze i prosimy o propozycję pakietu."
};

// The `action` of the contact form, which is also the Netlify Forms success page.
const FORM_ACTION = "/thank-you.html";
const SUBMITTING_MESSAGE = "Wysyłanie zapytania…";
const RECOVERY_MESSAGE = "Nie można potwierdzić dostarczenia zapytania. Ponowna wysyłka może spowodować duplikat.";

const contactForm = (page) => page.locator("form[data-contact-form]");

const fillContactDetails = async (form, values = VALID_CONTACT) => {
  await form.getByRole("textbox", { name: "Imię i nazwisko" }).fill(values.name);
  await form.getByRole("textbox", { name: "Email", exact: true }).fill(values.email);
  await form.getByRole("textbox", { name: "Wiadomość" }).fill(values.message);
};

const fillValidInquiry = async (form) => {
  await fillContactDetails(form, VALID_INQUIRY);
  await form.getByLabel("Data wydarzenia (opcjonalnie)", { exact: true }).fill(VALID_INQUIRY.date);
  await form.getByRole("textbox", { name: "Miasto / region (opcjonalnie)", exact: true }).fill(VALID_INQUIRY.city);
  await form.getByRole("combobox", { name: "Budżet (opcjonalnie)", exact: true }).selectOption({ label: VALID_INQUIRY.budget });
  await form.getByRole("combobox", { name: "Preferowany pakiet (opcjonalnie)", exact: true }).selectOption({ label: VALID_INQUIRY.package });
  await form.getByRole("spinbutton", { name: "Liczba gości (opcjonalnie)", exact: true }).fill(VALID_INQUIRY.guests);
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
  test(`${title} keeps the optional package placeholder selected`, async ({ page }) => {
    await acceptProjectNotice(page);
    await page.goto(`/contact.html${query}`);

    const packageSelect = contactForm(page).getByRole("combobox", { name: "Preferowany pakiet (opcjonalnie)", exact: true });
    await expect(packageSelect).toHaveValue("");
    await expect(packageSelect.locator("option:checked")).toHaveText("Wybierz pakiet");
    await expect(packageSelect.locator("option")).toHaveCount(4);
    await packageSelect.focus();
    await packageSelect.blur();
    expect(await packageSelect.evaluate((select) => select.validity.valid)).toBe(true);
    await expect(packageSelect).not.toHaveAttribute("aria-invalid");
    await expect(packageSelect).toHaveAccessibleDescription("");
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

for (const [description, selection] of [["changed", "Signature"], ["cleared", ""]]) {
  test(`a ${description} package is preserved after browser Back from an HTTP 500 response`, async ({ page }) => {
    await acceptProjectNotice(page);
    const packages = [];
    await page.route(`**${FORM_ACTION}`, async (route) => {
      const request = route.request();
      if (request.method() !== "POST") return route.continue();

      packages.push(new URLSearchParams(request.postData() ?? "").get("package"));
      await route.fulfill({
        status: packages.length === 1 ? 500 : 200,
        contentType: "text/html; charset=utf-8",
        body: "<!doctype html><title>Contact form test</title>"
      });
    });

    const destination = "/contact.html?package=Essential";
    await page.goto(destination);
    const form = contactForm(page);
    const packageSelect = form.getByRole("combobox", { name: "Preferowany pakiet (opcjonalnie)", exact: true });
    const submit = form.getByRole("button", { name: "Wyślij zapytanie" });
    await expect(packageSelect).toHaveValue("Essential");
    await packageSelect.selectOption(selection);
    await expect(packageSelect).toHaveValue(selection);
    await fillContactDetails(form);

    const [failure] = await Promise.all([
      page.waitForResponse((response) =>
        new URL(response.url()).pathname === FORM_ACTION && response.request().method() === "POST"),
      submit.click()
    ]);
    expect(failure.status()).toBe(500);
    await page.waitForURL(`**${FORM_ACTION}`);
    expect(packages).toEqual([selection]);

    await page.goBack();
    await expect(page).toHaveURL(destination);
    await expect(form).toHaveAttribute("data-initialized", "true");
    await expect(packageSelect).toHaveValue(selection);
    await expect(submit).toBeEnabled();

    await submit.click();
    await page.waitForURL(`**${FORM_ACTION}`);
    expect(packages).toEqual([selection, selection]);
  });
}

test("the form introduction names KP_Code Digital Studio as the recipient of a demonstration project", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/contact.html");

  const formSection = page.locator("section").filter({ has: contactForm(page) });
  const disclosure = formSection.getByText("Formularz wysyła wiadomość do autora projektu");

  await expect(disclosure).toBeVisible();
  await expect(disclosure).toContainText("KP_Code Digital Studio");
  await expect(disclosure).toContainText("charakter demonstracyjny");
  await expect(formSection.getByText("Opcjonalne pola dotyczące ślubu")).toBeVisible();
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

test("the live validation summary blocks an invalid optional value and clears before a contact-only POST", async ({ page, context }) => {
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
  const guests = form.getByRole("spinbutton", { name: "Liczba gości (opcjonalnie)", exact: true });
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

  await fillContactDetails(form, { ...VALID_CONTACT, email: "anna.kowalska" });
  await guests.fill("5");
  await expect(status).toBeEmpty();
  expect(await summaryUpdates()).toBe(0);
  await submit.click();

  await expect(status).toHaveText(message);
  await expect(submit).toBeEnabled();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription("Podaj poprawny adres e-mail, np. anna@example.com.");
  await expect(guests).toHaveAttribute("aria-invalid", "true");
  await expect(guests).toHaveAccessibleDescription("Podaj liczbę gości od 10 do 400.");
  expect(await summaryUpdates()).toBe(1);

  await email.fill(VALID_CONTACT.email);
  await expect(email).not.toHaveAttribute("aria-invalid");
  await expect(status).toHaveText(message);
  expect(await summaryUpdates()).toBe(1);

  await submit.click();
  await expect(guests).toBeFocused();
  await expect(status).toHaveText(message);
  expect(await summaryUpdates()).toBe(2);
  await expect(page).toHaveURL("/contact.html");
  expect(submissions).toEqual([]);

  await guests.clear();
  await expect(form.locator("[data-validate][aria-invalid]")).toHaveCount(0);
  await expect(status).toBeEmpty();
  expect(await summaryUpdates()).toBe(3);
  expect(await trailingSpace()).toBeCloseTo(0);
  await summaryObserver.dispose();

  await submit.click();
  await page.waitForURL(`**${FORM_ACTION}`);
  expect(submissions).toHaveLength(1);
  const payload = new URLSearchParams(submissions[0]);
  expect(payload.get("form-name")).toBe("kontakt-everafterring");
  expect(payload.get("bot-field")).toBe("");
  for (const [fieldName, value] of Object.entries(VALID_CONTACT)) {
    expect(payload.get(fieldName), `submitted value of "${fieldName}"`).toBe(value);
  }
  for (const fieldName of ["phone", "date", "city", "budget", "package", "guests"]) {
    expect(payload.get(fieldName), `optional field "${fieldName}"`).toBe("");
  }
});

const WHITESPACE_FIELDS = { name: " \t ", message: " \t\n\n " };
const CONTACT_WITH_MULTILINE_MESSAGE = {
  ...VALID_CONTACT,
  name: "  Łucja  O’Connor-李  ",
  message: " \tDzień dobry,\n\n  Piszę w sprawie witryny. \t\n "
};

const captureContactSubmissions = async (page) => {
  const submissions = [];
  await page.route(`**${FORM_ACTION}`, async (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();

    submissions.push(new URLSearchParams(request.postData() ?? ""));
    await route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Dziękujemy</title>" });
  });
  return submissions;
};

for (const [fieldName, otherFieldName] of [["name", "message"], ["message", "name"]]) {
  test(`a whitespace-only ${fieldName} blocks submission and clears once corrected`, async ({ page }) => {
    await acceptProjectNotice(page);
    const submissions = await captureContactSubmissions(page);
    await page.goto("/contact.html");

    const form = contactForm(page);
    const field = form.locator(`[name="${fieldName}"]`);
    const otherField = form.locator(`[name="${otherFieldName}"]`);
    const status = form.getByRole("status");
    const statusMessage = "Uzupełnij zaznaczone pola, aby wysłać zapytanie.";
    const submit = form.getByRole("button", { name: "Wyślij zapytanie" });
    await fillContactDetails(form);

    await field.fill(WHITESPACE_FIELDS[fieldName]);
    await expect(field).toHaveValue(WHITESPACE_FIELDS[fieldName]);
    expect(await field.evaluate((control) => control.validity.valid)).toBe(false);
    await field.blur();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription("To pole jest wymagane.");
    await expect(status).toBeEmpty();

    await submit.click();
    await expect(field).toBeFocused();
    await expect(form.locator('[aria-invalid="true"]')).toHaveCount(1);
    await expect(status).toHaveText(statusMessage);
    await expect(page).toHaveURL("/contact.html");
    expect(submissions).toHaveLength(0);

    await otherField.fill(WHITESPACE_FIELDS[otherFieldName]);
    await field.fill(CONTACT_WITH_MULTILINE_MESSAGE[fieldName]);
    await expect(field).not.toHaveAttribute("aria-invalid");
    await expect(field).toHaveAccessibleDescription("");
    await expect(status).toHaveText(statusMessage);

    await otherField.fill(CONTACT_WITH_MULTILINE_MESSAGE[otherFieldName]);
    await expect(otherField).not.toHaveAttribute("aria-invalid");
    await expect(otherField).toHaveAccessibleDescription("");
    await expect(status).toBeEmpty();

    await submit.click();
    await page.waitForURL(`**${FORM_ACTION}`);
    expect(submissions).toHaveLength(1);
    const [payload] = submissions;
    expect(payload.get("name")).toBe(CONTACT_WITH_MULTILINE_MESSAGE.name);
    // Native form encoding serializes textarea line endings as CRLF.
    expect(payload.get("message")).toBe(CONTACT_WITH_MULTILINE_MESSAGE.message.replaceAll("\n", "\r\n"));
  });
}

test.describe("native name validation without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "reduce" });

  test("rejects a whitespace-only name and submits a valid name unchanged", async ({ page }) => {
    const submissions = await captureContactSubmissions(page);
    await page.goto("/contact.html");

    const form = contactForm(page);
    const name = form.getByRole("textbox", { name: "Imię i nazwisko" });
    const submit = form.getByRole("button", { name: "Wyślij zapytanie" });
    await expect(form).not.toHaveAttribute("novalidate");
    await expect(form.locator("[data-form-recovery]")).toBeHidden();
    await fillContactDetails(form);

    await name.fill(WHITESPACE_FIELDS.name);
    expect(await name.evaluate((input) => input.validity.patternMismatch)).toBe(true);
    await submit.focus();
    await page.keyboard.press("Enter");
    await expect(name).toBeFocused();
    await expect(page).toHaveURL("/contact.html");
    expect(submissions).toHaveLength(0);

    await name.fill(CONTACT_WITH_MULTILINE_MESSAGE.name);
    await submit.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(`**${FORM_ACTION}`);
    expect(submissions).toHaveLength(1);
    expect(submissions[0].get("name")).toBe(CONTACT_WITH_MULTILINE_MESSAGE.name);
  });
});

test("a pending native submission sends one POST and can be resubmitted after browser Back", async ({ page }) => {
  await acceptProjectNotice(page);
  const submissions = [];
  let releaseResponse;
  const responseGate = new Promise((resolve) => { releaseResponse = resolve; });
  const isContactPost = (request) => request.method() === "POST" && new URL(request.url()).pathname === FORM_ACTION;
  await page.route(`**${FORM_ACTION}`, async (route) => {
    const request = route.request();
    if (!isContactPost(request)) return route.continue();

    submissions.push(Object.fromEntries(new URLSearchParams(request.postData() ?? "")));
    await responseGate;
    await route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Dziękujemy</title>" });
  });
  await page.goto("/contact.html");
  const form = contactForm(page);
  const submit = form.locator('button[type="submit"]');
  const status = form.getByRole("status");
  await fillValidInquiry(form);

  try {
    const firstPost = page.waitForRequest(isContactPost);
    // Sample the pending document before the delayed response can replace it.
    const pending = await submit.evaluate((button) => {
      button.scrollIntoView({ block: "center", behavior: "instant" });
      const { x, y, width, height } = button.getBoundingClientRect();
      button.click();
      button.form.querySelector('[name="email"]').focus({ preventScroll: true });

      return {
        disabled: button.disabled,
        label: button.textContent,
        status: button.form.querySelector("[data-form-status]").textContent,
        center: { x: x + width / 2, y: y + height / 2 }
      };
    });
    expect((await firstPost).isNavigationRequest()).toBe(true);
    expect(pending).toMatchObject({ disabled: true, label: SUBMITTING_MESSAGE, status: SUBMITTING_MESSAGE });
    await expect.poll(() => submissions.length).toBe(1);

    await page.keyboard.press("Enter");
    await page.mouse.click(pending.center.x, pending.center.y);
    expect(submissions).toHaveLength(1);
  } finally {
    releaseResponse();
  }

  await page.waitForURL(`**${FORM_ACTION}`);
  expect(submissions).toHaveLength(1);
  await page.goBack();
  await expect(page).toHaveURL("/contact.html");
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAccessibleName("Wyślij zapytanie");
  await expect(status).toBeEmpty();
  await expect(form.locator("[data-form-recovery]")).toBeHidden();

  await submit.click();
  await page.waitForURL(`**${FORM_ACTION}`);
  const expectedPayload = { "form-name": "kontakt-everafterring", "bot-field": "", phone: "", ...VALID_INQUIRY };
  expect(submissions).toEqual([expectedPayload, expectedPayload]);
});

test("a simulated persisted pageshow resets pending feedback without clearing form values", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto("/contact.html");
  const form = contactForm(page);
  const submit = form.locator('button[type="submit"]');
  const status = form.getByRole("status");
  const message = form.getByRole("textbox", { name: "Wiadomość" });
  await fillContactDetails(form);

  // Keep the document mounted to exercise the lifecycle handler separately from browser history.
  await form.evaluate((element) => {
    element.addEventListener("submit", (event) => event.preventDefault(), { once: true });
    element.requestSubmit();
  });
  const repeatBlocked = await form.evaluate((element) => {
    const event = new SubmitEvent("submit", { bubbles: true, cancelable: true });
    return !element.dispatchEvent(event);
  });
  expect(repeatBlocked).toBe(true);
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleName(SUBMITTING_MESSAGE);
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveText(SUBMITTING_MESSAGE);

  const revisedMessage = "Uzupełniona treść zapytania.";
  await message.fill(revisedMessage);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow")));
  await expect(submit).toBeDisabled();
  await expect(status).toHaveText(SUBMITTING_MESSAGE);

  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAccessibleName("Wyślij zapytanie");
  await expect(status).toBeEmpty();
  await expect(message).toHaveValue(revisedMessage);
});

// Let the browser send a real native POST to a loopback socket. Only the built GET resources
// come from Vite preview, so we can hold the POST open or cut its connection before any response.
const startRecoveryServer = async (page, baseURL, disconnect) => {
  const submissions = [];
  const server = createServer((request, response) => {
    if (request.method !== "POST" || request.url !== FORM_ACTION) {
      response.writeHead(404).end();
      return;
    }

    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      submissions.push({ body, response, contentType: request.headers["content-type"] });
      if (submissions.length > 2) {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end("<!doctype html><title>Local form response</title>");
      } else if (disconnect) {
        request.socket.destroy();
      }
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const close = () => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });

  try {
    await page.route(`${origin}/**`, async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({ response: await page.request.get(new URL(pathname + search, baseURL).href) });
    });
    return { origin, submissions, close };
  } catch (error) {
    await close();
    throw error;
  }
};

for (const [description, disconnect] of [["a delayed POST", false], ["an interrupted POST in WebKit", true]]) {
  test(`explicit keyboard recovery from ${description} preserves the form across repeated attempts`, async ({ page, baseURL, browserName }) => {
    test.skip(disconnect && browserName !== "webkit", "WebKit keeps the document open after this connection failure.");
    await acceptProjectNotice(page);
    const { origin, submissions, close } = await startRecoveryServer(page, baseURL, disconnect);
    const destination = origin + "/contact.html?package=Essential";
    const action = origin + FORM_ACTION;
    const form = contactForm(page);
    const submit = form.locator('button[type="submit"]');
    const recovery = form.locator("[data-form-recovery]");
    const status = form.getByRole("status");
    const packageSelect = form.getByRole("combobox", { name: "Preferowany pakiet (opcjonalnie)" });
    const phone = "+48 555 000 123";
    const payload = (selection) => ({ "form-name": "kontakt-everafterring", "bot-field": "", ...VALID_INQUIRY, phone, package: selection });

    try {
      await page.goto(destination);
      await expect(recovery).toBeHidden();
      await expect(packageSelect).toHaveValue("Essential");
      await fillValidInquiry(form);
      await form.getByRole("textbox", { name: "Telefon (opcjonalnie)" }).fill(phone);

      for (const [index, selection] of ["Signature", ""].entries()) {
        await packageSelect.selectOption(selection);
        const requestFailed = page.waitForEvent("requestfailed", {
          predicate: (request) => request.method() === "POST" && request.url() === action
        });
        const pending = await submit.evaluate((button) => {
          const form = button.form;
          const recovery = form.querySelector("[data-form-recovery]");
          button.click();
          const repeatBlocked = !form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
          form.querySelector(".form__hint a").focus({ preventScroll: true });
          recovery.addEventListener("focus", () => console.debug("Recovery button focused"), { once: true });
          return {
            disabled: button.disabled,
            label: button.textContent,
            recoveryVisible: recovery.getClientRects().length > 0,
            repeatBlocked
          };
        });
        expect(pending).toEqual({ disabled: true, label: SUBMITTING_MESSAGE, recoveryVisible: true, repeatBlocked: true });
        await expect.poll(() => submissions.length).toBe(index + 1);
        if (disconnect) await requestFailed;

        const focused = page.waitForEvent("console", { predicate: (message) => message.text() === "Recovery button focused" });
        await page.keyboard.press("Tab");
        await focused;
        await page.keyboard.press("Enter");
        await requestFailed;
        await expect(recovery).toBeHidden();
        await expect(submit).toBeEnabled();
        await expect(submit).toHaveAccessibleName("Wyślij zapytanie");
        await expect(status).toHaveText(RECOVERY_MESSAGE);
        await expect(status).toHaveAttribute("aria-live", "polite");
        await expect(status).toBeFocused();
        expect(await form.evaluate((element) => Object.fromEntries(new FormData(element)))).toEqual(payload(selection));

        if (!disconnect) submissions[index].response.end("<title>Late response</title>");
        await expect(page).toHaveURL(destination);
        expect(submissions).toHaveLength(index + 1);
      }

      const name = form.getByRole("textbox", { name: "Imię i nazwisko" });
      await name.fill(" \t ");
      await expect(status).toHaveText(RECOVERY_MESSAGE);
      await submit.click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAccessibleDescription("To pole jest wymagane.");
      await expect(recovery).toBeHidden();
      expect(submissions).toHaveLength(2);
      await name.fill(VALID_INQUIRY.name);

      await submit.click();
      await page.waitForURL(action);
      expect(submissions.map(({ body }) => Object.fromEntries(new URLSearchParams(body)))).toEqual([
        payload("Signature"), payload(""), payload("")
      ]);
      for (const { contentType } of submissions) {
        expect(contentType).toContain("application/x-www-form-urlencoded");
      }
    } finally {
      await close();
    }
  });
}

const expectContactFollowUp = async (page) => {
  const main = page.getByRole("main");
  await expect(main.locator(".badge")).toHaveText("Kontakt z autorem");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Dziękujemy za zainteresowanie.");
  await expect(main.locator(".hero__tagline")).toHaveText(
    "Jeśli korzystasz z formularza kontaktowego, adresatem Twojej wiadomości jest KP_Code Digital Studio, autor projektu EverAfter Ring."
  );
};

test("direct access to the contact follow-up page shows the recipient and navigation links", async ({ page }) => {
  await acceptProjectNotice(page);
  await page.goto(FORM_ACTION);

  await expectContactFollowUp(page);
  await expect(page).toHaveTitle("Dziękujemy za zainteresowanie – EverAfter Ring");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Wróć na stronę główną" })).toHaveAttribute("href", "index.html");
  await expect(main.getByRole("link", { name: "Kontakt z autorem" })).toHaveAttribute("href", "contact.html");
});

test("a valid submit sends the Netlify Forms payload as a native POST and renders the contact follow-up page", async ({ page }) => {
  await acceptProjectNotice(page);

  const submissions = [];
  // Answer the intercepted POST with the actual built page served by Vite for GET.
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

    const response = await page.request.get(request.url(), { failOnStatusCode: true });
    await route.fulfill({ response });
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
  await expectContactFollowUp(page);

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
