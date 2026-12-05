# EverAfterRing — Photography & Asset Redesign

**Project:** EverAfterRing — KP_Code Digital Studio
**Repository:** `KPKrol85/DS-ceremonial-pr02-EverAfterRing`
**Document date:** 2026-11-29 (progress updated 2026-12-04)
**Phase:** Local implementation and verification complete — awaiting deployment checks and owner approvals
**Status:** ACTIVE — the 16 native-resolution PNG photographs are integrated on all 8 image pages and in the lightbox (PIPE-02, PIPE-03, MARK-01–03, DOC-01, TEST-01; Section 8.5). The owner-generated Open Graph image and its alt text are integrated on 10 pages (IMG-OG-01, DER-OG-01, D7, MARK-05; Section 8.6). The PWA screenshots are recaptured from the production build after the skip-link correction (DER-PWA-01, DER-PWA-02, D8; Sections 8.7–8.8). Final local verification is recorded in Section 8.8. The post-deployment Open Graph check and the owner approvals listed in Section 8.8 remain open; the plan is not yet archived.

Evidence labels used throughout:

- **[Measured]** — read from the repository, image metadata, or a headless Chromium render of the current `HEAD` during this analysis.
- **[Recommended]** — professional proposal requiring owner approval.
- **[Assumption]** — not verified; must be confirmed during production.

---

## 1. Project context and objectives

EverAfterRing is a Polish-language, demonstrational wedding-planning website (static HTML, CSS, Vanilla JavaScript, Vite). The completed design cycle (`docs/archive/improvements/IMPROVEMENTS-DESIGN-2026-11-28.md`) established the **Ceremony and planning editorial** direction: an arched home cover, a compact contact hero, editorial planning guides, a featured Royal Classic portfolio scene with an eight-entry index, and closing invitations. That record explicitly separated photography replacement into an independent task and noted two photographic limitations: Vineyard Glow and Modern Glam deliver identical images, and 1200 × 900 portfolio sources limit featured-scene sharpness on high-density screens.

Objectives of the next phase:

1. Replace every photograph with an original, visually consistent, generated collection created specifically for EverAfterRing.
2. Remove unintended duplication, embedded watermarks, generated text, and inaccurate alternative text.
3. Provide sources large enough for the measured display geometry on high-density screens, without excessive repository growth.
4. Support the completed compositions (arch, compact frame, standard framed hero, 4:3 plates, lightbox) without redesigning the site.
5. Refresh the shared Open Graph image and the PWA screenshots, which no longer reflect the completed design.

The owner generates the images with ChatGPT using Section 6. Every generated scene is an **illustrative concept for a fictional demonstration brand**, never documentary evidence of real weddings, clients, or employees.

---

## 2. Current asset inventory and findings

### 2.1 Directory and pipeline overview [Measured]

| Location | Content | Notes |
| --- | --- | --- |
| `assets/img-src/hero/` | 6 hero sources, JPEG, 1080 × 720 (3:2) | Inputs to `npm run optimize:images`; excluded from `dist/` by `vite.config.js`. |
| `assets/img-src/portfolio-img/` | 9 portfolio sources, JPEG, 1200 × 900 (4:3) | `modern-glam.jpg` and `vineyard-glow.jpg` differ in file bytes but have **0 differing pixel bytes**. |
| `assets/img/hero/` | 54 variants (6 × widths 400/800/1080 × AVIF/WebP/JPG) | Version-controlled, generated. |
| `assets/img/portfolio-img/` | 81 variants (9 × widths 400/800/1200 × 3 formats) | All 9 `vineyard-glow-*` variants are byte-identical to `modern-glam-*`. |
| `assets/og-img/og-img.jpg` | 1 Open Graph image, 1200 × 630, 291 KB | Composite with logo, wordmark, and tagline text. No source in `img-src/`. |
| `assets/logo/logo.svg` | Brand logo, 7,823 KB SVG | Branding; out of photographic scope (see 2.6). |
| `assets/favicon/` | Icons, shortcuts, screenshots, manifest | Inventoried separately in 2.6. |

The counts in the brief are confirmed: **6 hero sources, 9 portfolio sources, 1 shared Open Graph image** — 16 photographic files, of which **15 are visually distinct**.

`scripts/optimize-images.mjs`: target widths `[400, 800, 1200]` plus the source width when it is not already a target; `withoutEnlargement: true`; JPEG `quality 82, mozjpeg`, WebP `quality 80`, AVIF `quality 50`; EXIF orientation applied by `.rotate()`; output metadata stripped (no EXIF in any variant); stale variants are reported and never deleted. The production build does not regenerate images.

### 2.2 Per-image inventory [Measured]

Variant set: hero = `{name}-{400,800,1080}.{avif,webp,jpg}`; portfolio = `{name}-{400,800,1200}.{avif,webp,jpg}`. Weights: source JPEG / largest AVIF variant.

| Current source | Dimensions | Weight | Used on | Current `alt` | Rendering | Loading | Observed content and concerns | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hero/hero.jpg` | 1080 × 720 | 836 KB / 28 KB | `index.html` cover; `dziekujemy.html`, `404.html` standard hero | Home: accurate rings description. Thank-you: „Elegancka scena ślubna po wysłaniu zapytania”. 404: „Elegancka scena ślubna z łukiem i światłem” | Cover: `object-fit: cover`, 4:5 / 16:9 / 3:2 frames, `object-position: 54% 60%`. Others: uncropped 3:2 | Eager, no `fetchpriority` | Gold rings on linen with frosted sprigs; no watermark; soft, well-lit, but only 1080 px wide. Thank-you and 404 alt texts describe scenes that are not in the image. | Replace (IMG-HERO-01); give utility pages their own image (IMG-HERO-07). |
| `hero/hero-kontakt.jpg` | 1080 × 720 | 286 KB / 18 KB | `kontakt.html` compact hero | „Konsultantka ślubna rozmawiająca przez telefon przy laptopie” | `object-fit: cover`, 3:2 (≥ 640 px) / 16:9 (< 640 px), `object-position: 50% 30%` | Eager | Generic stock office portrait, very bright (mean luminance 84 %, 13.8 % near-white), laptop-centred; brand mark in top-right corner. | Replace (IMG-HERO-02). |
| `hero/hero-o-nas.jpg` | 1080 × 720 | 349 KB / 15 KB | `o-nas.html` hero | „Konsultantka ślubna omawiająca plan wesela z parą” | Uncropped 3:2 in framed card | Eager | Identifiable person presented as team; legible generated text “wedding plan” on clipboard; brand mark top-right. | Replace (IMG-HERO-03), without identifiable faces. |
| `hero/hero-oferta.jpg` | 1080 × 720 | 549 KB / 39 KB | `oferta.html` hero | „Złote zaproszenia ślubne, obrączka i eleganckie dodatki” | Uncropped 3:2 | Eager | Flat lay with legible “S & J Wedding” text twice; heavy metallic yellow; brand mark top-right. | Replace (IMG-HERO-04), no text. |
| `hero/hero-realizacje.jpg` | 1080 × 720 | 718 KB / 119 KB | `realizacje.html` hero | „Para młoda na wzgórzu wśród drzew o zachodzie słońca” | Uncropped 3:2 | Eager | Couple on a misty pine hill; 20.1 % near-white sky; non-European landscape character; brand mark top-right. | Replace (IMG-HERO-06). |
| `hero/hero-uslugi.jpg` | 1080 × 720 | 621 KB / 55 KB | `uslugi.html` hero | „Elegancko nakryty stół weselny z kwiatową dekoracją” | Uncropped 3:2 | Eager | Generic banquet table; dated chargers and chiavari chairs; brand mark top-right. | Replace (IMG-HERO-05). |
| `portfolio-img/royal-classic.jpg` | 1200 × 900 | 752 KB / 64 KB | `realizacje.html` featured scene and lightbox; `index.html` preview | Both: „Klasyczna aranżacja sali balowej” | Uncropped 4:3 plate with inner frame line; lightbox `contain` | Lazy | Draped white tent hall with visible air-conditioning unit, stage rigging, and lighting truss; brand mark top-right; upscaled on DPR 2 (see 7.1). | Replace (IMG-PORTFOLIO-01). |
| `portfolio-img/garden-elegance.jpg` | 1200 × 900 | 605 KB / 35 KB | `realizacje.html` index and lightbox; `index.html` preview | Portfolio: „Wesele plenerowe w ogrodzie”. Home: „Garden wedding z pastelowymi dekoracjami” | Uncropped 4:3 | Lazy | Shows a seaside sunset terrace aisle, not a garden; visibly AI-generated texture; two different alt texts for one image; brand mark top-right. | Replace (IMG-PORTFOLIO-02). |
| `portfolio-img/urban-minimal.jpg` | 1200 × 900 | 830 KB / 86 KB | `realizacje.html`; `index.html` preview | Portfolio and home: „Nowoczesne wesele w loftowej przestrzeni” | Uncropped 4:3 | Lazy | Shows a chandelier ballroom with gold chairs and coral roses — contradicts “loft”, “minimal”, “stal i pudrowy róż”; visibly AI-generated; brand mark top-right. | Replace (IMG-PORTFOLIO-03). |
| `portfolio-img/vineyard-glow.jpg` | 1200 × 900 | 849 KB / 78 KB | `realizacje.html` | „Długi drewniany stół weselny z białą florystyką i plecionymi krzesłami” | Uncropped 4:3 | Lazy | **Pixel-identical to Modern Glam.** No vineyard and no string lights, contradicting its caption. | Replace with a distinct scene (IMG-PORTFOLIO-04). |
| `portfolio-img/modern-classic.jpg` | 1200 × 900 | 830 KB / 72 KB | `realizacje.html` | „Elegancka sala weselna z kryształowym żyrandolem, kremowymi tkaninami i białymi stołami” | Uncropped 4:3 | Lazy | Hotel hall with visible exit signs, flight cases, speakers, and lighting gear; brand mark bottom-right. | Replace (IMG-PORTFOLIO-05). |
| `portfolio-img/intimate-boutique.jpg` | 1200 × 900 | 627 KB / 36 KB | `realizacje.html` | „Kameralny stół weselny w plenerze z białymi krzesłami i delikatną dekoracją kwiatową” | Uncropped 4:3 | Lazy | Long outdoor table for ~20 guests with a fan and tent pole; does not show “kameralne”, menu, or live music; brand mark bottom-right. | Replace (IMG-PORTFOLIO-06). |
| `portfolio-img/modern-glam.jpg` | 1200 × 900 | 849 KB / 78 KB | `realizacje.html` | „Elegancki stół weselny z białą florystyką, kryształowymi kieliszkami i ciepłym światłem” | Uncropped 4:3 | Lazy | Daytime rattan-chair table; contradicts “kryształowe detale, szampańskie barwy i światło świec”, “wieczór”; brand mark bottom-right. | Replace (IMG-PORTFOLIO-07). |
| `portfolio-img/soft-boho.jpg` | 1200 × 900 | 944 KB / 113 KB | `realizacje.html` | „Plenerowa aleja ślubna z białą florystyką, zielenią i naturalnym światłem” | Uncropped 4:3 | Lazy | Dense white floral tunnel; reads as formal luxury, not boho beige/handmade; 11.9 % near-white; brand mark bottom-right. | Replace (IMG-PORTFOLIO-08). |
| `portfolio-img/art-deco-night.jpg` | 1200 × 900 | 1,157 KB / 189 KB | `realizacje.html` | „Wieczorna scena weselna z geometrycznymi dekoracjami, złotymi detalami i teatralnym światłem” | Uncropped 4:3 | Lazy | Closest to its caption, but includes speaker stands and cables; heaviest variant set; brand mark bottom-right. | Replace (IMG-PORTFOLIO-09). |
| `og-img/og-img.jpg` | 1200 × 630 | 291 KB | `og:image` and `twitter:image` on 10 pages (all except `404.html`) | `og:image:alt`: „EverAfter Ring — butikowa organizacja ślubów i przyjęć” | Social preview, 1.91:1 | — | Silver solitaire rings (a different ring style from the gold cover) on white satin with logo and baked-in text; mean luminance 88 %; alt describes the text, not the image. | Replace (IMG-OG-01 → composite). |

### 2.3 Reuse and duplication analysis [Measured]

| Case | Classification | Evidence | Resolution [Recommended] |
| --- | --- | --- | --- |
| Vineyard Glow = Modern Glam | **Unintended duplication** | Identical pixels; identical variant hashes; the archived design record notes that the production build merges both into `modern-glam-*` files (historical evidence; no build was run in this task). Two different alt texts and captions describe one image. | Two distinct scenes (IMG-PORTFOLIO-04, IMG-PORTFOLIO-07). |
| Home rings on `dziekujemy.html` and `404.html` | **Intentional reuse with a defect** | Same `hero-*` srcset on three pages; utility pages show it uncropped in the standard frame; their alt texts describe other scenes. | One dedicated shared utility image (IMG-HERO-07) for both utility pages, so the cover remains unique to the home page. Fallback: keep the reuse and correct both alt texts (owner decision D3). |
| Portfolio images in the home preview | **Intentional reuse** | Garden Elegance, Royal Classic, and Urban Minimal reuse portfolio variants. Garden Elegance has different alt texts on the two pages. | Keep sharing one canonical source per scene; use identical alt text on both pages. |
| Shared Open Graph image | **Intentional reuse** | One image on all 10 pages with OG metadata. | Keep one shared image; per-page OG images are out of scope. |
| Embedded brand mark | **Unintended visual noise** | The gold heart-and-roses logo mark is composited into **13 of the 14 distinct hero/portfolio photographs** (all except `hero.jpg`): top-right on the five page heroes, Royal Classic, Garden Elegance, and Urban Minimal; bottom-right on the other five portfolio images. At index size it reads as a small artifact, competes with the cover's inner frame line, and cannot be removed by CSS. | No watermark or logo in any new photograph; brand presence stays in the site shell and the OG composite only. |

### 2.4 Cross-cutting findings

1. **Content contradictions [Measured]:** five portfolio images contradict their own titles, captions, or tags (Garden Elegance, Urban Minimal, Vineyard Glow, Intimate Boutique, Modern Glam), and Soft Boho only partially fits. The new collection is art-directed to the **existing Polish copy**, so no copy change is needed.
2. **Generated text and identifiable people [Measured]:** two heroes contain legible text; two heroes show identifiable faces presented as consultants or team members (`hero-kontakt`, `hero-o-nas`).
3. **Event equipment [Measured]:** Royal Classic, Modern Classic, and Art Deco Night show speakers, rigging, exit signs, cases, or cables, which undermines the premium editorial look.
4. **Inconsistent language [Measured]:** stock-photo daylight office scenes, AI-styled ballrooms, warm documentary venue photos, and a non-European landscape are mixed with no shared grade. Mean luminance ranges from 44 % to 88 %.
5. **Brightness against both themes [Measured]:** five sources have 7.7–20.1 % near-white pixels (`hero-kontakt` 13.8 %, `hero-realizacje` 20.1 %, `garden-elegance` 7.7 %, `soft-boho` 11.9 %, OG 9.5 %). In the dark theme (page background `#171311`) these read as glare blocks; in the light theme (`#faf7f2`) their edges dissolve into the ivory page.
6. **Resolution [Measured]:** every hero and portfolio source is upscaled by the browser on DPR 2 at the main tablet and desktop sizes (Section 7.1).
7. **Inaccurate alternative text [Measured]:** thank-you and 404 heroes; Urban Minimal and Garden Elegance (wrong scene); Vineyard Glow and Modern Glam (shared image).
8. **Provenance [Measured / unverified]:** no licence or attribution records for the current photographs exist in the repository; `LICENSE.md` §8 excludes third-party photographs from the project licence. Replacing them with owner-generated images removes this uncertainty for the photographic set.

