# Changelog

All significant changes to EverAfter Ring are documented in this file.

## Entry policy

A change is significant when a future maintainer or the project owner would reasonably need to know that one of the following changed:

- user-visible behavior, including meaningful UI, UX, or public content changes;
- accessibility behavior or accessibility contracts;
- build behavior, build guards, or npm scripts;
- test infrastructure or verification tooling;
- the dependency set;
- deployment or hosting workflow;
- PWA, service-worker, cache, or offline behavior;
- architecture, sources of truth, or important project maintenance contracts.

Judge by impact, not by file count. A small visual change is recorded when it affects behavior, accessibility, or a shared component contract. Editing a file alone does not justify an entry.

Not recorded: improvement-report status updates and archiving, commit-only or tracking-document changes, temporary verification probes, minor internal documentation corrections, and isolated cosmetic adjustments without broader impact.

For each implementation task, determine `Changelog: yes` or `Changelog: no`. Add entries only when authorized within the approved task scope.

## [Unreleased]

### Added

* Added production security headers and a restrictive Content Security Policy with hashes generated from the built HTML.
* Added an accessible PWA install banner with a native browser prompt and seven-day dismissal preference.
* Added the EverAfter Ring static multi-page site as an independent repository with shared partials, project assets, JavaScript and CSS sources, and a Node-based production workflow.
* Added a custom `404.html` page with the shared shell, root-relative recovery navigation, `noindex, follow`, and production-build integration.
* Added an accessible portfolio lightbox for all nine images on `realizacje.html`, with mouse, touch, keyboard, focus-return, responsive-image, dark-theme, and reduced-motion support.
* Added `aria-invalid` state handling to validated contact-form fields, synchronized with the existing validation messages and recovery behavior.
* Added a contact-form note identifying KP_Code Digital Studio as the inquiry recipient and the presented services and packages as demonstrational.
* Added a portfolio hint on `realizacje.html` that names the lightbox opening gesture for the primary input, a mouse double-click or a single tap, and appears only once the lightbox has initialized.
* Added closing calls to action on `uslugi.html` and `o-nas.html` that lead to the contact form and the packages offer, matching the existing home-page callout.
* Added package-specific inquiry links on `oferta.html` that automatically preselect the chosen package in the editable contact form.
* Added third-party attribution documentation and packaged license notices for identified assets and bundled code.
* Added fullscreen viewing for portfolio photos with mouse, touch, and keyboard controls.
* Added navigation between all portfolio photos inside the lightbox, in standard and fullscreen views, with previous and next buttons, arrow keys, horizontal swipes, and an announced position indicator.
* Added a decorative, mouse-driven heart trail to the unused space of the contact page's direct-contact card, disabled for touch input and reduced motion.

### Changed

