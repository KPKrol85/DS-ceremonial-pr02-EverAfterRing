# EverAfterRing — Photography & Asset Redesign

- **Project** EverAfterRing, KP_Code Digital Studio
- **Plan date** 2026-11-29
- **Implementation period** 2026-12-04 to 2026-12-05
- **Archive date** 2026-12-05
- **Status** Editorially archived with outstanding verification and owner decisions.

The generated photography collection depicts fictional wedding scenes and extends the approved Ceremony and planning editorial design, including the arched rings cover (IMP-DESIGN-01) and the featured Royal Classic scene (IMP-DESIGN-03).

## 1–4. Approval, pilot set, generation, and review

The owner supplied the generated photography, confirmed the Netlify deployment, and accepted the overall visual result and the new Open Graph image. The proposed “Quiet Ceremony Editorial” style guide, pilot review, and individual image criteria remain open for explicit confirmation.

## 5. Prepare canonical sources

The owner approved native-resolution 8-bit sRGB PNGs under `assets/img-src/` with no upscaling during optimization (D2). The 16 sources total 41.1 MB and comprise seven 1536 × 1024 heroes and nine 1448 × 1086 portfolio images. The portfolio size superseded the former 1600 × 1200 minimum. The source replacement in `f994678` preceded responsive integration.

The following image IDs were integrated and checked in the production preview. Individual visual sign-off remains pending.

- **IMG-HERO-01 — Rings on linen (home cover)** · `hero.png`
- **IMG-HERO-02 — Planner's desk (contact)** · `hero-contact.png`
- **IMG-HERO-03 — Planning session (about)** · `hero-about.png`
- **IMG-HERO-04 — Stationery suite (offer)** · `hero-offer.png`
- **IMG-HERO-05 — Florist at work (services)** · `hero-services.png`
- **IMG-HERO-06 — Manor avenue (portfolio hero)** · `portfolio-hero.png`
- **IMG-HERO-07 — Orangery threshold (utility pages)** · `hero-detal.png` serves both the thank-you and 404 pages (D3).
- **IMG-PORTFOLIO-01 — Royal Classic (featured scene)** · `royal-classic.png`
- **IMG-PORTFOLIO-02 — Garden Elegance** · `garden-elegance.png`
- **IMG-PORTFOLIO-03 — Urban Minimal** · `urban-minimal.png`
- **IMG-PORTFOLIO-04 — Vineyard Glow** · `vineyard-glow.png`
- **IMG-PORTFOLIO-05 — Modern Classic** · `modern-classic.png`
- **IMG-PORTFOLIO-06 — Intimate Boutique** · `intimate-boutique.png`
- **IMG-PORTFOLIO-07 — Modern Glam** · `modern-glam.png`
- **IMG-PORTFOLIO-08 — Soft Boho** · `soft-boho.png`
- **IMG-PORTFOLIO-09 — Art Deco Night** · `art-deco-night.png`

## 6. Generate variants

- [x] **PIPE-03 — Harden `scripts/optimize-images.mjs`**. Added source preflight checks, EXIF-oriented dimension validation, bounded Sharp concurrency, and per-format reporting, verified with isolated fixtures and a production-equivalent run.

The integration generated 192 variants (84 hero and 108 portfolio, 17.94 MiB) at 400, 800, 1200, and native widths in AVIF, WebP, and JPG. D6 superseded the proposed 1600 px step (PIPE-01). Where display demand exceeds the native width, browsers upscale the largest candidate under the accepted D2 strategy.

## 7. Update markup

- [x] **MARK-01 — Update the 20 `srcset` lists and `width`/`height` attributes**. Aligned all candidates and intrinsic dimensions with the native sources across eight pages.
- [x] **MARK-02 — Standard hero `sizes`**. Matched all six standard heroes to their rendered widths (D9).
- [x] **MARK-03 — Home preview `sizes`**. Matched the three portfolio previews to the measured grid breakpoints (D9).
- [x] **MARK-05 — Unify alt text across pages that share a source**. Matched Polish descriptions to the delivered scenes and synchronized Open Graph and Twitter Card alt text across ten pages.
- [x] **DOC-01 — Update the “1200 px variant” wording**. Recorded the native 1448 px lightbox variant in both README languages and the lightbox source comment.
- [x] **TEST-01 — Update the Royal Classic alt assertion**. Updated the lightbox regression test to match the integrated photograph and verified it on the production preview.

## 8. Resolve duplicates and stale files

- [x] **PIPE-02 — Delete the 48 stale variants reported after regeneration**. Removed unreferenced files (D10) and verified that variants from distinct sources have distinct contents, resolving the Vineyard Glow and Modern Glam duplication.

## 9. Compose the Open Graph image and recapture PWA screenshots