### 2.5 Responsive markup findings [Measured]

| Role | Pages | Current `sizes` | Measured image box (CSS px) at 1440 / 1024 / 820 / 640 / 390 | Finding |
| --- | --- | --- | --- | --- |
| Home cover | `index.html` | `(min-width: 1132px) 923px, (min-width: 900px) calc((100vw - 6rem) * 0.89), calc(100vw - 2rem)` | 492×615 / 441×551 / 788×443 / 608×342 / 358×239 | Correct: it already declares the full width of the 3:2 source behind the 4:5 crop (492 / 0.533 ≈ 923). |
| Contact compact | `kontakt.html` | `(min-width: 900px) 22rem, (min-width: 640px) 38vw, calc(100vw - 2rem)` | 352×235 / 352×235 / 294×196 / 225×150 / 358×201 | Accurate. |
| Standard hero | `o-nas`, `oferta`, `uslugi`, `realizacje`, `dziekujemy`, `404` | `(min-width: 900px) 45vw, calc(100vw - 2rem)` | 439×293 / 391×261 / 754×502 / 574×382 / 324×216 | Overestimates desktop width by ~48 % (648 declared vs 439 drawn): DPR 1 desktop downloads the 800 variant. |
| Home preview | `index.html` | `(min-width: 900px) 33vw, (min-width: 640px) 50vw, calc(100vw - 2rem)` | 299×224 / 263×197 / 195×146 / 240×180 / 306×230 | `.grid--3` is `auto-fit, minmax(220px, 1fr)`: at 820 px it shows three columns (195 px) while `sizes` declares 410 px; DPR 2 fetches 1200 instead of 400–800. |
| Featured scene | `realizacje.html` | `(min-width: 1132px) 648px, (min-width: 1024px) calc((100vw - 6rem) * 0.625), (min-width: 640px) calc(100vw - 2rem), 100vw` | 646×484 / 578×434 / 786×590 / 606×455 / 390×293 | Accurate. |
| Portfolio index | `realizacje.html` | `(min-width: 1132px) 251px, …` | 249×187 / 222×167 / 376×282 / 286×215 / 356×267 | Accurate. |
| Lightbox | `realizacje.html` (`LIGHTBOX_SIZES` in `js/modules/lightbox.js`) | `(min-width: 1200px) 1100px, 92vw` | 878×659 at 1440×900; 721×541 at 820×1180; 332×250 at 390×844 | Height-limited on laptops; acceptable. |

All 20 `picture` elements declare `width`/`height` matching their sources and `decoding="async"`. Heroes load eagerly; all portfolio images use `loading="lazy"`; no element uses `fetchpriority`. `js/modules/hero.js` applies `scale(1.03)` plus a pointer parallax of up to 3 % of the half-frame to every `[data-hero-image]` image (reduced motion: `scale(1.03)` on hover in standard heroes only), so roughly 1.5–3 % of each hero edge can be hidden. No CSS background images, JSON-LD images, or sitemap image entries exist.

### 2.6 Branding and PWA assets (outside photographic scope) [Measured]

| Asset | Dimensions / weight | Role | Decision |
| --- | --- | --- | --- |
| `assets/logo/logo.svg` | 512×512, 7,823 KB | Header/footer mark | Retain. **Separate finding:** 7.8 MB of traced paths is a performance issue unrelated to photography; propose as a separate task. |
| `assets/favicon/favicon.svg` | 1000×1000, 405 KB, one embedded raster | Favicon | Retain. |
| `favicon.ico`, `favicon-96x96.png`, `apple-touch-icon.png`, `web-app-manifest-192x192.png`, `web-app-manifest-512x512.png` | 15 / 10 / 29 / 32 / 163 KB | Icons | Retain. |
| `shortcut-offer.png`, `shortcut-portfolio.png`, `shortcut-contact.png` | 192×192 each | Manifest shortcut icons (gold heart, camera, phone) | Retain; non-photographic. |
| `screenshot-desktop.png` | 1440×900, 496 KB | Manifest `form_factor: wide` | **Outdated:** shows the pre-redesign rectangular glazed hero and boxed benefit cards. Recapture after integration. **Recaptured 2026-12-05 (Section 8.7).** |
| `screenshot-mobile.png` | 390×844, 229 KB | Manifest mobile screenshot | **Outdated:** pre-redesign hero. Recapture after integration. **Recaptured 2026-12-05 (Section 8.7).** |
| `site.webmanifest` | — | References the icons, shortcuts, and screenshots | Unchanged unless the screenshot dimensions change. |

---

## 3. Approved design foundation and proposed photographic art direction

### 3.1 Design foundation the photographs must serve [Measured]

- **Typography and palette:** Cormorant Garamond display and Inter text; light edition ivory `#faf7f2`, champagne `#f2e7da`, blush `#f5e1e6`, rosewood `#6c4a4a`, gold `#c6a77a`, ink `#2a2422`; dark edition `#171311` page, `#2d2521` surfaces, accent `#d9bd8f`.
- **Frames:** an arched 4:5 home cover (desktop) with a fine gold inner line; a compact 3:2 / 16:9 contact image; a framed 3:2 glazed card on standard pages; 4:3 uncropped portfolio plates (the featured plate carries the gold inner line); a `contain` lightbox.
- **Hierarchy:** ceremony detail → purpose and next action → planning sequence and offer → selected scenes → closing invitation. Photographs open each page quietly and support the headline; they never carry text.

### 3.2 Proposed identity: “Quiet Ceremony Editorial” [Recommended]

A luxury wedding editorial language for a European boutique planner: **calm, tactile, light-filled, and precise**. Images look like they were commissioned from one editorial photographer working with one stylist across a season of fictional celebrations — natural light, real materials, considered negative space, and no spectacle.

Three principles:

1. **Detail before spectacle.** Hero images are tactile still lifes or planning moments; venue grandeur is reserved for the portfolio.
2. **One photographer, nine celebrations.** Shared grade, lens language, and restraint; each portfolio scene differs by setting, time of day, palette accent, and camera position.
3. **Images that sit in both themes.** Mid-key exposures with tonal depth that neither glare on `#171311` nor dissolve on `#faf7f2`.

---

## 4. Shared photography style guide [Recommended]

| Aspect | Rule |
| --- | --- |
| Realism | Photorealistic editorial photography; believable materials, physics, scale, and reflections. No illustration, 3D-render, CGI, or painterly look. |
| Palette | Base: warm ivory, champagne, linen, oat, soft stone. Accents: muted antique gold and brass, rosewood and dusty rose, blush, sage and olive greens. Per-scene accents defined in Section 6. No saturated primaries, neon, purple casts, or teal-orange grading. |
| Grade | Soft contrast with gentle highlight roll-off; no clipped whites in large areas; blacks lifted slightly but never milky; saturation restrained; white balance warm-neutral (daylight ≈ 5,200–5,600 K look; candle scenes warm but with neutral whites); fine, subtle film-like grain. |
| Exposure targets | Mean luminance about 45–75 % for day and interior scenes and 30–50 % for night scenes; less than 3 % of the frame near pure white; no large pure-white or pure-black areas touching the frame edges. |
| Lighting | Natural window light, open shade, golden hour, blue hour, or real candle and practical light. No on-camera flash, ring light, or visible studio equipment. |
| Lens and depth | Full-frame camera look: 28–35 mm for rooms, 50 mm for tables and people, 85–100 mm for details. f/4–f/8 for venues so the space reads; f/2.8–f/4 for details. Natural lens bokeh only — no artificial blur discs or tilt-shift. |
| Perspective | Eye level (≈ 150–165 cm) for rooms; table height for tables; one top-down flat lay in the whole collection (IMG-HERO-04). Vertical lines vertical; no wide-angle distortion. |
| Composition | One clear subject, deliberate negative space, leading lines; asymmetry preferred. Each image keeps critical content inside its safe area (Section 6). |
| People | Only where a page needs a human moment (IMG-HERO-03, IMG-HERO-05, IMG-HERO-06, IMG-PORTFOLIO-06). No identifiable faces; figures are seen from behind, cropped at the shoulders, out of focus, or turned away. Natural posture and anatomy; correct hands and fingers; nobody looks at the camera. |
| Floristry | Seasonal, loose, garden-grown in character (garden roses, sweet peas, ranunculus, astrantia, cosmos, delphinium, orchids where specified, olive, eucalyptus, grasses). No dyed flowers, foam, plastic, or uniform ball arrangements. |
| Architecture | European settings: neoclassical palace, country manor and park, orangery, townhouse, contemporary gallery, industrial loft, vineyard, Art Deco hall. Correct proportions and symmetry, straight edges, realistic joinery. |
| Stationery | Paper, envelopes, menus, and cards are blank or carry only abstract botanical marks. Never letters, monograms, numbers, or pseudo-text. |
| Always excluded | Text, letters, numbers, logos, monograms, signage, watermarks, signatures, brand names; speakers, light stands, trusses, cables, exit signs, extinguishers, air conditioners, cases; plastic chairs; duplicated or merged objects; warped tableware; floating objects; extra fingers; HDR halos; oversaturation; heavy vignettes; lens flare streaks; excessive artificial bokeh; generic stock poses; copies of identifiable existing photographs, venues, designers, or brands. |
| Differentiation | No two images share the same setting type, camera height, and time of day. Each image's differentiation note lists its nearest neighbour. |

---

## 5. Required image collection and exact production counts

### 5.1 Collection [Recommended]

| ID | Title | Replaces | Canonical source (proposed) | Used on |
| --- | --- | --- | --- | --- |
| IMG-HERO-01 | Rings on linen (home cover) | `hero.jpg` (home use) | `assets/img-src/hero/hero.jpg` | `index.html` cover |
| IMG-HERO-02 | Planner's desk (contact) | `hero-kontakt.jpg` | `assets/img-src/hero/hero-kontakt.jpg` | `kontakt.html` compact hero |
| IMG-HERO-03 | Planning session (about) | `hero-o-nas.jpg` | `assets/img-src/hero/hero-o-nas.jpg` | `o-nas.html` hero |
| IMG-HERO-04 | Stationery suite (offer) | `hero-oferta.jpg` | `assets/img-src/hero/hero-oferta.jpg` | `oferta.html` hero |
| IMG-HERO-05 | Florist at work (services) | `hero-uslugi.jpg` | `assets/img-src/hero/hero-uslugi.jpg` | `uslugi.html` hero |
| IMG-HERO-06 | Manor avenue (portfolio hero) | `hero-realizacje.jpg` | `assets/img-src/hero/hero-realizacje.jpg` | `realizacje.html` hero |
| IMG-HERO-07 | Orangery threshold (utility) | `hero.jpg` (utility use) | `assets/img-src/hero/hero-detal.jpg` (new) | `dziekujemy.html`, `404.html` heroes |
| IMG-PORTFOLIO-01 | Royal Classic | `royal-classic.jpg` | `assets/img-src/portfolio-img/royal-classic.jpg` | `realizacje.html` featured + lightbox; `index.html` preview |
| IMG-PORTFOLIO-02 | Garden Elegance | `garden-elegance.jpg` | `…/portfolio-img/garden-elegance.jpg` | `realizacje.html` index + lightbox; `index.html` preview |
| IMG-PORTFOLIO-03 | Urban Minimal | `urban-minimal.jpg` | `…/portfolio-img/urban-minimal.jpg` | `realizacje.html` index + lightbox; `index.html` preview |
| IMG-PORTFOLIO-04 | Vineyard Glow | `vineyard-glow.jpg` | `…/portfolio-img/vineyard-glow.jpg` | `realizacje.html` index + lightbox |
| IMG-PORTFOLIO-05 | Modern Classic | `modern-classic.jpg` | `…/portfolio-img/modern-classic.jpg` | `realizacje.html` index + lightbox |
| IMG-PORTFOLIO-06 | Intimate Boutique | `intimate-boutique.jpg` | `…/portfolio-img/intimate-boutique.jpg` | `realizacje.html` index + lightbox |
| IMG-PORTFOLIO-07 | Modern Glam | `modern-glam.jpg` | `…/portfolio-img/modern-glam.jpg` | `realizacje.html` index + lightbox |
| IMG-PORTFOLIO-08 | Soft Boho | `soft-boho.jpg` | `…/portfolio-img/soft-boho.jpg` | `realizacje.html` index + lightbox |
| IMG-PORTFOLIO-09 | Art Deco Night | `art-deco-night.jpg` | `…/portfolio-img/art-deco-night.jpg` | `realizacje.html` index + lightbox |
| IMG-OG-01 | Rings on silk (social plate) | Photograph inside `og-img.jpg` | Master kept outside `assets/img-src/` (D7) | Basis of DER-OG-01 |

