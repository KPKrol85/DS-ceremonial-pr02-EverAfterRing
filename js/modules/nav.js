import { isolateOutside, qs, setExpanded, trapFocus } from "../utils.js";

export const initNav = () => {
  const navToggle = qs("[data-nav-toggle]");
  const navPanel = qs("[data-nav-panel]");

  if (!navToggle || !navPanel || navToggle.dataset.initialized === "true") return;

  let releaseFocusTrap = null;
  let restoreBackground = null;
  const listeners = new AbortController();
  const { signal } = listeners;

  // Mirrors the desktop breakpoint in `css/components/nav.css`; narrower viewports use the mobile navigation
  const desktopNavQuery = window.matchMedia("(min-width: 1024px)");
  const isMobileNav = () => !desktopNavQuery.matches;

  const releaseMobileNav = () => {
    releaseFocusTrap?.();
    releaseFocusTrap = null;
    restoreBackground?.();
    restoreBackground = null;
  };

  const closeNav = ({ restoreFocus = true } = {}) => {
    releaseMobileNav();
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
    // The theme toggle stays visible above the open panel, so it remains operable alongside it.
    const activeElements = [navPanel, navToggle, qs("[data-theme-toggle]")].filter(Boolean);
    restoreBackground = isolateOutside(...activeElements);
    releaseFocusTrap = trapFocus(navPanel.parentElement);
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
  }, { signal });

  // The CTA and navigation links keep their native activation.
  navPanel.addEventListener("click", (event) => {
    if (isMobileNav() && event.target.closest("a[href]")) closeNav();
  }, { signal });

  // Handle escape key
  const handleEscape = (event) => {
    if (event.key !== "Escape") return;

    if (navToggle.getAttribute("aria-expanded") === "true") {
      closeNav();
    }
  };

  document.addEventListener("keydown", handleEscape, { signal });

  const showDesktopNav = ({ focusFirstLink }) => {
    releaseMobileNav();
    navPanel.hidden = false;
    navPanel.inert = false;
    navPanel.removeAttribute("data-open");
    setExpanded(navToggle, false);
    if (focusFirstLink) {
      qs("a, button", navPanel)?.focus();
    }
  };

  // Apply the same state on startup and when crossing the navigation breakpoint.
  const syncNavMode = () => {
    if (isMobileNav()) {
      closeNav({ restoreFocus: navPanel.contains(document.activeElement) });
      return;
    }

    showDesktopNav({ focusFirstLink: document.activeElement === navToggle });
  };

  // The desktop CSS hides the toggle once layout reaches the breakpoint, and the browser may drop its
  // focus before the `change` event runs `syncNavMode()`. In desktop mode, a toggle blur that leaves
  // no new focus target can only come from that, so the desktop navigation takes over focus here.
  const handleToggleBlur = (event) => {
    if (isMobileNav() || event.relatedTarget) return;
    showDesktopNav({ focusFirstLink: true });
  };

  syncNavMode();
  desktopNavQuery.addEventListener("change", syncNavMode, { signal });
  navToggle.addEventListener("blur", handleToggleBlur, { signal });

  navToggle.dataset.initialized = "true";

  return () => {
    listeners.abort();
    syncNavMode();
    delete navToggle.dataset.initialized;
  };
};
