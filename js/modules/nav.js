import { qs, qsa, setExpanded, trapFocus } from "../utils.js";

export const initNav = () => {
  const navToggle = qs("[data-nav-toggle]");
  const navPanel = qs("[data-nav-panel]");

  if (!navToggle || !navPanel || navToggle.dataset.initialized === "true") return;

  let releaseFocusTrap = null;

  // Mirrors the desktop breakpoint in `css/components/nav.css`; narrower viewports use the mobile navigation
  const desktopNavQuery = window.matchMedia("(min-width: 1024px)");
  const isMobileNav = () => !desktopNavQuery.matches;

  const activateFocusTrap = () => {
    if (releaseFocusTrap || !isMobileNav()) return;
    releaseFocusTrap = trapFocus(navPanel);
  };

  const releaseNavFocusTrap = () => {
    releaseFocusTrap?.();
    releaseFocusTrap = null;
  };

  const closeNav = ({ restoreFocus = true } = {}) => {
    releaseNavFocusTrap();
    navPanel.inert = true;
    navPanel.hidden = true;
    navPanel.removeAttribute("data-open");
    setExpanded(navToggle, false);
    if (restoreFocus) {
      navToggle.focus();
    }
  };

  const openNav = () => {
    navPanel.hidden = false;
    navPanel.inert = false;
    navPanel.setAttribute("data-open", "true");
    setExpanded(navToggle, true);
    activateFocusTrap();
    const firstLink = qs("a, button", navPanel);
    firstLink?.focus();
  };

  navToggle.addEventListener("click", () => {
    if (!isMobileNav()) return;
    const isOpen = navToggle.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeNav();
    } else {
      openNav();
    }
  });

  // Close menu when clicking on a link
  const navLinks = qsa(".nav__link", navPanel);
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (isMobileNav()) {
        closeNav();
      }
    });
  });

  // Handle escape key
  const handleEscape = (event) => {
    if (event.key !== "Escape") return;

    if (navToggle.getAttribute("aria-expanded") === "true") {
      closeNav();
    }
  };

  document.addEventListener("keydown", handleEscape);

  // Apply the same state on startup and when crossing the navigation breakpoint.
  const syncNavMode = () => {
    if (isMobileNav()) {
      closeNav({ restoreFocus: navPanel.contains(document.activeElement) });
      return;
    }

    const toggleHadFocus = document.activeElement === navToggle;
    releaseNavFocusTrap();
    navPanel.hidden = false;
    navPanel.inert = false;
    navPanel.removeAttribute("data-open");
    setExpanded(navToggle, false);
    if (toggleHadFocus) {
      qs("a, button", navPanel)?.focus();
    }
  };

  syncNavMode();
  desktopNavQuery.addEventListener("change", syncNavMode);

  navToggle.dataset.initialized = "true";

  return () => {
    releaseNavFocusTrap();
    document.removeEventListener("keydown", handleEscape);
    desktopNavQuery.removeEventListener("change", syncNavMode);
  };
};