Existing basenames are kept so markup changes are limited to width descriptors, attributes, and text. The only new basename, `hero-detal`, does not collide with any existing file or generated variant pattern (`{name}-{width}`); no new name ends in a hyphenated number.

### 5.2 Exact counts

| Item | Count | Notes |
| --- | --- | --- |
| Independently generated photographs | **17** | 7 hero + 9 portfolio + 1 OG plate. **16** if D3 keeps the utility pages on IMG-HERO-01. |
| Canonical sources added or replaced in `assets/img-src/` | **16** | 15 replaced in place + 1 new (`hero-detal.jpg`). The OG master is not placed there, so the pipeline does not create unused variants. **Supplied 2026-12-04 as PNG:** the 9 portfolio sources keep their basenames; the 6 replaced heroes were renamed (Section 8.2). |
| Designed derivative (composite) | **1** | DER-OG-01: `assets/og-img/og-img.jpg`, 1200 × 630, from IMG-OG-01 plus the existing logo and set typography. **Superseded 2026-12-04:** delivered as one owner-generated complete composition, without manual compositing (Section 8.6). |
| Responsive variants generated by the pipeline | **192** | Approved native-resolution profile (16 sources × 4 widths × 3 formats, 64 per format); the proposed 1600 px step would have produced 240. **Generated 2026-12-04:** 84 hero + 108 portfolio variants, 17.94 MiB (previously 135 files, 7.86 MiB). |
| Stale variants to delete after regeneration | **48** | 45 variants of the five renamed hero basenames (`hero-kontakt`, `hero-o-nas`, `hero-oferta`, `hero-realizacje`, `hero-uslugi`) and 3 `hero-1080.*` files. **Removed 2026-12-04 (PIPE-02)** after confirming no remaining references. |
| PWA screenshots to recapture | **2** | DER-PWA-01 `screenshot-desktop.png` 1440 × 900; DER-PWA-02 `screenshot-mobile.png` 390 × 844. Captured from the finished site, not generated. **Recaptured 2026-12-05 (Section 8.7).** |
| Branding assets changed | **0** | 10 icon/logo files retained. |
| `picture` elements to update | **20** | 8 hero (`index`, `kontakt`, `o-nas`, `oferta`, `uslugi`, `realizacje`, `dziekujemy`, `404`) + 3 home previews + 9 portfolio entries. |
| Pages with OG metadata to update | **10** | `og:image:alt` and `twitter:image:alt` (URLs unchanged unless D7 chooses a new filename). |

### 5.3 Shared versus distinct sources

- **Shared canonical sources (intentional):** each portfolio source serves its gallery entry, its lightbox view, and (for three scenes) the home preview; IMG-HERO-07 serves both utility pages.
- **Distinct scenes required:** all 7 hero roles, all 9 portfolio scenes, and the OG plate. No variant file may be byte-identical to another source's variant.

---

## 6. Individual image specifications and generation prompts

### 6.0 How to use this section

- Generate each image in a new ChatGPT conversation by pasting its prompt unchanged. Every prompt is standalone.
- **[Assumption]** ChatGPT image generation offers fixed square, portrait, and landscape output sizes (at the time of writing, around 1,024–1,536 px on the long edge). It cannot be relied upon for exact pixel dimensions or for 4:3 output. Request the stated orientation, check the downloaded dimensions, and crop and resize in post-production (Section 7.3).
- Generate 2–4 candidates per image; select by composition, realism, and consistency, then request targeted corrections (“remove the text on the card”, “straighten the window frames”) rather than regenerating from scratch.
- Alt texts and captions below are **provisional**: rewrite them to match the approved image. Portfolio titles, descriptions, and tags remain unchanged because each scene is designed to match them.
- **Common content and loading attributes:** every image is informative (non-empty `alt`); `decoding="async"`; heroes stay eager (no `loading`); portfolio images keep `loading="lazy"`. `fetchpriority="high"` is proposed only for IMG-HERO-01 (D11).
- Technical profiles (aspect ratio, target, minimum, variants, budgets) are defined once in Section 7.2 and referenced by code (P-COVER, P-COMPACT, P-HERO, P-PORTFOLIO, P-OG).
- **Superseded technical values:** the `srcset` widths, `width`/`height` values, and provisional alt texts below assume the former 1920/2048 px targets and unapproved scenes; the integrated values are recorded in Section 8.5.

Production status of every image below: **PLANNED — awaiting generation**.

---

### IMG-HERO-01 — Rings on linen (home cover)

- **Replaces:** `assets/img-src/hero/hero.jpg` (home use only). **Destination:** same path. **Used on:** `index.html` → `.hero--cover`.
- **Purpose:** the brand's signature image (approved IMP-DESIGN-01: the rings photograph is the home cover). It must read inside an arch at 4:5, as a 16:9 band, and as a 3:2 mobile frame.
- **Scene:** two plain yellow-gold wedding bands, one slightly wider, the narrower one leaning against it, resting on softly creased ivory linen. Out of focus behind: a loose sprig of white sweet peas and pale eucalyptus (upper left); a fold of champagne silk ribbon entering from the lower right.
- **Light and palette:** soft morning window light from the upper left; ivory, warm grey, champagne, pale sage; controlled gold highlights.
- **Camera:** 100 mm macro look, f/4, ≈ 30° above the table.
- **Focal point and safe area:** rings centred at ≈ 55 % from the left and ≈ 60 % from the top, about a quarter of the frame width. Critical content within **x 32–72 %, y 38–85 %** of the source. Nothing important at x < 25 % or x > 79 % (hidden by the 4:5 crop) or in the top 35 % of the visible crop (arch shoulders).
- **Differentiation:** the only macro still life on linen; IMG-OG-01 uses silk, a rose, and a frontal angle.
- **Must not appear:** engagement solitaires, stones, engraving, hands, text, logos, watermark, frosted or winter elements (avoid repeating the current image), pure-white background.
- **Technical:** P-COVER. Display 492×615 (4:5) at desktop, 788×443 (16:9) at 820, 358×239 (3:2) at 390; 1846 px of source width needed at 1440/DPR 2.
- **`sizes`:** keep `(min-width: 1132px) 923px, (min-width: 900px) calc((100vw - 6rem) * 0.89), calc(100vw - 2rem)`. **`srcset`:** `hero-{400,800,1200,1600,1920}.{avif,webp,jpg}`; `src` `hero-800.jpg`; `width="1920" height="1280"`; `fetchpriority="high"` subject to D11.
- **Alt (provisional):** „Dwie złote obrączki ślubne na kremowym lnie obok gałązki białego groszku pachnącego”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: a close still life of two plain wedding bands in warm yellow gold, one slightly wider and one slimmer, both polished with soft natural reflections. The slimmer ring leans against the wider one. They rest on softly creased, natural ivory linen. Out of focus in the upper left, a loose sprig of white sweet peas with a few pale eucalyptus leaves. A soft fold of champagne-coloured silk ribbon enters from the lower right corner.

Composition: the rings sit slightly right of centre (about 55 percent from the left edge) and in the lower middle (about 60 percent from the top), occupying roughly one quarter of the frame width. The outer left and right quarters of the frame contain only soft linen, ribbon and blurred foliage. The upper third is calm, low-detail space.

Light and style: soft morning window light from the upper left, gentle shadows to the lower right, delicate specular highlights on the gold without blown-out areas. 100 mm macro lens look at f/4, camera about 30 degrees above the table; the rings are fully sharp, the background softly diffused but recognisable. Mid-tone ivory, warm grey, champagne and pale sage palette, soft contrast, restrained saturation, fine subtle film grain, no vignette, no pure white areas.

Do not include: any text, letters, numbers, engraving, monograms, logos, watermarks or signatures; gemstones or engagement rings; hands; frost or winter decoration; artificial bokeh circles; oversaturated gold; extra or deformed rings.
```

---

### IMG-HERO-02 — Planner's desk (contact)

- **Replaces:** `hero-kontakt.jpg`. **Used on:** `kontakt.html` → `.hero--compact`.
- **Purpose:** an inviting, personal note-taking moment beside the heading “Opowiedz nam o swoim ślubie”; supporting, small, quiet.
- **Scene:** a planner's hands (cream knit sleeves, no face) writing with a fountain pen in an open linen-bound notebook with blank pages; beside it blush silk and ivory velvet swatches, blank paper samples, a ceramic cup of tea, and a eucalyptus sprig on a pale oak desk.
- **Light and palette:** soft side daylight from a window on the right; oak, ivory, blush, sage.
- **Camera:** 50 mm look, f/4, ≈ 45° above the desk.
- **Focal point and safe area:** hands and notebook centred at x ≈ 50 %, y ≈ 45 %. Critical content within **x 15–85 %, y 12–80 %** (the 16:9 mobile crop at `object-position 50% 30%` shows y 5–89 %). Bold, simple shapes: it is displayed at only 225–358 CSS px.
- **Differentiation:** the only workspace scene; hands writing, not arranging (IMG-HERO-05) or presenting (IMG-HERO-03).
- **Must not appear:** faces, laptops, phones with screens, readable writing, brand logos, clutter.
- **Technical:** P-COMPACT. **`sizes`:** keep `(min-width: 900px) 22rem, (min-width: 640px) 38vw, calc(100vw - 2rem)`. **`srcset`:** `hero-kontakt-{400,800,1200,1600,1920}`; `width="1920" height="1280"`.
- **Alt (provisional):** „Dłonie planistki notującej w notesie obok próbek tkanin i filiżanki herbaty”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: a wedding planner's consultation desk seen from about 45 degrees above. Only the planner's hands and the cuffs of a cream knit sweater are visible; there is no face. The hands write with a slim fountain pen in an open, linen-bound notebook whose pages show only faint, unreadable pen strokes. Around the notebook on a pale oak desk: a few fabric swatches in blush silk and ivory velvet, a small stack of blank textured paper samples, a handmade ceramic cup of tea on a saucer, and a single sprig of eucalyptus.

Composition: the hands and notebook form one clear central subject at the middle of the frame (centred horizontally, slightly above the vertical centre). Keep the important elements between 15 and 85 percent of the width and between 12 and 80 percent of the height; the edges hold only soft desk surface and a blurred hint of the swatches. Simple, bold shapes that remain readable at small sizes.

Light and style: soft natural daylight from a window on the right, gentle shadows, calm and welcoming. 50 mm lens look at f/4. Warm ivory, pale oak, blush and sage palette, soft contrast, restrained saturation, fine subtle film grain, no large pure-white areas.

Do not include: any readable text, letters, numbers, logos, watermarks or signatures; faces; laptops, tablets or phone screens; clutter; distorted fingers or extra hands; artificial bokeh; oversaturation.
```

---

### IMG-HERO-03 — Planning session (about)

- **Replaces:** `hero-o-nas.jpg`. **Used on:** `o-nas.html` hero (standard frame).
- **Purpose:** illustrates “zespół planistów” and “elegancja, spokój i transparentność” without presenting generated people as real employees.
- **Scene:** a bright studio table; over-the-shoulder view past a softly blurred planner's shoulder (left foreground, no face) towards a couple's hands (seen from the chest down) pointing at a moodboard of fabric swatches, pressed flowers, and blank colour cards; tea cups, a small vase of garden roses.
- **Light and palette:** warm afternoon light from tall windows on the right; oak, ivory, blush, rosewood, olive.
- **Camera:** 50 mm look, f/3.5, seated eye level.
- **Focal point and safe area:** moodboard and pointing hand at x ≈ 58 %, y ≈ 55 %. Critical content within **x 10–90 %, y 10–90 %** (hero frame scale and parallax).
- **Differentiation:** the only image with several people, all anonymous; eye level, not top-down (IMG-HERO-02/04).
- **Must not appear:** faces, eye contact with the camera, readable documents, laptops, logos.
- **Technical:** P-HERO. **`sizes`:** current value or the refined value in 7.4. **`srcset`:** `hero-o-nas-{400,…,1920}`; `width="1920" height="1280"`.
- **Alt (provisional):** „Spotkanie planistyczne nad moodboardem z próbkami tkanin i kwiatów”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: a calm planning session in a bright studio with tall windows. The view looks over the shoulder of a wedding planner whose shoulder and back of the head appear softly out of focus in the left foreground; her face is not visible. Across a wide oak table, a couple is visible only from the chest down: one partner's hand points at a moodboard laid on the table, the other partner's hand rests nearby. The moodboard holds fabric swatches in ivory, blush and rosewood, pressed garden flowers, and blank colour cards. Two ceramic tea cups and a small glass vase of garden roses stand on the table.

Composition: the moodboard and the pointing hand are the sharp focal point, slightly right of centre and slightly below the middle of the frame. Leave calm space above. Keep every important element at least 10 percent away from all edges.

Light and style: warm, soft afternoon daylight from windows on the right, natural shadows, relaxed and trustworthy mood. 50 mm lens look at f/3.5, seated eye-level camera. Ivory, oak, blush, rosewood and olive palette, soft contrast, restrained saturation, fine subtle film grain. Natural hands with correct anatomy.