- **IMG-OG-01 — Rings on silk (social plate)**. The owner's complete composition superseded the separate plate and manual typesetting.
- **DER-OG-01 — Shared Open Graph image**. Integrated and locally verified the 1200 × 630 JPEG with the demonstration badge and KP_Code Digital Studio credit. D7 retained the existing URL for `assets/og-img/og-img.jpg`. The file was delivered outside the optimizer.
- [x] **DER-PWA-01 — `screenshot-desktop.png`**. Recaptured the light-theme production home page at 1440 × 900 after the skip-link correction and verified the manifest reference (D8).
- [x] **DER-PWA-02 — `screenshot-mobile.png`**. Recaptured the light-theme production home page at 390 × 844 after the skip-link correction and verified the manifest reference (D8).

The skip-link correction removed the visible edge and shadow when unfocused. Local checks verified keyboard focus, the jump to main content, and the same-document jump on the 404 page.

## Same-cycle follow-up

Fixed contact-form overflow at tablet and small-desktop widths by sizing paired fields to the available form width and allowing native controls to shrink. This followed the photography and screenshot verification. The recorded evidence for this correction is the CSS diff and changelog.

## Completion

**Verified task count** 10 original technical tasks (two pipeline, four markup, one documentation, one regression-test, and two PWA). The 16 photographic integrations and the Open Graph derivative have local evidence and outstanding acceptance or platform verification.

### 10. Historical verification

- The recorded `npm run check` and `npm run build` runs passed. Built copies of the 192 variants, Open Graph JPEG, and final PWA screenshots matched their tracked assets. The two targeted Playwright specs for the lightbox and page loading passed all four tests.
- Chromium production-preview checks covered all eight image pages, light and dark themes at 1440, 1024, 820, 640, and 390 px, and selected DPR 1–3 profiles. Images loaded without failed requests or image-related layout shifts. All 36 lightbox interaction cycles passed, including focus return. Browser coverage was limited to Chromium emulation. The largest recorded non-image shift was 0.0114 on the contact page at 1440 px.
- Recorded size deviations were `hero-detal-800.avif` at 79.5 KiB (70 KB guideline), `garden-elegance-800.avif` at 117.4 KiB (90 KB), `garden-elegance-400.avif` at 36.6 KiB (35 KB), and `og-img.jpg` at 336.7 kB (200 KB). The delivered encodings were retained.

### Follow-up requirements for the next plan

- [ ] **D7 / DER-OG-01** — Re-scrape the existing URL and verify the deployed preview in at least one external platform debugger. Platform preview and cache refresh remain unconfirmed.
- [ ] **D1 and individual image review** — Record approval of the style guide and pilot (IMG-HERO-01, IMG-HERO-03, IMG-PORTFOLIO-01, IMG-PORTFOLIO-09) and confirm prompt use. Review scene and copy fit, realism at 100%, absence of unwanted text, marks, and equipment, safe crops, and exposure in both themes. Confirm the 1440 px cover framing, where the narrower ring is close to the inner line without clipping.
- [ ] **D4** — Confirm that the soft-focus cellist in IMG-PORTFOLIO-06 meets the anonymous-figure policy.
- [ ] **D5** — Decide whether generated-image disclosure or portfolio wording about completed work requires a separate content change.
- [ ] **Weight and screenshot sign-off** — Record owner acknowledgement of the four weight deviations and individual approval of both PWA screenshots.
- [ ] **D11 / MARK-04** — Keep the home-cover `fetchpriority` decision deferred pending measurement of the actual LCP element.
- [ ] **Smoke coverage** — Recover or obtain results for the planned theme spec and full smoke suite. The historical record contains results for the two targeted specs and Chromium preview checks.

### Archival verification and references

The editorial review reconciled the prior plan, the commit history and tracked asset inventory on `main`, and the local documentation links.

The implementation landed on `main` in these commits, in order. [96798b9](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/96798b9db3248a58754fd6215d5907239174b583), [589dc31](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/589dc31367296742781ee51646206ddfeaa4fdcd), [ca2079c](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/ca2079c7cf8a18be560e8ea8bcbc95270e61dd89), [1dc46e0](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/1dc46e05956e9631919429b7575dfe8135db4240), [a5bbad0](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/a5bbad04f3f62763c8e03c8553a398ccb62ae820), [6ecd94b](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/commit/6ecd94bdc5958a14c129b003de042f75d3e0837f).

Project references are the [design completion record](../improvements/IMPROVEMENTS-DESIGN-2026-11-28.md), [plan lifecycle rules](../../../AGENTS.md#development-plan-lifecycle), [testing guide](../../../README.md#testing), and [changelog](../../CHANGELOG.md).