* Clarified the optional PWA installation flow and browser storage retention in the public legal documents.
* Documented the 12-month retention period for contact form and email data after correspondence ends.
* Made wedding details optional so visitors can contact the project author with just their name, email address, and message.
* Replaced the whole-card hover lift with a theme-aware accent border on portfolio image controls, keeping informational, team, package, and contact cards stationary, including in reduced-motion mode.
* Aligned home-page package prices within each grid row by applying the offer page's shared package-card layout, independent of description length.
* Scaled shared section spacing with the viewport, from 3rem on narrow screens to the existing 6rem at desktop widths of 1280 px and above.
* Highlighted invalid contact-form fields with the theme-aware error border, which clears automatically once the field is corrected.
* Gave the terms, privacy policy, and cookies policy a dedicated reading layout with a 70ch text measure, 1rem body text, relaxed line height, and consistent section spacing.
* Redesigned the home hero as an image-led cover with an arched rings photograph and a single reduced-motion-aware reveal, and gave the contact hero a compact variant that brings the form forward.
* Redesigned the home benefits, home planning process, and service chapters as a flat editorial guide with ruled entries and ring-marked numbered sequences, keeping package cards boxed and service fragment headings clear of the sticky header.
* Redesigned the `realizacje.html` gallery as a featured Royal Classic scene with an adjacent caption followed by a flat four-column index of the other eight stories, preserving their content, order, and lightbox controls.
* Redesigned the closing callouts on the home, portfolio, services, and about pages as an editorial invitation on the footer surface, with a gold contact action that leads in both themes, a quieter packages link, and a fine rule into the footer.
* Replaced all hero and portfolio photographs with a cohesive native-resolution collection, giving the utility pages a dedicated image, every photograph accurate alternative text, and standard heroes and home previews layout-derived responsive `sizes`, and removed the obsolete variants.
* Replaced the shared Open Graph image with a composition that identifies the demonstrational project and KP_Code Digital Studio, keeping its URL, and synchronized its `og:image:alt` and `twitter:image:alt` text across all ten pages.
* Replaced the outdated PWA manifest screenshots with light-theme captures of the redesigned production home page at the existing 1440 × 900 and 390 × 844 sizes.
* Clarified the site's demonstration scope and identified KP_Code Digital Studio as the recipient for project inquiries.
* Refreshed the PWA manifest screenshots so they show the current home-page calls to action and hero details.
* Migrated the production origin to `https://ds-ceremonial-pr02-everafterring.netlify.app` across page metadata, the sitemap, `robots.txt`, the terms text, and the `package.json` homepage.
* Standardized the eight Polish HTML filenames to English, migrated their public URLs, and added permanent redirects from the previous addresses.
* Replaced the obsolete project contact email address across the shared footer, contact page, legal documents, and license.
* Replaced the Google Maps embed with a responsive address panel and an external location link.
* Updated the official KP_Code Digital Studio contact email to `studio@kpcode.pl` across the site and project license and identified LH.pl as the email provider in the privacy policy.
* Replaced the shared header and footer SVG with one lossless WebP, reducing logo transfer size and keeping the vector master outside the production payload.
* Halved the raw SVG favicon size by sharing one embedded image across both system color schemes.
* Expanded the contact page introduction to invite inquiries about other projects and completed the author's street address across the contact page, shared footer, and Google Maps link.
* Clarified in the home-page features introduction that EverAfter Ring is a fictional wedding-services brand presented within a KP_Code Digital Studio demonstration project.
* Clarified in the home-page services and packages introductions that the presented services, packages, and prices are examples.
* Clarified in the home-page planning process introduction that the five stages present an example of wedding planning cooperation.
* Clarified in the home-page portfolio introduction that the generated photographs illustrate fictional wedding concepts.
* Expanded the home-page closing invitation to inquiries about other projects and presented the shared callout's secondary packages action as an outlined button on all four pages.
* Clarified in the offer-page packages and extras introductions that the presented packages, prices, and optional extras are examples.
* Clarified in the services-page introduction that the presented services and processes are demonstrational and expanded its closing invitation to inquiries about other projects.
* Expanded the portfolio-page closing invitation to inquiries about EverAfter Ring and other projects.
* Clarified on the about page that the presented brand, team, and organization standards are fictional or illustrative and expanded its closing invitation to inquiries about other projects.
* Documented Akismet spam filtering, telephone contact, and the 12-month retention of telephone contact data in the privacy policy.
* Clarified the fictional team and couples' statements, optional PWA installation, and a 14-day complaint response period counted from receipt in the terms.

### Removed

* Removed eight unused icon, logo, and placeholder assets, reducing the deployment payload without affecting rendered content.
* Removed the single-consumer `js/config.js` selector registry, so every JavaScript module now owns its DOM selectors.

### Fixed