Do not include: any visible faces or people looking at the camera; readable text, letters, numbers, logos, watermarks or signatures; laptops or screens; stock-photo smiles or posed handshakes; artificial bokeh; oversaturation.
```

---

### IMG-HERO-04 — Stationery suite (offer)

- **Replaces:** `hero-oferta.jpg`. **Used on:** `oferta.html` hero.
- **Purpose:** suggests tailored packages through a refined, assembled “suite”; the only top-down image.
- **Scene:** flat lay on warm ivory handmade paper: blank deckle-edged invitation card, smaller blank RSVP card, blush envelope closed with a champagne-gold wax seal pressed with an abstract leaf motif, dusty-rose silk ribbon, dried olive sprig, small brass dish.
- **Light and palette:** soft diffuse daylight from the top left; ivory, blush, dusty rose, antique gold, olive.
- **Camera:** exact top-down, 50 mm look, f/5.6.
- **Focal point and safe area:** asymmetric grouping centred at x ≈ 52 %, y ≈ 50 %, filling the central 70 %; critical content within **x 12–88 %, y 12–88 %**.
- **Differentiation:** the only flat lay; no rings (reserved for IMG-HERO-01 and IMG-OG-01); muted gold instead of the current metallic yellow.
- **Must not appear:** text, monograms, initials, metallic glare, glitter, pearl strings, rings.
- **Technical:** P-HERO. **`srcset`:** `hero-oferta-{400,…,1920}`; `width="1920" height="1280"`.
- **Alt (provisional):** „Komplet papeterii ślubnej z kopertą zamkniętą złotą pieczęcią lakową i jedwabną wstążką”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: an exact top-down flat lay of a wedding stationery suite on a warm ivory handmade-paper background. The suite contains a blank cream invitation card with soft deckled edges, a smaller blank reply card, and a blush-pink envelope closed with a champagne-gold wax seal pressed with an abstract leaf motif. A length of dusty-rose silk ribbon curves loosely across the arrangement, with a small sprig of dried olive leaves and a little brass dish. All paper surfaces are completely blank.

Composition: an asymmetric, editorial arrangement with generous breathing space, grouped around the centre of the frame and filling roughly the central 70 percent. Keep every important element at least 12 percent away from all edges. Objects are parallel or gently angled, with no overlapping chaos.

Light and style: soft diffuse daylight from the top left with gentle, natural shadows. 50 mm lens look at f/5.6, everything sharp. Ivory, blush, dusty rose, muted antique gold and olive palette, matte textures, soft contrast, restrained saturation, fine subtle film grain.

Do not include: any text, letters, initials, monograms, numbers, calligraphy, logos, watermarks or signatures; rings; glitter, pearl strings or shiny metallic foil; harsh reflections; oversaturated yellow gold; clutter.
```

---

### IMG-HERO-05 — Florist at work (services)

- **Replaces:** `hero-uslugi.jpg`. **Used on:** `uslugi.html` hero.
- **Purpose:** shows coordination and craft behind “wedding planning & coordination”.
- **Scene:** a florist's hands placing a white garden rose into a low centrepiece of ivory roses, astrantia, and sage foliage on a long linen-covered table being prepared; behind, out of focus, a second figure (no face) setting glassware.
- **Light and palette:** soft daylight from large windows; ivory linen, sage, white, warm walnut.
- **Camera:** 50 mm look, f/3.2, table height.
- **Focal point and safe area:** hands and centrepiece at x ≈ 40 %, y ≈ 52 %; critical content within **x 10–80 %, y 15–88 %**.
- **Differentiation:** process and hands at table height; tables in the portfolio are finished and shown as rooms or details.
- **Must not appear:** faces, aprons with logos, tools with brand names, plastic buckets, clutter.
- **Technical:** P-HERO. **`srcset`:** `hero-uslugi-{400,…,1920}`; `width="1920" height="1280"`.
- **Alt (provisional):** „Florystka układa białe róże w kompozycji na nakrywanym stole weselnym”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: behind-the-scenes preparation of a wedding reception. A florist's hands, seen from the forearms down with rolled linen sleeves and no face, place a single white garden rose into a low, loose centrepiece of ivory garden roses, astrantia and soft sage foliage. The centrepiece stands on a long table dressed in natural ivory linen with a few plates and glasses already set. In the soft background, out of focus, a second person is setting wine glasses; their face is not visible.

Composition: the hands and the centrepiece form the sharp focal point, a little left of centre and around the vertical middle of the frame. The table edge creates a gentle diagonal leading into the background. Keep the important elements at least 10 percent away from the left, top and bottom edges and 20 percent from the right edge.

Light and style: soft natural daylight from large windows behind the camera on the left, calm and attentive mood. 50 mm lens look at f/3.2, camera at table height. Ivory, white, sage and warm walnut palette, soft contrast, restrained saturation, fine subtle film grain. Natural hands with correct anatomy.

Do not include: visible faces; any text, letters, logos, watermarks or signatures; branded tools or packaging; plastic buckets or foam; clutter; artificial bokeh; oversaturation.
```

---

### IMG-HERO-06 — Manor avenue (portfolio hero)

- **Replaces:** `hero-realizacje.jpg`. **Used on:** `realizacje.html` hero.
- **Purpose:** opens the portfolio with an emotional, European couple scene before the venue-led gallery.
- **Scene:** a couple seen from behind at mid-distance, walking hand in hand along an avenue of old lime trees in a manor park; simple silk gown and soft veil, charcoal suit; a classical manor facade softly visible at the end of the avenue.
- **Light and palette:** low golden-hour backlight, light haze; olive, warm gold, ivory, charcoal.
- **Camera:** 85 mm look, f/4, standing eye level.
- **Focal point and safe area:** couple at x ≈ 42 %, y ≈ 62 %, about 30 % of frame height; critical content within **x 12–88 %, y 12–90 %**; bright sky below 10 % of the frame.
- **Differentiation:** the only landscape with a couple; distinct from the current pine hill.
- **Must not appear:** faces, wind-blown veil theatrics, drones, people in the background, signage.
- **Technical:** P-HERO. **`srcset`:** `hero-realizacje-{400,…,1920}`; `width="1920" height="1280"`.
- **Alt (provisional):** „Para młoda idzie aleją starego parku dworskiego w świetle zachodzącego słońca”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: a bride and groom seen from behind at mid-distance, walking hand in hand along a long avenue of old lime trees in the park of a European country manor. The bride wears a simple, elegant ivory silk gown and a soft, short veil; the groom wears a charcoal suit. At the far end of the avenue, softly out of focus, stands a classical manor house with a symmetrical pale facade. Their faces are not visible.

Composition: the couple is slightly left of centre in the lower third of the frame and occupies about 30 percent of the frame height. The tree trunks and the gravel path create converging leading lines toward the manor. Only a small amount of bright sky shows between the treetops. Keep the couple and the manor at least 12 percent away from all edges.

Light and style: low golden-hour backlight filtering through the leaves, light natural haze, warm rim light on the couple, calm and romantic mood. 85 mm lens look at f/4, standing eye-level camera, perfectly vertical tree trunks and facade lines. Olive green, warm gold, ivory and charcoal palette, soft contrast, restrained saturation, fine subtle film grain, no blown-out sky.

Do not include: visible faces; other people; text, signage, logos, watermarks or signatures; dramatic flying veils; lens flare streaks; artificial bokeh; oversaturation; distorted architecture.
```

---

### IMG-HERO-07 — Orangery threshold (utility pages)

- **Replaces:** `hero.jpg` use on `dziekujemy.html` and `404.html`. **Destination:** `assets/img-src/hero/hero-detal.jpg` (new). **Used on:** both utility heroes.
- **Purpose:** a calm “threshold” image that suits both “Dziękujemy za kontakt” and “Nie znaleźliśmy tej strony”, keeping the rings cover unique to the home page.
- **Scene:** open, tall glazed double doors of a sunlit orangery; the doorway framed by a loose garland of white roses, jasmine, and greenery; pale stone floor with a few petals; a soft-focus garden in morning haze beyond.
- **Light and palette:** soft morning light from beyond the doors; stone, ivory, green, warm white.
- **Camera:** 35 mm look, f/5.6, eye level, slightly off-axis.
- **Focal point and safe area:** doorway at x ≈ 50 %, y ≈ 50 %; critical content within **x 15–85 %, y 10–90 %**; garden beyond must not clip to white.
- **Differentiation:** architecture without a ceremony set-up; no aisle or chairs (IMG-PORTFOLIO-02).
- **Must not appear:** people, chairs, signs, text, logos.
- **Technical:** P-HERO. **`srcset`:** `hero-detal-{400,…,1920}` on both pages; `width="1920" height="1280"`.
- **Alt (provisional, identical on both pages):** „Otwarte przeszklone drzwi oranżerii obramowane girlandą białych kwiatów”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, for a premium European boutique wedding-planning studio.

Subject: the open, tall glazed double doors of a historic European orangery with slender white-painted wooden frames. A loose, natural garland of white garden roses, jasmine and trailing greenery frames the doorway. The floor is pale limestone with a few scattered white petals. Beyond the doors, a softly out-of-focus formal garden glows in light morning haze. No people.

Composition: the doorway sits in the centre of the frame, seen slightly off-axis from the left so that one door leaf shows its depth. The garland and the door frames create a calm architectural rhythm. Keep the doorway and garland at least 15 percent away from the left and right edges and 10 percent from the top and bottom. The garden beyond remains visible and is not blown out to white.

Light and style: soft morning daylight entering from the garden, gentle reflections on the glass, serene and welcoming mood. 35 mm lens look at f/5.6, eye-level camera, perfectly vertical door frames. Limestone, ivory, warm white and fresh green palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people, chairs or ceremony set-ups; text, signs, logos, watermarks or signatures; distorted or bent frames; lens flare; artificial bokeh; oversaturation.
```

---

### IMG-PORTFOLIO-01 — Royal Classic (featured scene)

- **Replaces:** `royal-classic.jpg`. **Used on:** `realizacje.html` featured scene and lightbox; `index.html` preview.
- **Copy to match:** „Pałacowa elegancja z akcentami złota i ciepłego światła.” — tags `klasyka`, `bal`.
- **Purpose:** the collection's showpiece; viewed at up to 786 CSS px wide and in the lightbox.
- **Scene:** evening reception in the ballroom of a restored neoclassical palace: white wall panelling with restrained gilded mouldings, tall windows with ivory drapes and dusk-blue glass, one large crystal chandelier, oak parquet; round tables in ivory linen with gold-rimmed chargers, crystal, low white and blush garden-rose centrepieces, candles in tall glass hurricanes.
- **Light and palette:** warm candle and chandelier light, blue-hour windows; ivory, antique gold, blush.
- **Camera:** 35 mm look, f/5.6, standing eye level, three-quarter view across the room.
- **Focal point and safe area:** nearest table at lower right (x ≈ 64 %, y ≈ 66 %), chandelier upper left (x ≈ 38 %, y ≈ 18 %) forming a diagonal; critical content ≥ 5 % from every edge of the final 4:3 frame (inner frame line at 0.75 rem).
- **Differentiation:** ornate historic palace at dusk; IMG-PORTFOLIO-05 is contemporary daylight architecture; IMG-PORTFOLIO-07 is a close detail.
- **Must not appear:** people, draped tent ceilings, technical equipment, AC units, exit signs, stage, text.
- **Technical:** P-PORTFOLIO. **`sizes`:** keep both current values. **`srcset`:** `royal-classic-{400,800,1200,1600,2048}`; `width="2048" height="1536"`.
- **Alt (provisional, same on both pages):** „Pałacowa sala balowa z kryształowym żyrandolem, złoconymi sztukateriami i stołami w świetle świec”. Update `tests/portfolio-lightbox.spec.js`, which asserts the current alt text.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: an evening wedding reception in the ballroom of a restored neoclassical European palace, photographed just before guests arrive. White wall panelling with restrained gilded mouldings, tall arched windows with ivory silk drapes showing a dusk-blue sky, one large crystal chandelier, and polished oak parquet. Round tables dressed in floor-length ivory linen with gold-rimmed chargers, fine crystal glassware, ivory napkins, low centrepieces of white and blush garden roses, and candles in tall glass hurricanes. No people.

Composition: a three-quarter view across the room toward the windows. The nearest table sits in the lower right third and is in sharp focus; the chandelier hangs in the upper left, forming a gentle diagonal. Further tables recede into the room. Keep all important elements at least 5 percent away from every edge.

Light and style: warm candlelight and soft chandelier glow mixed with cool blue-hour light from the windows, rich but not dark. 35 mm lens look at f/5.6 so the whole room reads clearly; standing eye-level camera; perfectly vertical walls and window lines. Ivory, antique gold and blush palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; text, signs, logos, watermarks or signatures; fabric-draped tent ceilings; speakers, lighting trusses, stage equipment, cables, air-conditioning units or exit signs; plastic chair covers; duplicated or warped furniture; excessive gold; oversaturation.
```

---

### IMG-PORTFOLIO-02 — Garden Elegance

- **Replaces:** `garden-elegance.jpg`. **Used on:** `realizacje.html` index and lightbox; `index.html` preview.
- **Copy to match:** „Plenerowa ceremonia z pastelową florystyką i naturalnym światłem.” — tags `garden`, `plener` (home: `plener`, `pastel`).
- **Scene:** outdoor ceremony in the formal garden of a country manor: grass aisle between low clipped boxwood hedges, rows of natural-wood cross-back chairs, aisle edged with low pastel meadow-style arrangements (blush roses, lavender sweet peas, peach ranunculus, white cosmos), an asymmetric floral installation on a stone plinth as the ceremony point.
- **Light and palette:** late-afternoon sun from the side, gentle haze; green, blush, lavender, peach, ivory.
- **Camera:** 35 mm look, f/6.3, standing eye level from the start of the aisle, slightly off-centre.
- **Focal point and safe area:** installation at x ≈ 46 %, y ≈ 45 %; aisle converging there; critical content ≥ 5 % from edges.
- **Differentiation:** the only ceremony set-up; IMG-PORTFOLIO-08 is a reception lounge; IMG-HERO-07 is architecture.
- **Must not appear:** sea, beach, sunset sky glare, arches with fabric drapes, candles in daylight, people, text.
- **Technical:** P-PORTFOLIO. **`srcset`:** `garden-elegance-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional, same on both pages):** „Plenerowa ceremonia w ogrodzie dworskim z aleją między bukszpanami i pastelową florystyką”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: an outdoor wedding ceremony set up in the formal garden of a European country manor, shortly before guests arrive. A grass aisle runs between low, neatly clipped boxwood hedges. Rows of natural-wood cross-back chairs face the ceremony point. The aisle is edged with low, loose, meadow-style arrangements of blush garden roses, lavender sweet peas, pale peach ranunculus and white cosmos. At the end of the aisle stands an asymmetric, airy floral installation on a weathered stone plinth, with mature trees behind. No people.

Composition: viewed from the start of the aisle, slightly off-centre, so that the aisle converges toward the floral installation just left of the frame's centre. Keep all important elements at least 5 percent away from every edge.

Light and style: warm late-afternoon sunlight from the side, soft natural haze, long gentle shadows across the grass, fresh and elegant mood. 35 mm lens look at f/6.3, standing eye-level camera. Fresh green, blush, lavender, soft peach and ivory palette, soft contrast, restrained saturation, fine subtle film grain, no blown-out sky.

Do not include: people; sea, beach or sunset glare; fabric-draped arches; text, signs, logos, watermarks or signatures; plastic chairs; dyed or artificial flowers; warped or duplicated chairs; artificial bokeh; oversaturation.
```

