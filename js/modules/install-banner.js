const STORAGE_KEY = "everafterringInstallDismissedAt";
const WEEK = 7 * 24 * 60 * 60 * 1000;

const recentlyDismissed = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === null) return false;
    const age = Date.now() - Number(value);
    if (/^\d+$/.test(value) && age >= 0 && age < WEEK) return true;
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The in-memory dismissal still applies to this page.
  }
  return false;
};

export const initInstallBanner = () => {
  const banner = document.querySelector("[data-install-banner]");
  if (!banner || document.body.matches("[data-project-notice-skip], [data-install-skip]")) return;

  const standalone = matchMedia("(display-mode: standalone)");
  const installed = () => standalone.matches || navigator.standalone === true;
  if (installed() || recentlyDismissed()) return;

  let deferred = null;
  let finished = false;
  let suspended = false;
  let remaining = 15000;
  let started;
  let timer;

  const hide = () => {
    if (banner.hidden) return;
    if (banner.contains(document.activeElement)) document.activeElement.blur();
    banner.hidden = true;
  };

  const render = () => {
    if (!deferred || finished || installed() || suspended || document.hidden || remaining > 0 ||
        document.body.matches(".is-project-notice-open, .is-lightbox-open") ||
        document.querySelector("[data-nav-panel][data-open]")) {
      hide();
      return;
    }

    const active = document.activeElement;
    if (active?.closest("form")) return hide();
    if (banner.hidden) banner.hidden = false;
    if (active && active !== document.body && !banner.contains(active)) {
      const focus = active.getBoundingClientRect();
      const box = banner.getBoundingClientRect();
      if (focus.right >= box.left && focus.left <= box.right && focus.bottom >= box.top && focus.top <= box.bottom) hide();
    }
  };

  // Measure visible time independently of when the browser signals eligibility.
  const sync = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(0, remaining - (performance.now() - started));
    }
    if (!finished && !suspended && !document.hidden && !document.body.classList.contains("is-project-notice-open") && remaining) {
      started = performance.now();
      timer = setTimeout(sync, remaining);
    }
    render();
  };

  const finish = () => {
    finished = true;
    deferred = null;
    sync();
  };

  const dismiss = () => {
    finish();
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Storage may be blocked or full.
    }
  };

  window.addEventListener("beforeinstallprompt", (event) => {
    if (finished || installed() || typeof event.prompt !== "function" || !event.userChoice?.then) return;
    event.preventDefault();
    deferred = event;
    render();
  });
  window.addEventListener("appinstalled", finish);
  banner.querySelector("[data-install-close]").addEventListener("click", dismiss);
  banner.querySelector("[data-install-action]").addEventListener("click", async () => {
    if (!deferred || banner.hidden) return;
    const request = deferred;
    finish();
    try {
      const [, choice] = await Promise.all([request.prompt(), request.userChoice]);
      if (choice.outcome === "dismissed") dismiss();
    } catch {
      // A failed one-shot prompt is consumed, but is not a user refusal.
    }
  });

  const observer = new MutationObserver(sync);
  observer.observe(document.body, { attributeFilter: ["class"] });
  const panel = document.querySelector("[data-nav-panel]");
  if (panel) observer.observe(panel, { attributeFilter: ["data-open"] });
  standalone.addEventListener("change", render);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("focusin", render);
  document.addEventListener("focusout", () => queueMicrotask(render));
  window.addEventListener("resize", render);
  window.addEventListener("scroll", () => {
    if (deferred && document.activeElement !== document.body) render();
  }, { passive: true });
  window.addEventListener("pagehide", () => {
    suspended = true;
    sync();
  });
  window.addEventListener("pageshow", () => {
    suspended = false;
    if (recentlyDismissed()) finish();
    else sync();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY && recentlyDismissed()) finish();
  });
  sync();
};