* Updated Vite, Sharp, and affected transitive dependencies to resolve reported development-tool vulnerabilities.
* Excluded the contact confirmation page from search indexing while keeping it accessible after form submission.
* Aligned homepage links with the canonical root URL across shared navigation and utility pages.
* Added a contact form recovery action for stalled submissions that preserves entered values and warns about possible duplicates.
* Preserved changed or cleared contact form package selections when returning through browser history.
* Prevented duplicate contact form submissions while a request is pending and restored the submit button on return.
* Rejected whitespace-only names and messages in the contact form and enforced the name rule without JavaScript.
* Aligned the Signature package summary with the detailed offer and clarified where wedding-day coordination is included.
* Replaced the unconditional submission confirmation with an accurate description of who receives contact-form messages.
* Kept the contact form live region accessible while empty and cleared the validation summary once all fields were valid.
* Gave the theme toggle a stable accessible name while keeping its pressed state synchronized with the active theme.
* Kept keyboard focus cycling between lightbox controls in standard view and both fullscreen modes.
* Restored pointer, touch, and keyboard theme switching while the mobile navigation is open.
* Kept keyboard focus within the open mobile navigation and isolated background content until dismissal or desktop transition.
* Improved keyboard focus visibility across light, dark, and forced-colors modes, including portfolio images.
* Kept keyboard-focused controls clear of the sticky header as its height changes.
* Isolated background content from input and assistive technologies while the project notice is open.
* Kept all project notice content and controls reachable on short viewports by making the dialog scrollable.
* Prevented the project notice from reopening over linked legal documents without recording acceptance.
* Aligned the privacy policy, cookies policy, and terms with the implemented Netlify Forms flow, browser storage, embedded map, and demonstrational project scope.
* Preserved the resolved system theme before first paint and aligned the theme toggle with the active theme.
* Kept the mobile navigation closed by default until JavaScript explicitly opens it.
* Made contact-form select indicators readable in both light and dark themes.
* Added focus containment, `Escape` dismissal, backdrop dismissal, and focus restoration to the project notice modal.
* Contained the cookie-policy technology table within a horizontally scrollable, keyboard-focusable region on narrow screens.
* Made the project notice resilient to unavailable browser storage.
* Replaced `LocalBusiness` structured data with linked `WebPage` and `WebSite` data that reflects the project's demonstrational character.
* Aligned the navigation script's mobile mode with the CSS desktop breakpoint, removing mobile-only panel state and focus handling from the desktop navigation at 1024 px.
* Prevented keyboard, pointer, and assistive-technology access to the closed mobile navigation panel.
* Made focus move reliably from the hidden mobile navigation toggle to the first desktop navigation link at the 1024 px breakpoint, independent of browser event ordering.
* Stopped the hero image parallax from scheduling animation frames while idle and gave its transform a single owner per motion preference.
* Moved the remaining component color and shadow literals into design tokens, making `css/tokens.css` the single owner of component color values.
* Raised the light-theme text contrast of the "Zobacz pakiety" callout link on `realizacje.html` from 1.98:1 to 7.73:1 by reusing the home-page primary button variant.
* Clarified contact-form email-format and numeric-range validation feedback with an example address and the allowed guest-count limits.
* Hid the unfocused skip link completely, removing a thin edge and shadow at the top of every page while keeping its keyboard focus appearance and target unchanged.
* Kept contact-form fields inside the form column at tablet and small-desktop widths by pairing fields only when the form itself has room for two, removing their overlap with the direct-contact card.
* Restored the visibility of the mobile menu and close icons in dark mode.
* Improved light-theme secondary text contrast on champagne surfaces to meet WCAG AA.
* Improved contact form control boundary contrast to meet WCAG AA in both themes.
* Exposed service processes and project notice links as named groups and the direct-contact card as a named region.
* Aligned the PWA launch URL with the canonical homepage while preserving the existing application identity.

### Documentation

* Added the project-specific bilingual Polish and English proprietary KP_Code license.

### Build and Tooling

* Added repository ignore rules for dependencies, generated output, reports, caches, environment files, logs, and editor or operating-system artifacts.
* Added automatic Windows worktree setup with `npm ci` in `b8de352` and restored manual dependency installation by removing that configuration in `18fa4b0`.
* Added a repository-wide LF line-ending policy while excluding binary assets from text conversion.
* Separated image generation from the production build so `npm run build` no longer rewrites version-controlled image assets.
* Added stale image variant reporting to `npm run optimize:images` while leaving reported files untouched.
* Migrated the production build from the custom Node pipeline to Vite while preserving the static HTML, CSS, and Vanilla JavaScript multi-page architecture.
* Kept the synchronous theme bootstrap outside the main JavaScript bundle and inline it during production builds before first paint.
* Preserved authored asset paths, excluded image sources from `dist/`, and emitted bundled CSS and JavaScript with content hashes.
* Standardized local development and production preview through Vite on ports 8181 and 8182.
* Removed direct `esbuild` and `lightningcss` dependencies after moving bundling and minification to Vite.
* Added `npm run check` for dependency-free source consistency, shared-shell contracts, and local-reference validation.
* Added a Chromium smoke-test baseline covering representative pages, navigation, theme behavior, mobile navigation, and the project notice.
* Extended theme regression tests to cover the system-dark fallback, `theme-color` metadata synchronization, and cross-tab theme synchronization.
* Extended contact-form regression tests to cover per-field validation messages, prevented invalid submission, and the Netlify Forms POST payload.
* Extended project-notice regression tests to cover keyboard focus containment, backdrop dismissal, and acceptance persisted across a reload.
* Added a regression test verifying that theme switching, project-notice dismissal, and mobile navigation remain operable without uncaught errors when browser storage is unavailable.
* Extended `npm run check` to validate per-page ID uniqueness and same-document ARIA, `label[for]`, and fragment-link targets with the shared shell resolved.
* Extended `npm run check` to detect inconsistent sitemap registration, canonical URLs, and production origins in site-owned addresses.
* Unified development and production shared-shell resolution in Vite and removed runtime partial loading.
* Hardened `npm run optimize:images` with pre-generation checks for basename collisions, metadata readability, and source dimensions, plus EXIF-aware output validation, bounded Sharp concurrency, and variant counts and sizes by format.
* Restricted smoke-test storage seeding to top-level documents, preventing false page-load failures when an embedded frame cannot access storage.
* Added GitHub Actions CI for source consistency checks, the production build, and Chromium smoke tests.