---

### IMG-PORTFOLIO-03 — Urban Minimal

- **Replaces:** `urban-minimal.jpg`. **Used on:** `realizacje.html` index and lightbox; `index.html` preview.
- **Copy to match:** „Minimalistyczna scenografia, stal i pudrowy róż.” — tags `loft`, `minimal`.
- **Scene:** industrial loft with polished concrete floor, off-white concrete walls, tall black steel-framed factory windows; one long table in stone-grey linen with matte ceramic tableware and slender steel candleholders; above it, a minimal suspended installation of thin blackened-steel rings with sparse dusty-pink roses and carnations.
- **Light and palette:** soft overcast daylight with warm candle accents; concrete grey, black steel, dusty pink, stone.
- **Camera:** 35 mm look, f/5.6, low standing height at the table end, three-quarter view.
- **Focal point and safe area:** installation and table centre at x ≈ 55 %, y ≈ 45 %; critical content ≥ 5 % from edges.
- **Differentiation:** the coolest, most graphic scene; the only loft.
- **Must not appear:** chandeliers, gold chairs, drapes, abundant florals, exposed red brick clichés, text.
- **Technical:** P-PORTFOLIO. **`srcset`:** `urban-minimal-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional, same on both pages):** „Długi stół weselny w industrialnym lofcie z instalacją ze stali i pudroworóżowymi kwiatami”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a minimalist wedding dinner in a converted industrial loft. Polished concrete floor, smooth off-white concrete walls and tall black steel-framed factory windows. A single long table dressed in stone-grey linen with matte handmade ceramic plates, simple glassware and slender blackened-steel candleholders with ivory taper candles. Suspended above the table hangs a minimal installation of thin blackened-steel rings carrying only a few stems of dusty-pink roses and carnations. No people.

Composition: a three-quarter view from near one end of the table, so the table recedes diagonally from lower left toward the windows. The suspended installation and the middle of the table form the focal point slightly right of centre. Generous empty wall and window space give a calm, graphic feel. Keep all important elements at least 5 percent away from every edge.

Light and style: soft, even overcast daylight from the windows with small warm accents from the candles; quiet, architectural mood. 35 mm lens look at f/5.6, camera slightly below standing eye level, perfectly vertical window frames. Concrete grey, black steel, stone and dusty-pink palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; chandeliers, gold chairs, fabric drapes or abundant floral walls; exposed red brick; text, signs, logos, watermarks or signatures; distorted window grids; artificial bokeh; oversaturation.
```

---

### IMG-PORTFOLIO-04 — Vineyard Glow

- **Replaces:** `vineyard-glow.jpg` (currently identical to Modern Glam). **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Kolacje przy długim stole i miękkie światło girland.” — tags `winnica`, `romantycznie`.
- **Scene:** a long communal dinner table between vine rows on a gentle hillside at blue hour; festoon lights with warm bulbs in soft arcs overhead; natural linen, vintage glassware, terracotta, vine leaves, figs and grapes, taper candles; distant hills with the last warm glow.
- **Light and palette:** blue hour with warm festoon and candle light; dusk blue, warm amber, vine green, terracotta, linen.
- **Camera:** 35 mm look, f/4, standing height at the table end.
- **Focal point and safe area:** table recedes from lower left to centre right; brightest bulbs and nearest candles at x ≈ 35–60 %, y ≈ 30–65 %; critical content ≥ 5 % from edges.
- **Differentiation:** the only blue-hour outdoor table; IMG-PORTFOLIO-03 is an indoor long table in daylight.
- **Must not appear:** rattan chairs, white tablecloth with white floral runner (current image), people, text on bottles or labels.
- **Technical:** P-PORTFOLIO. **`srcset`:** `vineyard-glow-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Długi stół weselny między rzędami winorośli pod girlandami świateł o zmierzchu”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a long communal wedding dinner table set between rows of grapevines on a gentle European hillside vineyard at blue hour. Festoon string lights with warm, softly glowing bulbs hang in gentle arcs above the table. The table is dressed in natural linen with vintage glassware, terracotta plates, scattered vine leaves, fresh figs and small bunches of grapes, and ivory taper candles in brass holders. Wooden folding chairs line both sides. Distant rolling hills hold the last warm glow on the horizon. No people.

Composition: viewed from standing height near one end of the table, the table recedes diagonally from the lower left toward the centre right, with the light arcs leading the eye. Keep all important elements at least 5 percent away from every edge; the sky occupies no more than the upper quarter.

Light and style: deep dusk-blue ambient light balanced with warm amber light from the bulbs and candles, romantic and intimate mood, nothing crushed to black. 35 mm lens look at f/4. Dusk blue, warm amber, vine green, terracotta and natural linen palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; text or labels on bottles; logos, signs, watermarks or signatures; white tablecloths with white floral runners; rattan chairs; artificial bokeh discs; neon colours; oversaturation; distorted or floating bulbs.
```

---

### IMG-PORTFOLIO-05 — Modern Classic

- **Replaces:** `modern-classic.jpg`. **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Czyste linie, kremowe tekstylia i delikatne złote akcenty.” — tags `nowoczesne`, `klasyka`.
- **Scene:** contemporary gallery or hotel hall with clean architecture: tall white walls with subtle vertical panels, floor-to-ceiling windows, pale oak floor; round tables in floor-length cream linen, cream upholstered chairs with slim brass legs, slender brass stands with tall white delphinium and ivory roses, fine gold flatware.
- **Light and palette:** bright, soft, diffused daylight; cream, white, pale oak, brushed brass.
- **Camera:** 28–35 mm look, f/7.1, eye level, near one-point perspective with slight offset.
- **Focal point and safe area:** nearest table at x ≈ 45 %, y ≈ 62 %; critical content ≥ 5 % from edges.
- **Differentiation:** modern architecture in daylight; IMG-PORTFOLIO-01 is a historic palace at dusk.
- **Must not appear:** chandeliers with crystals, drapes, DJ cases, speakers, exit signs, people.
- **Technical:** P-PORTFOLIO. **`srcset`:** `modern-classic-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Jasna, nowoczesna sala weselna z okrągłymi stołami w kremowych obrusach i złotymi detalami”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a wedding reception in a contemporary gallery hall with clean, modern architecture. Tall white walls with subtle vertical panels, floor-to-ceiling windows and a pale oak floor. Round tables dressed in heavy, floor-length cream linen, cream upholstered chairs with slim brushed-brass legs, fine gold flatware, simple crystal glasses, and tall, airy arrangements of white delphinium and ivory roses on slender brass stands. No people.

Composition: an almost one-point perspective with a slight offset, looking across the room toward the windows. The nearest table sits just left of centre in the lower half and is sharp; further tables repeat in a calm rhythm. Keep all important elements at least 5 percent away from every edge.

Light and style: bright, soft, diffused daylight from the windows, airy and serene mood, clean shadows, no blown-out windows. 28 to 35 mm lens look at f/7.1, eye-level camera, perfectly vertical and horizontal architectural lines. Cream, white, pale oak and brushed brass palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; crystal chandeliers or fabric drapes; speakers, flight cases, lighting equipment or exit signs; text, signs, logos, watermarks or signatures; distorted architecture; duplicated or melted chairs; oversaturation.
```

---

### IMG-PORTFOLIO-06 — Intimate Boutique

- **Replaces:** `intimate-boutique.jpg`. **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Kameralne przyjęcie z personalizowanym menu i muzyką na żywo.” — tags `boutique`, `intymnie`.
- **Scene:** private dining room of a boutique townhouse in the evening: one table for about ten guests, warm walnut panelling, a marble fireplace; low loose blush and burgundy garden roses, candlelight; on each plate a blank cream menu card with a pressed leaf; in the soft background a cellist seen from the side, face turned away and out of focus.
- **Light and palette:** warm candle and fireplace light with soft practical lamps; walnut, burgundy, blush, cream, brass.
- **Camera:** 50 mm look, f/2.8, seated eye level from a table corner.
- **Focal point and safe area:** menu card and place setting at x ≈ 38 %, y ≈ 62 %; cellist at x ≈ 75 %, y ≈ 40 %; critical content ≥ 5 % from edges.
- **Differentiation:** the only small indoor room and the only portfolio image with a (non-identifiable) person.
- **Must not appear:** readable menu text, visible face, outdoor setting, long banquet tables.
- **Technical:** P-PORTFOLIO. **`srcset`:** `intimate-boutique-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Kameralny stół z kartami menu przy świecach i wiolonczelistką w tle”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: an intimate wedding dinner in the private dining room of a boutique townhouse hotel in the evening. A single table for about ten guests with warm walnut panelling and a marble fireplace behind. Low, loose arrangements of blush and deep burgundy garden roses, ivory candles, fine china and crystal. On each plate lies a blank cream menu card decorated only with a small pressed leaf. In the soft background, out of focus, a cellist plays, seen from the side with the face turned away. No guests are seated yet.

Composition: seated eye-level view from one corner of the table. A place setting with its menu card is the sharp focal point in the lower left area of the frame; the table leads the eye toward the cellist in the upper right background. Keep all important elements at least 5 percent away from every edge.

Light and style: warm candlelight and firelight with soft practical lamps, cosy and refined mood, rich shadows that still show detail. 50 mm lens look at f/2.8 with natural, gentle background blur. Walnut, burgundy, blush, cream and brass palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: readable text, letters or numbers on the menu cards or anywhere else; a visible face; logos, watermarks or signatures; outdoor scenery; long banquet tables; artificial bokeh discs; oversaturation; deformed instruments or hands.
```

---

### IMG-PORTFOLIO-07 — Modern Glam

- **Replaces:** `modern-glam.jpg`. **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Kryształowe detale, szampańskie barwy i światło świec.” — tags `glam`, `wieczór`.
- **Scene:** close-medium detail of an evening table: champagne satin cloth, a mirrored runner, cut-crystal coupes and goblets, tall ivory tapers in faceted crystal holders, low clusters of champagne roses and white phalaenopsis orchids; background softly dark with warm points of light.
- **Light and palette:** many candles, warm and glowing; champagne, ivory, crystal, soft gold, deep taupe background.
- **Camera:** 85 mm look, f/2.8, table height.
- **Focal point and safe area:** crystal coupes at x ≈ 40 %, y ≈ 58 %; critical content ≥ 5 % from edges.
- **Differentiation:** the only close detail in the portfolio; evening and reflective.
- **Must not appear:** rattan chairs, daylight, people, champagne bottle labels, excessive glitter, artificial bokeh discs.
- **Technical:** P-PORTFOLIO. **`srcset`:** `modern-glam-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Wieczorne nakrycie stołu z kryształowymi kieliszkami, szampańską tkaniną i światłem świec”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a close-to-medium detail of a glamorous evening wedding reception table. A champagne-coloured satin tablecloth with a mirrored table runner, cut-crystal coupes and goblets, tall ivory taper candles in faceted crystal holders, and low, lush clusters of champagne-toned roses and white phalaenopsis orchids. The background falls into a soft, warm, deep taupe darkness with a few natural points of candlelight. No people.

Composition: camera at table height looking along the table. A pair of crystal coupes slightly left of centre and below the middle is the sharp focal point; candles and flowers build layers toward the background. Keep all important elements at least 5 percent away from every edge.

Light and style: warm, glowing light from many candles, delicate sparkle in the crystal and mirror, luxurious but restrained mood, shadows with visible detail. 85 mm lens look at f/2.8 with natural lens blur only. Champagne, ivory, crystal clear, soft gold and deep taupe palette, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; bottles or labels; text, logos, watermarks or signatures; glitter, sequins or confetti; daylight; rattan chairs; artificial bokeh discs; distorted or merged glassware; oversaturation.
```

---

### IMG-PORTFOLIO-08 — Soft Boho

- **Replaces:** `soft-boho.jpg`. **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Naturalne tkaniny, beże i ręcznie robione dekoracje.” — tags `boho`, `naturalnie`.
- **Scene:** relaxed reception lounge on a summer meadow: low wooden table on jute rugs, natural linen floor cushions in oat and sand, handmade ceramic plates, hand-dyed linen napkins, a macramé hanging, dried pampas and bunny-tail grasses with wildflowers in stoneware vases, under a draped natural linen canopy.
- **Light and palette:** warm golden-hour backlight; oat, sand, beige, terracotta, dried-grass gold, meadow green.
- **Camera:** 35 mm look, f/4, crouched at table height.
- **Focal point and safe area:** table centre at x ≈ 50 %, y ≈ 62 %; canopy framing the top; critical content ≥ 5 % from edges.
- **Differentiation:** low lounge seating and handmade textures; no ceremony aisle (IMG-PORTFOLIO-02) and no white floral tunnel (current image).
- **Must not appear:** white floral arches, gold chiavari chairs, people, plastic décor, text on signs.
- **Technical:** P-PORTFOLIO. **`srcset`:** `soft-boho-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Plenerowa strefa przyjęcia z niskim stołem, lnianymi poduszkami i suszonymi trawami”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a relaxed bohemian wedding reception lounge on a summer meadow. A low wooden table stands on layered jute rugs, surrounded by natural linen floor cushions in oat and sand tones. The table holds handmade ceramic plates, hand-dyed linen napkins, simple glasses, and stoneware vases with dried pampas grass, bunny-tail grass and a few wildflowers. A draped natural linen canopy with a delicate macramé hanging frames the scene from above. No people.

Composition: camera crouched at table height, slightly off-centre. The table is the focal point in the centre of the lower half; the canopy frames the upper part; the meadow and a soft tree line continue into the background. Keep all important elements at least 5 percent away from every edge.

Light and style: warm golden-hour backlight through the linen, soft glow on the grasses, gentle and natural mood, no blown-out highlights. 35 mm lens look at f/4. Oat, sand, beige, terracotta, dried-grass gold and soft meadow green palette, matte textures, soft contrast, restrained saturation, fine subtle film grain.

Do not include: people; white floral arches or tunnels; gold chiavari chairs; plastic decorations; signs, text, logos, watermarks or signatures; artificial bokeh; oversaturation; distorted fabric or furniture.
```

---

### IMG-PORTFOLIO-09 — Art Deco Night

- **Replaces:** `art-deco-night.jpg`. **Used on:** `realizacje.html` index and lightbox.
- **Copy to match:** „Geometria, ciemne tony i teatralne oświetlenie.” — tags `art deco`, `noc`.
- **Scene:** night reception in an Art Deco hall: deep emerald and black lacquered walls, polished brass fan and sunburst motifs, black-and-white marble dance floor, a curved brass-trimmed bar, round tables in black linen with gold chargers and white calla lilies in tall brass vases.
- **Light and palette:** theatrical warm spotlights pooling on tables and the floor, surroundings in rich shadow; emerald, black, brass, ivory.
- **Camera:** 28 mm look, f/5.6, eye level, near-symmetrical.
- **Focal point and safe area:** dance floor and central sunburst at x ≈ 50 %, y ≈ 50 %; nearest table lower left; critical content ≥ 5 % from edges.
- **Differentiation:** the only night interior and the darkest image (target mean luminance 30–45 %).
- **Must not appear:** speakers, light stands, cables, stage risers, carpets, feathers, people, text.
- **Technical:** P-PORTFOLIO; may exceed the weight guideline because of fine detail. **`srcset`:** `art-deco-night-{400,…,2048}`; `width="2048" height="1536"`.
- **Alt (provisional):** „Wieczorna sala w stylu art déco z mosiężnymi geometrycznymi detalami i teatralnym oświetleniem”.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 4:3 aspect ratio (if 4:3 is unavailable, use 3:2 and keep all important content inside the central 4:3 area), for a premium European boutique wedding-planning studio.

Subject: a night wedding reception in an Art Deco hall. Deep emerald and black lacquered walls with polished brass fan and sunburst motifs, a black-and-white geometric marble dance floor, and a curved bar trimmed in brass. Round tables dressed in black linen with gold chargers, crystal glasses and white calla lilies in tall slender brass vases. No people.

Composition: a near-symmetrical eye-level view across the dance floor toward a large brass sunburst motif on the far wall. The dance floor and sunburst form the centre; the nearest table sits in the lower left foreground. Keep all important elements at least 5 percent away from every edge.

Light and style: theatrical, warm spotlights pool on the tables and the marble floor while the surroundings fall into rich, detailed shadow; glamorous, cinematic, but never crushed to pure black. 28 mm lens look at f/5.6, perfectly vertical lines and accurate geometric patterns. Emerald, black, polished brass and ivory palette, soft-to-medium contrast, restrained saturation, fine subtle film grain.

Do not include: people; speakers, light stands, lighting trusses, cables or stage risers; carpets; feathers; text, signs, logos, watermarks or signatures; warped or inconsistent geometric patterns; neon colours; artificial bokeh; oversaturation.
```

---

### IMG-OG-01 — Rings on silk (social plate) → DER-OG-01

- **Superseded (owner decision, 2026-12-04):** the owner generated the complete composition — photograph, logo, wordmark, Polish tagline, demonstrational badge, and KP_Code Digital Studio signature — as one image. It replaces the separate plate and manual typesetting described below; the integrated result is recorded in Section 8.6.
- **Replaces:** the photograph inside `assets/og-img/og-img.jpg`. **Final derivative:** `assets/og-img/og-img.jpg`, 1200 × 630 (path unchanged unless D7).
- **Used on:** `og:image` / `twitter:image` on 10 pages (`index`, `oferta`, `uslugi`, `realizacje`, `o-nas`, `kontakt`, `dziekujemy`, `regulamin`, `polityka-prywatnosci`, `cookies`).
- **Purpose:** a social preview that pairs the brand typography with the gold-ring identity, consistent with the new cover (the current OG shows silver solitaires).
- **Scene:** soft folds of ivory silk satin filling the frame; two gold bands on a loop of champagne silk ribbon beside one small white garden rose in the lower right.
- **Composition for typography:** subject centred at ≈ 70 % from the left, ≈ 68 % from the top; left 55 % and upper half are calm fabric for the logo, the “EverAfter Ring” wordmark (Cormorant Garamond), and the tagline (Inter), set by the owner in a design tool — never generated.
- **Technical:** P-OG. Final JPEG 1200 × 630, sRGB, ≤ 200 KB; `og:image:width/height` unchanged.
- **`og:image:alt` / `twitter:image:alt` (provisional):** „Złote obrączki na jedwabiu obok białej róży i logotypu EverAfter Ring”.
- **Differentiation:** silk, rose, and a frontal angle versus linen and sweet peas at 30° in IMG-HERO-01.

**Prompt**

```text
Create a photorealistic luxury wedding editorial photograph, landscape orientation, 3:2 aspect ratio, to be used as a background plate for a social media preview of a premium European boutique wedding-planning studio.

Subject: soft, flowing folds of ivory silk satin fill the entire frame. In the lower right area, two plain yellow-gold wedding bands rest on a loose loop of champagne-coloured silk ribbon beside a single small white garden rose with a few green leaves.

Composition: the rings, ribbon and rose sit about 70 percent from the left edge and about 68 percent from the top, occupying roughly one fifth of the frame width. The entire left 55 percent of the frame and the upper half contain only smooth, gently lit, low-contrast silk with no objects, reserved for typography that will be added later. Keep the subject at least 8 percent away from the right and bottom edges.

Light and style: soft, diffused light from the upper left, gentle sheen on the silk, delicate warm highlights on the gold without blown-out areas, calm and luxurious mood. 85 mm lens look at f/5.6, camera slightly above the subject, almost frontal. Ivory, champagne and warm gold palette with mid-tone depth in the folds, soft contrast, restrained saturation, fine subtle film grain, no pure-white areas.

Do not include: any text, letters, numbers, logos, monograms, watermarks or signatures; gemstones or engagement rings; hands; doves or ornaments; glitter; artificial bokeh; oversaturation.
```

---

## 7. Responsive image and optimization strategy

### 7.1 Measured demand versus current supply [Measured]

Required source width = largest displayed width × DPR ÷ visible fraction of the source width.

| Role | Worst common case | Required source width | Current largest variant | Result |
| --- | --- | --- | --- | --- |
| Home cover | 492 px frame at 1440, DPR 2, 4:5 crop shows 53.3 % of the width | ≈ 1,846 px | 1,080 | Upscaled ≈ 1.7× |
| Standard hero | ≈ 833 px at an 899 px viewport (derived from the grid), DPR 2; 754 px measured at 820 | ≈ 1,666 px | 1,080 | Upscaled ≈ 1.4–1.5× |
| Contact compact | 358 px at 390, DPR 3 | ≈ 1,074 px | 1,080 | Adequate |
| Featured scene | ≈ 989 px at a 1023 px viewport (derived), DPR 2; 786 px measured at 820 | ≈ 1,978 px | 1,200 | Upscaled ≈ 1.3–1.6× |
| Portfolio index | 376 px at 820, DPR 2; 356 px at 390, DPR 3 | ≈ 1,068 px | 1,200 | Adequate |
| Lightbox | 878 px at 1440 × 900, DPR 2 | ≈ 1,756 px | 1,200 | Upscaled ≈ 1.5× |

Browser selection confirmed this: at 1440/DPR 2 the cover, featured scene, and lightbox all selected their largest available candidate. DPR 3 rows were collected but not reviewed (output truncated).

### 7.2 Technical profiles [Recommended]

| Profile | Images | Generation request | Canonical source | Target | Minimum acceptable | Pipeline widths (proposed) | Weight guideline (AVIF, after `optimize:images`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P-COVER | IMG-HERO-01 | Landscape 3:2 at the tool's largest size | JPEG, 3:2 | 1920 × 1280 | 1536 × 1024 | 400, 800, 1200, 1600, 1920 | ≤ 60 KB at 800; ≤ 200 KB at 1920 |
| P-COMPACT | IMG-HERO-02 | Landscape 3:2 | JPEG, 3:2 | 1920 × 1280 (uniform hero profile) | 1200 × 800 | 400, 800, 1200, 1600, 1920 | ≤ 40 KB at 800 |
| P-HERO | IMG-HERO-03 … 07 | Landscape 3:2 | JPEG, 3:2 | 1920 × 1280 | 1536 × 1024 | 400, 800, 1200, 1600, 1920 | ≤ 70 KB at 800; ≤ 220 KB at 1920 |
| P-PORTFOLIO | IMG-PORTFOLIO-01 … 09 | Landscape 4:3, or 3:2 cropped centrally to 4:3 | JPEG, 4:3 | 2048 × 1536 | 1600 × 1200 | 400, 800, 1200, 1600, 2048 | ≤ 35 KB at 400; ≤ 90 KB at 800; ≤ 320 KB at 2048 |
| P-OG | IMG-OG-01 | Landscape 3:2 | Layered master outside `assets/img-src/` | 1200 × 630 final JPEG | 1200 × 630 | None (single file) | JPEG ≤ 200 KB |

Notes:

- Weight guidelines are planning targets derived from current variants (for example, `royal-classic-1200.avif` 64 KB; `art-deco-night-1200.avif` 189 KB), not hard limits. Busy night and floral scenes may exceed them; quality must not be reduced below the existing pipeline settings to meet them.
- **Uniform hero profile:** IMG-HERO-02 is displayed at ≤ 358 CSS px, but using the shared 1920 px source keeps the pipeline and markup uniform; browsers select small candidates through `sizes`.
- **`width`/`height` attributes** must equal the final source dimensions; the aspect ratios (3:2, 4:3) are unchanged, so layout stability is unaffected.
- **Source format:** baseline JPEG, sRGB, quality 92–95, 4:4:4 chroma where the editor allows; no embedded watermark; EXIF orientation normalised. PNG is acceptable but adds repository weight without visible benefit after the pipeline.
- **Approved production profile (owner decision, 2026-12-04) [Measured]:** sources stay at their native generation size as 8-bit sRGB PNG without alpha or EXIF orientation — 7 heroes at 1536 × 1024 (3:2) and 9 portfolio images at 1448 × 1086 (4:3), 41.1 MB in total — with no upscaling (D2). Pipeline widths are 400, 800, 1200, and the native width; the 1600 px step is not adopted (D6). This supersedes the targets, minimums, source format, and pipeline widths above; the portfolio sources are accepted below the former 1600 × 1200 minimum.

### 7.3 Generation versus post-production [Recommended]

1. **Generate** at the tool's native landscape size. [Assumption] This is expected to be about 1536 × 1024, below the 1920 and 2048 targets.
2. **Review** at 100 % zoom (Section 8.3) before any processing.
3. **Crop** portfolio images to exactly 4:3 (from 1536 × 1024 this yields 1365 × 1024 by removing ≈ 5.6 % per side); keep heroes at 3:2.
4. **Upscale** to the target with an owner-approved upscaler (D2), only if the result shows no invented texture, ringing, or smeared text-like patterns. Without approved upscaling, the native size is acceptable for heroes (≥ 1536 × 1024) but **not** for portfolio images (1365 × 1024 is below the 1600 × 1200 minimum): either accept it explicitly (it still exceeds the current 1200 × 900) or use a tool with larger native output.
5. **Colour-check** in sRGB on a calibrated or at least neutral display; match grade across the collection (white balance, contrast, saturation) before export.
6. **Export** the canonical JPEG to `assets/img-src/…` under the planned basename.

### 7.4 Pipeline and markup assessment

**Sufficient as is [Measured]:** recursive source discovery, three formats in `picture` order AVIF → WebP → JPG, no upscaling, source-width inclusion, stale-variant reporting, metadata stripping, and the lightbox contract (the lightbox clones the card's own `picture` and only replaces `sizes` and `loading`) all work for the new collection without change.

**Proposed refinements (implementation phase, each requires approval):**

| ID | Change | Justification |
| --- | --- | --- |
| PIPE-01 | Add `1600` to `targetWidths` in `scripts/optimize-images.mjs` → `[400, 800, 1200, 1600]` (+ source width) | Between 1200 and 1920/2048 the pixel count rises 2.6–2.9×. Tablet DPR 2 (featured ≈ 1,576 px; standard hero ≈ 1,508 px) and laptop lightboxes would otherwise download the full source. Cost: +48 variants. **Not adopted (D6, 2026-12-04):** native sources are at most 1536 px wide. |
| PIPE-02 | Delete the 48 stale variants reported after regeneration (Section 5.2) | Reported but intentionally not deleted by the script; keeps the repository free of unused files. **COMPLETED — verified 2026-12-04:** the 48 reported files were removed after a repository search found no references; 192 variants remain. |
| PIPE-03 | Harden `scripts/optimize-images.mjs`: reject source basename collisions and unreadable sources before writing, use EXIF-oriented dimensions, verify each variant's dimensions, run at most 2 Sharp operations at a time, and report counts and sizes per format | **COMPLETED — verified 2026-12-04** with isolated fixtures and a production-equivalent run on copies of the 16 sources and 135 tracked variants (192 variants, 17.94 MiB, 48 stale reported). Tracked variants were not regenerated. |
| MARK-01 | Update the 20 `srcset` lists and `width`/`height` attributes, including the renamed hero basenames; point `dziekujemy.html` and `404.html` at `hero-detal-*` | Required by the new widths, the hero renames, and IMG-HERO-07. **COMPLETED — verified 2026-12-04:** all 20 `picture` elements list 400/800/1200 plus the native width with native `width`/`height`; every referenced file exists in `assets/img/` and `dist/`. |
| MARK-02 | Standard hero `sizes`: `(min-width: 1132px) 440px, (min-width: 900px) calc(45vw - 70px), calc(100vw - 66px)` | Derived from the grid (`1.1fr 0.9fr`, 3 rem gap, 1 rem frame padding) and matches the measured 439 / 391 / 754 / 324 px; avoids a 48 % overestimate on desktop. Optional. **COMPLETED — verified 2026-12-04** on the 6 standard heroes: drawn widths match within 0.6 px at 360–1440 px viewports. |
| MARK-03 | Home preview `sizes`: replace `33vw / 50vw` with values matching the `.grid--3` auto-fit breakpoints, determined by measurement | The current value over-requests by up to 2× at 820 px; the exact column breakpoint was not derived in this analysis. Optional. **COMPLETED — verified 2026-12-04:** `(min-width: 1132px) 299px, (min-width: 740px) calc((100vw - 236px) / 3), (min-width: 496px) calc((100vw - 160px) / 2), calc(100vw - 84px)`; the auto-fit grid shows 3 columns from 740 px and 2 from 496 px, and drawn widths match within 0.4 px. |
| MARK-04 | `fetchpriority="high"` on the home cover `img` only | Likely LCP element on desktop; adopt only if a render confirms the cover is the LCP candidate (D11). **Deferred** to a separately justified decision. |
| MARK-05 | Unify alt text across pages that share a source; update `og:image:alt` and `twitter:image:alt` on 10 pages | Accuracy and consistency. **COMPLETED 2026-12-04:** every photograph has alt text written from the integrated image, identical wherever it is reused (Section 8.5). `og:image:alt` and `twitter:image:alt` describe the new Open Graph image identically on all 10 pages (Section 8.6). |
| DOC-01 | Update the “1200 px variant” wording in `README.md` (PL and EN key features) and the matching comment in `js/modules/lightbox.js` to the native 1448 px portfolio variant at integration | Keeps documentation accurate. **COMPLETED 2026-12-04.** |
| TEST-01 | Update the Royal Classic alt assertion in `tests/portfolio-lightbox.spec.js` | The spec asserts the current alt text. **COMPLETED — verified 2026-12-04:** the spec passes against the integrated image. |

`LIGHTBOX_SIZES`, the featured and index `sizes`, the cover `sizes`, the contact `sizes`, and all CSS frames stay unchanged; the new images are designed for the existing geometry.

**Repository growth estimate [Recommended, approximate]:** canonical sources ≈ 16 × 0.8–1.5 MB; variants ≈ 240 files. This is larger than today but bounded by the 1920/2048 caps; no width above the source is ever produced. **Measured for the approved profile (2026-12-04):** sources 41.1 MB (PNG); 192 variants totalling 17.94 MiB in the production-equivalent run.

---

## 8. Production sequence and tracking checklist

### 8.1 Ordered workflow

1. **Approve** this art direction and the owner decisions D1–D4 (Section 10).
2. **Pilot set** — generate and review four representative images that define the visual language: IMG-HERO-01 (detail), IMG-PORTFOLIO-01 (palace interior, featured), IMG-PORTFOLIO-09 (night), IMG-HERO-03 (anonymous people). Adjust the style guide if needed before continuing.
3. **Generate** the remaining 13 images individually with their prompts.
4. **Review** each image against Section 8.3 and the collection side by side (contact sheet in both themes).
5. **Prepare** canonical sources (crop, optional approved upscaling, grade matching, export) under the planned basenames.
6. **Generate variants** with `npm run optimize:images` (PIPE-03 completed; PIPE-01 not adopted); review the stale-variant report.
7. **Update markup** (MARK-01, MARK-05, optional MARK-02/03/04), the lightbox spec (TEST-01), and documentation (DOC-01).
8. **Resolve duplicates and stale files** (PIPE-02, with approval); confirm no byte-identical variants remain.
9. **Compose DER-OG-01** from IMG-OG-01 with the existing logo and set typography; update OG alt text; recapture DER-PWA-01/02 from the finished site. (OG part superseded and completed with an owner-generated complete composition, Section 8.6; PWA screenshots recaptured, Section 8.7.)
10. **Verify** with Section 9; decide `Changelog: yes` for the integration (user-visible content change).

### 8.2 Tracking checklist

Status values: `PLANNED — awaiting generation` → `GENERATED — under review` → `APPROVED` → `SOURCE PREPARED` → `VARIANTS GENERATED` → `INTEGRATED` → `VERIFIED`.

| ID | Status | Prompt used | Approved | Source prepared | Variants | Markup / alt | Verified |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMG-HERO-01 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-02 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-03 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-04 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-05 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-06 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-HERO-07 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-01 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-02 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-03 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-04 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-05 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-06 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-07 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-08 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-PORTFOLIO-09 | INTEGRATED | [ ] | [ ] | [x] | [x] | [x] | [ ] |
| IMG-OG-01 | INTEGRATED — within the complete composition (DER-OG-01) | n/a | [x] | [x] | n/a | n/a | [ ] |
| DER-OG-01 | INTEGRATED — owner-generated complete composition | n/a | [x] | [x] | n/a | [x] | [ ] |
| DER-PWA-01 | INTEGRATED — recaptured 2026-12-05 | n/a | [ ] | n/a | n/a | n/a | [x] |
| DER-PWA-02 | INTEGRATED — recaptured 2026-12-05 | n/a | [ ] | n/a | n/a | n/a | [x] |

`INTEGRATED` records the 16 owner-supplied PNG sources (commit `f994678`, approved native-resolution profile in Section 7.2) after variant generation and markup integration on 2026-12-04; the source-to-output mapping is in Section 8.5. Prompt use and the Section 8.3 review are not recorded in the repository and remain owner confirmations. Final verification (Section 9.2) remains open.

### 8.3 Image review criteria

- [ ] Matches its scene, copy, palette, and differentiation note; no near-duplicate of another image.
- [ ] Photorealistic at 100 %: hands and fingers, faces absent where required, tableware, chairs, flowers, glass reflections, and architecture are coherent and undistorted.
- [ ] No text, pseudo-text, logos, watermarks, signage, or technical equipment.
- [ ] Focal subject inside the stated safe area; verified on the final crop (4:5, 16:9, and 3:2 for IMG-HERO-01).
- [ ] Exposure within the style-guide targets; no large clipped highlights; acceptable on `#faf7f2` and `#171311`.
- [x] Final source dimensions meet the profile minimum; aspect ratio exact (3:2 or 4:3). Aspect ratios verified exact; the portfolio minimum is superseded by D2 (Section 7.2).
- [x] Alt text rewritten to describe what is actually visible (Section 8.5).

The remaining criteria are the owner's visual review of the supplied photographs and stay open (Section 8.8).

### 8.4 Content and provenance decisions requiring separate approval

- Generated people are anonymous models, not EverAfterRing staff or clients; `o-nas.html` copy and alt text must not imply otherwise.
- Portfolio scenes are concepts; the section intro „style, które zrealizowaliśmy” describes them as completed work. Whether to adjust wording or rely on the existing project notice is an owner decision (copy changes are outside this plan).
- Whether and where to disclose that photographs are AI-generated (for example in the project notice or legal pages) is an owner decision; applicable transparency obligations and the image tool's terms should be checked by the owner.
- Retention of the original generator downloads (and any embedded content credentials) outside the repository is recommended for provenance.

### 8.5 Integration record (2026-12-04) [Measured]

| ID | Source → variants | Used on | Alt text |
| --- | --- | --- | --- |
| IMG-HERO-01 | `hero.png` → `hero-{400,800,1200,1536}` | `index.html` cover | „Dwie złote obrączki ślubne na kremowym lnie obok białego groszku i satynowej wstążki” |
| IMG-HERO-02 | `hero-contact.png` → `hero-contact-{…}` | `kontakt.html` compact hero | „Dłonie planistki notującej piórem w notesie obok próbek tkanin, papieru i filiżanki herbaty” |
| IMG-HERO-03 | `hero-about.png` → `hero-about-{…}` | `o-nas.html` | „Para i planistka omawiają moodboard z próbkami tkanin i kwiatów” |
| IMG-HERO-04 | `hero-offer.png` → `hero-offer-{…}` | `oferta.html` | „Papeteria ślubna z kopertą zamkniętą złotą pieczęcią lakową, jedwabną wstążką i gałązką oliwną” |
| IMG-HERO-05 | `hero-services.png` → `hero-services-{…}` | `uslugi.html` | „Florystka układa białe róże w kompozycji na nakrywanym stole weselnym” |
| IMG-HERO-06 | `portfolio-hero.png` → `portfolio-hero-{…}` | `realizacje.html` | „Para młoda idzie aleją starych drzew w stronę dworu w świetle zachodzącego słońca” |
| IMG-HERO-07 | `hero-detal.png` → `hero-detal-{…}` | `dziekujemy.html`, `404.html` | „Otwarte przeszklone drzwi oranżerii obramowane girlandą białych kwiatów, z widokiem na ogród” |
| IMG-PORTFOLIO-01 | `royal-classic.png` → `royal-classic-{400,800,1200,1448}` | `realizacje.html` featured + lightbox; `index.html` | „Pałacowa sala balowa z kryształowym żyrandolem, złoconymi sztukateriami i stołami w świetle świec” |
| IMG-PORTFOLIO-02 | `garden-elegance.png` → `garden-elegance-{…}` | `realizacje.html`; `index.html` | „Plenerowa ceremonia w ogrodzie dworskim z trawiastą aleją, drewnianymi krzesłami i pastelową florystyką” |
| IMG-PORTFOLIO-03 | `urban-minimal.png` → `urban-minimal-{…}` | `realizacje.html`; `index.html` | „Długi stół w betonowym lofcie z czarnymi krzesłami, pudrowymi różami i podwieszonymi metalowymi obręczami” |
| IMG-PORTFOLIO-04 | `vineyard-glow.png` → `vineyard-glow-{…}` | `realizacje.html` | „Długi stół weselny w winnicy o zmierzchu, pod girlandami żarówek, ze świecami i owocami” |
| IMG-PORTFOLIO-05 | `modern-classic.png` → `modern-classic-{…}` | `realizacje.html` | „Jasna sala z okrągłymi stołami w kremowych obrusach i białymi kwiatami na złotych stojakach” |
| IMG-PORTFOLIO-06 | `intimate-boutique.png` → `intimate-boutique-{…}` | `realizacje.html` | „Kameralny stół przy kominku w sali z boazerią, ze świecami i bordowymi różami; w tle wiolonczelistka” |
| IMG-PORTFOLIO-07 | `modern-glam.png` → `modern-glam-{…}` | `realizacje.html` | „Stół przy świecach z kryształowymi kieliszkami, białymi storczykami i kremowymi różami na lustrzanym bieżniku” |
| IMG-PORTFOLIO-08 | `soft-boho.png` → `soft-boho-{…}` | `realizacje.html` | „Niski drewniany stół z poduszkami na jutowym dywanie, pod lnianymi zasłonami i makramą, na łące o zachodzie słońca” |
| IMG-PORTFOLIO-09 | `art-deco-night.png` → `art-deco-night-{…}` | `realizacje.html` | „Sala w stylu art déco ze złotym motywem słońca, marmurową posadzką, zielonymi krzesłami i białymi kaliami” |

Hero variants use widths 400/800/1200/1536 and portfolio variants 400/800/1200/1448, in AVIF, WebP, and JPG.

- **Variants:** one `npm run optimize:images` run generated 192 variants (84 hero, 108 portfolio; 64 per format: JPG 7.66 MiB, WebP 6.51 MiB, AVIF 3.78 MiB; 17.94 MiB in total) and reported 48 stale variants, which were removed (PIPE-02).
- **Markup:** 20 `picture` elements on 8 pages declare native `width`/`height` (1536 × 1024 hero, 1448 × 1086 portfolio). The AVIF → WebP → JPG order, the `-800.jpg` fallback, eager heroes, lazy portfolio images, and `decoding="async"` are unchanged. Standard hero and home preview `sizes` follow MARK-02/03; the cover, compact contact, featured, index, and `LIGHTBOX_SIZES` values are unchanged.
- **Verification:** `npm run check` passed; `git diff --check` clean; `npm run build` passed with `assets/img-src/` excluded and all 192 `dist/` image references resolved. `tests/portfolio-lightbox.spec.js` and `tests/page-load.spec.js` passed (4/4) on that build through a port-8192 copy of the Playwright configuration, because another checkout held port 8182. On the production preview, 8 pages at 1440 px (DPR 1 and 2), 820 px (DPR 2), and 390 px (DPR 3) had 0 failed or unloaded image requests. Screenshots of the cover, standard and compact heroes, home previews, gallery, and lightbox were reviewed in both themes at 1440 and 390 px. No two variants are byte-identical; Vineyard Glow and Modern Glam differ in 99.5 % of pixel bytes and resolve to their own `dist/` files.
- **Accepted and observed limits:** native sources remain below the DPR 2 demand in Section 7.1 (cover 1,536 vs ≈ 1,846 px; featured scene and lightbox 1,448 vs ≈ 1,756–1,978 px), accepted under D2. AVIF weights above the Section 7.2 guidelines: `hero-detal-800` 79.5 KiB (≤ 70 KB) and `garden-elegance-800` 117.4 KiB (≤ 90 KB), with `garden-elegance-400` at 36.6 KiB (≤ 35 KB); not re-encoded. At 1440 px the narrower cover ring sits close to the right inner frame line of the 4:5 arch, without clipping.

### 8.6 Open Graph integration record (2026-12-04) [Measured]

- **Approach:** the owner generated, selected, and supplied one complete composition, which supersedes the separate IMG-OG-01 plate and the manually composed DER-OG-01. The file is outside `assets/img-src/` and the optimization pipeline, and was neither cropped nor recompressed.
- **File:** `assets/og-img/og-img.jpg`; progressive JPEG, 1200 × 630 px, 8-bit sRGB (no embedded ICC profile), 4:4:4 chroma, 336,678 B (336.7 kB / 328.8 KiB). It exceeds the ≤ 200 KB P-OG guideline by about 68 %; the deviation is reported, not corrected.
- **Content:** two gold wedding bands on champagne satin with a satin ribbon and a white garden rose; the heart-and-roses mark, the „EverAfter Ring” wordmark, the tagline „PLANOWANIE ŚLUBÓW Z KLASĄ”, a „PROJEKT DEMONSTRACYJNY” badge, and the signature „KP_Code Digital Studio”. Text is sharp, correctly spelled with Polish diacritics, and at least ≈ 45 px from every edge.
- **Metadata:** the absolute URL `https://ds-ceremonial-pr02-everafterring.netlify.app/assets/og-img/og-img.jpg`, `og:image:type` `image/jpeg`, 1200 × 630, and `twitter:card` `summary_large_image` are unchanged. `og:image:alt` and `twitter:image:alt` on all 10 pages read: „EverAfter Ring — planowanie ślubów z klasą. Projekt demonstracyjny KP_Code Digital Studio. Złote obrączki na szampańskiej satynie obok białej róży.” `404.html` still has no Open Graph or Twitter metadata.
- **Verification:** `npm run check` passed; `npm run build` passed, and `dist/assets/og-img/og-img.jpg` is byte-identical to the source. All 10 built pages carry the same image URL, alt text, dimensions, MIME type, and card type; `git diff --check` is clean.
- **Pending until deployment:** platform cache re-scrape and external social-preview checks (D7, Section 9.2).

### 8.7 PWA screenshot record (2026-12-05) [Measured]

- **Capture:** `/index.html` from `npm run build` served by `npm run preview` (port 8182), captured with headless Playwright Chromium in a fresh context per screenshot. The light theme and the accepted project notice were set through the application's own storage keys, and `prefers-color-scheme` was light. The browser used the default motion preference; capture waited for fonts, the decoded hero image, and finished entrance animations. Each file is the initial viewport at scroll position 0, with no browser chrome. Desktop was captured at 1440 × 900, DPR 1; mobile at 390 × 844, DPR 1 with mobile and touch emulation. No pixels were edited afterwards.
- **State at capture:** light theme, collapsed navigation, no open dialog or visible project notice, no horizontal overflow, no running animations, and no failed requests. Every visible image was loaded: `hero-1200.avif` on desktop and `hero-400.avif` on mobile.
- **Files:** `assets/favicon/screenshot-desktop.png` — PNG, 1440 × 900, 8-bit sRGB RGB, 478,589 B after the recapture in Section 8.8 (first capture 479,198 B; original 508,200 B). `assets/favicon/screenshot-mobile.png` — PNG, 390 × 844, 8-bit sRGB RGB, 173,895 B (first capture 174,883 B; original 233,960 B). Both match their manifest `sizes` and `type` (`form_factor: wide` on desktop); the manifest is unchanged.
- **Content:** the redesigned home cover, with the arched gold-rings photograph beside the headline on desktop and below the actions on mobile, the editorial header, and the light palette.
- **Verification:** `npm run check` resolves both manifest screenshot references; `git diff --check` is clean. The existing static copy in `vite.config.js` deploys everything under `assets/` except `assets/img-src/`, which includes `assets/favicon/`. The final production build (Section 8.8) contains byte-identical copies.
- **Skip-link artifact:** the first capture showed the unfocused `.skip-link` edge and shadow as a thin sliver at the top left. **Resolved 2026-12-05:** corrected in `css/base.css` and both screenshots recaptured under the same conditions (Section 8.8).

### 8.8 Final local verification record (2026-12-05) [Measured]

All checks ran with headless Playwright Chromium against `npm run preview` of production builds; the previously recorded evidence in Sections 8.5–8.7 was reused, not repeated.

- **Skip-link correction (`css/base.css`):** the link was hidden at `top: -40px` with its own card shadow, but renders 41.6 px tall, so 1.6 px and the shadow showed on every page. It now sits at its focused `top` and is moved up by `translateY(calc(-100% - var(--space-3)))` with `opacity: 0` until `:focus-visible`. The unused card shadow is removed; when focused, the link has always shown the shared `a:focus-visible` ring. A transform-only variant still left a sub-pixel row from pixel snapping, so opacity was added. Unfocused, the link changes 0 pixels in the top 6 rows (desktop and mobile, light and dark, and reduced motion). The first Tab focuses it at the same 12 px position, and its focused rendering is pixel-identical to the pre-fix baseline in all five profiles. Enter moves to `#main`, and the next Tab reaches the first link in the main content; `404.html` keeps its same-document jump, and the link remains in the accessibility tree.
- **PWA screenshots:** recaptured from the corrected build under the Section 8.7 conditions: 1440 × 900, 478,589 B and 390 × 844, 173,895 B (PNG, 8-bit sRGB RGB). Compared with the first capture, only the area x 0–186, y 0–34 changed, where the sliver and its shadow had been.
- **Responsive frames:** at 1024, 820, and 640 px in both themes on all 8 image pages, there was no horizontal overflow, no failed request, and every image loaded. The cover frame is 4:5 at 1024 px and 16:9 at 820 and 640 px; the compact contact hero is 3:2; standard heroes 3:2; and the featured plate (with its inner line), index, and previews 4:3. Screenshot sheets were reviewed visually.
- **Candidate selection:** at 1024 and 640 px, DPR 1 and 2, all 80 images selected the smallest candidate covering the evaluated `sizes` slot × DPR. The only demand above the largest candidate was the cover at 1024 px DPR 2 (≈ 1,652 px against the native 1,536 px), accepted under D2. The 1440, 820, and 390 px results are in Section 8.5.
- **Layout stability:** Layout Instability API on all 8 pages at 1440 and 390 px. No image or `picture` element appears among the shift sources. Small non-image shifts were recorded at 1440 px — maximum 0.0114 on `kontakt.html`, from header, navigation, text, and section nodes — and rounded to 0 at 390 px. They are outside the photography scope and were not investigated.
- **Loading and intrinsic size:** all 20 `picture` elements keep eager heroes, lazy portfolio images, `decoding="async"`, no `fetchpriority` (MARK-04 deferred), native `width`/`height`, and the AVIF → WebP → JPG order.
- **Lightbox:** for each of the nine entries, double-click → Escape, Enter → close button, Space → backdrop click (desktop), and tap → backdrop tap (touch). Each cycle checked the accessible name, heading, description, alt text, image file, close-button focus, closing, body lock, and focus return to the trigger: 36 cycles with 0 failed assertions. A single mouse click never opened the lightbox.
- **Final production artifacts:** a final `npm run build` after the recapture produced the same CSS bundle (`app-BalGa0Go.css`) as the verified build. `dist/assets/favicon/screenshot-*.png` are byte-identical to the sources and match the unchanged manifest (sizes, `image/png`, PNG signature). All 192 photographic variants and `og-img.jpg` are byte-identical in `dist/`, `dist/assets` mirrors `assets/` without `assets/img-src/`, and `npm run check` passed with `git diff --check` clean.
- **Owner approvals still required:** the Section 8.3 visual review of the 16 photographs; D4 for the soft-focus cellist in Intimate Boutique; acceptance of the cover framing, where at 1440 px the narrower ring sits close to the right inner frame line, without clipping; and acknowledgement of the weight deviations (three AVIF variants, Section 8.5; `og-img.jpg` 336.7 kB, Section 8.6).
- **Pending until deployment:** Open Graph re-scrape and platform preview (D7, Section 9.2). After that and the owner approvals, the plan can be closed and archived.

---

## 9. Integration and verification plan

Requirements for the integration phase. The 2026-12-04 photographic integration results are recorded in Section 8.5; ticked items below were verified then, and the others remain open.

### 9.1 Commands (per `README.md` › Testy / Testing)

| Step | Command | Purpose |
| --- | --- | --- |
| Variants | `npm run optimize:images` | Regenerate variants; review the stale-variant report. |
| Source contracts | `npm run check` | Resolves every `srcset` candidate, `src`, OG metadata origin, and manifest screenshot reference. |
| Build | `npm run build` | Confirms the static asset copy; then inspect `dist/realizacje.html` to confirm Vineyard Glow no longer resolves to `modern-glam-*`. |
| Targeted specs | `npm run test:smoke -- tests/portfolio-lightbox.spec.js tests/page-load.spec.js tests/theme.spec.js` | Lightbox (after TEST-01), representative page loads, and theme behaviour on a fresh production build. Run the full `npm run test:smoke` because eight pages change. |
| Whitespace | `git diff --check` | Markup and documentation hygiene. |

### 9.2 Visual and technical checklist

- [x] All 8 hero pages, the home preview, and all 9 portfolio entries render the new images; no 404 requests for images (production preview).
- [x] Light and dark themes at 1440, 1024, 820, 640, and 390 px: cover arch crop (4:5 / 16:9 / 3:2), compact contact crop (3:2 / 16:9), standard frames, featured plate inner line, index rows. (1440 and 390 on 2026-12-04; 1024, 820, and 640 on 2026-12-05; Section 8.8.)
- [x] DPR 1, 2, and 3 emulation: `currentSrc` selects the smallest adequate candidate; no visible upscaling on the cover, featured scene, or lightbox at DPR 2. **Reconciled with D2:** the largest candidate is the native width, so demand above 1536 / 1448 px is served by the native variant and upscaled by the browser; this is accepted, not a defect.
- [x] Layout stability: `width`/`height` equal the source dimensions; no image-related layout shift on load. (Measured with the Layout Instability API: no image or `picture` element among shift sources; small non-image shifts are recorded in Section 8.8.)
- [x] Loading: heroes eager; portfolio lazy; `fetchpriority` only where approved; variant weights within the guidelines or justified. (Three AVIF weights above the guidelines are floral scenes, justified by the Section 7.2 note; Section 8.5.)
- [x] Alt text accurate, Polish, and identical wherever a source is shared; `og:image:alt` and `twitter:image:alt` updated on 10 pages.
- [x] Lightbox: all nine entries open the correct image, title, and description by double-click, Enter, Space, and tap; close by Escape, button, and backdrop; focus returns. (36 cycles on 2026-12-05; Section 8.8.)
- [ ] Open Graph: `og-img.jpg` is 1200 × 630 and matches its metadata; preview checked with at least one platform debugger after deployment (re-scrape if the URL is unchanged, D7). File and metadata verified 2026-12-04 (Section 8.6); the platform check is pending until deployment.
- [x] PWA: screenshots recaptured at 1440 × 900 and 390 × 844 from the finished site; manifest sizes match; `npm run check` resolves them.
- [x] Duplication: no two different sources produce byte-identical variants; the 48 stale variants (Section 5.2) removed (if approved).
- [x] Existing contracts unchanged: `picture` source order, `data-hero-image` parallax, `data-lightbox-*` hooks, reduced motion, SEO metadata, sitemap, and build output paths.

---

## 10. Limitations and owner decisions

### 10.1 Analysis limitations

- **Rendering:** the in-app browser pane does not composite in this environment, so renders used headless Playwright Chromium against a scratch export of `HEAD` (dev server, reduced motion) with dependencies linked from the main checkout; no repository file was modified. Chromium only; no physical devices or other engines.
- **Coverage:** geometry was measured on all 8 image pages at 1440, 1024, 820, 640, and 390 px at DPR 1 and 2; DPR 3 data were collected but not reviewed. Screenshots were reviewed for seven representative page/theme/width combinations, not every combination. The lightbox was measured for Royal Classic only.
- **Build behaviour:** no build was run (out of scope); the Vineyard Glow merge in `dist/` is cited from the archived design record.
- **Generation tool:** ChatGPT's actual output sizes, aspect-ratio support, and upscaling options were not verified.
- **Weights and repository growth:** estimates only; real values depend on the generated content.
- **Luminance:** mean luminance and near-white/near-black percentages were measured on greyscale-reduced sources; they are indicators, not perceptual measurements.
- **Out of scope:** the 7.8 MB `logo.svg`, per-page OG images, copy changes, and legal-text changes.

### 10.2 Owner decisions

| ID | Decision | Recommendation |
| --- | --- | --- |
| D1 | Approve the “Quiet Ceremony Editorial” art direction and style guide | Approve; validate with the four-image pilot. |
| D2 | Upscaling policy and tool (or native resolution only) | Approve one upscaler for portfolio images; heroes may stay native if ≥ 1536 × 1024. **Decided 2026-12-04:** native resolution only, no upscaling (Section 7.2). |
| D3 | Dedicated utility image (IMG-HERO-07) vs reusing the cover on `dziekujemy.html` and `404.html` | Dedicated image (17 photographs); fallback 16. **Decided:** dedicated `hero-detal` image, integrated on both utility pages 2026-12-04. |
| D4 | People policy: anonymous figures only, no identifiable faces | Approve. **Owner confirmation pending:** the cellist in IMG-PORTFOLIO-06 (Intimate Boutique) is a small, soft-focus background figure in profile (Section 8.8). |
| D5 | Disclosure of AI-generated imagery and portfolio wording | Owner decision; separate content task if needed. |
| D6 | PIPE-01 (add 1600 px width) | Approve. **Decided 2026-12-04:** not adopted; native sources do not exceed 1536 px. |
| D7 | OG filename: keep `og-img.jpg` (re-scrape caches) or version it (update 10 pages) | Keep the filename; re-scrape after deployment. **Decided 2026-12-04:** filename and absolute URL kept, without cache-busting; platform re-scrape is pending until deployment. |
| D8 | PWA screenshot theme (light or dark) | Light, matching `theme_color` `#faf7f2`. **Decided:** light theme, captured 2026-12-05 (Section 8.7). |
| D9 | Optional `sizes` refinements MARK-02 and MARK-03 | Approve MARK-02; derive MARK-03 by measurement. **Decided:** both adopted and verified 2026-12-04 (Section 7.4). |
| D10 | Removal of the 48 stale variants (PIPE-02) | Approve after regeneration. **Decided:** removed 2026-12-04. |
| D11 | `fetchpriority="high"` on the home cover | Adopt only if confirmed as the LCP candidate. **Deferred** (MARK-04). |

### 10.3 References

- `AGENTS.md` — project guardrails and documentation standards.
- `README.md` — architecture, image pipeline, testing guide.
- `docs/archive/improvements/IMPROVEMENTS-DESIGN-2026-11-28.md` — completed design direction and photography limitations.
- `scripts/optimize-images.mjs`, `vite.config.js`, `js/modules/lightbox.js`, `js/modules/hero.js` — pipeline, asset copy, lightbox, and hero contracts.
- `css/sections/hero.css`, `css/sections/portfolio.css`, `css/components/cards.css`, `css/components/lightbox.css`, `css/tokens.css` — frames, crops, and palette.
- `assets/favicon/site.webmanifest` — icons, shortcuts, screenshots.
- `tests/portfolio-lightbox.spec.js` — lightbox regression and current alt assertion.
