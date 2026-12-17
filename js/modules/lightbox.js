import { qs, qsa, trapFocus } from "../utils.js";

// The card markup declares the layout width of each portfolio image; the lightbox renders the
// same image at up to the container width, so the enlarged copy asks for that size instead and
// the larger candidates, up to the native 1448px variant, are used where the viewport needs them.
const LIGHTBOX_SIZES = "(min-width: 1200px) 1100px, 92vw";
const FULLSCREEN_SIZES = "100vw";
const DOUBLE_TAP_DELAY = 350;
const DOUBLE_TAP_DISTANCE = 32;
const TAP_MOVE_LIMIT = 12;

const setImageSizes = (container, sizes) => {
  qsa("source, img", container).forEach((source) => source.setAttribute("sizes", sizes));
};

const pointerDistance = (first, second) =>
  Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);

export const initLightbox = () => {
  const lightbox = qs("[data-lightbox]");

  // A page without the lightbox markup, or a browser without the modal dialog it relies on,
  // keeps the cards exactly as they are rendered without this module.
  if (!lightbox || typeof lightbox.showModal !== "function") return;
  if (lightbox.dataset.initialized === "true") return;

  const figure = qs(".lightbox__figure", lightbox);
  const media = qs("[data-lightbox-media]", lightbox);
  const title = qs("[data-lightbox-title]", lightbox);
  const description = qs("[data-lightbox-description]", lightbox);
  const closeButton = qs("[data-lightbox-close]", lightbox);
  const fullscreenButton = qs("[data-lightbox-fullscreen]", lightbox);
  const triggers = qsa("[data-lightbox-trigger]");
  // The gesture hint is optional, so a page without it still gets a working lightbox.
  const hint = qs("[data-lightbox-hint]");

  if (!figure || !media || !title || !description || !closeButton || !fullscreenButton || triggers.length === 0) return;

  const coarsePointerQuery = window.matchMedia("(pointer: coarse)");
  let opener = null;
  let lastPointerType = "";
  let pressedBackdrop = false;
  let photoPointerType = "";
  let touchStart = null;
  let previousTap = null;
  let opening = 0;
  let fullscreenOpening = 0;
  let enteringFullscreen = false;
  let fullscreenExit = null;

  const resetTouch = () => {
    touchStart = null;
    previousTap = null;
  };

  const setFullscreenMode = (mode) => {
    if (lightbox.dataset.fullscreen === mode) return;

    if (mode) lightbox.dataset.fullscreen = mode;
    else delete lightbox.dataset.fullscreen;

    const label = mode ? "Wyłącz pełny ekran" : "Włącz pełny ekran";
    fullscreenButton.setAttribute("aria-label", label);
    fullscreenButton.title = label;
    setImageSizes(media, mode ? FULLSCREEN_SIZES : LIGHTBOX_SIZES);
    resetTouch();
  };

  const isNativeFullscreen = () => document.fullscreenElement === figure;

  const exitNativeFullscreen = () => {
    if (enteringFullscreen || !isNativeFullscreen()) return;

    if (!fullscreenExit) {
      fullscreenExit = (async () => {
        try {
          await document.exitFullscreen();
        } catch {
          // The browser may already be leaving fullscreen.
        }
      })().finally(() => {
        fullscreenExit = null;
        if (!isNativeFullscreen()) syncNativeFullscreen();
      });
    }

    return fullscreenExit;
  };

  const syncNativeFullscreen = () => {
    if (isNativeFullscreen()) {
      if (lightbox.open && fullscreenOpening === opening) setFullscreenMode("native");
      else void exitNativeFullscreen();
    } else if (lightbox.dataset.fullscreen === "native") {
      setFullscreenMode();
    }
  };

  const enterNativeFullscreen = async () => {
    const requestedOpening = opening;
    fullscreenOpening = requestedOpening;
    enteringFullscreen = true;

    try {
      await figure.requestFullscreen();
    } catch {
      // An older request may settle after the dialog closed or a different photo opened.
      if (lightbox.open && opening === requestedOpening && fullscreenOpening === requestedOpening) {
        setFullscreenMode("fallback");
      }
    } finally {
      enteringFullscreen = false;
      syncNativeFullscreen();
    }
  };

  const toggleFullscreen = () => {
    if (!lightbox.open || enteringFullscreen || fullscreenExit) return;

    if (isNativeFullscreen()) {
      void exitNativeFullscreen();
    } else if (lightbox.dataset.fullscreen === "fallback") {
      setFullscreenMode();
    } else if (
      document.fullscreenEnabled &&
      typeof figure.requestFullscreen === "function" &&
      typeof document.exitFullscreen === "function"
    ) {
      void enterNativeFullscreen();
    } else {
      setFullscreenMode("fallback");
    }
  };

  const handleFullscreenEscape = (event) => {
    const enteringThisOpening = enteringFullscreen && fullscreenOpening === opening;
    if (!isNativeFullscreen() && !lightbox.dataset.fullscreen && !enteringThisOpening) return;

    event.preventDefault();
    if (enteringThisOpening) fullscreenOpening = 0;
    if (lightbox.dataset.fullscreen === "fallback") setFullscreenMode();
    else void exitNativeFullscreen();
  };

  // The enlarged image is the card's own `picture`, so the AVIF/WebP/JPG order and every
  // `srcset` candidate come from the markup rather than from a second asset registry.
  const showMedia = (picture) => {
    const enlarged = picture.cloneNode(true);
    const image = qs("img", enlarged);

    if (!image) return false;

    setImageSizes(enlarged, LIGHTBOX_SIZES);
    // The card copy is deferred until it scrolls into view; this one is being opened right now.
    image.removeAttribute("loading");
    media.replaceChildren(enlarged);

    return true;
  };

  const open = (trigger) => {
    if (lightbox.open) return;

    const card = trigger.closest(".card");
    const picture = qs("picture", trigger);

    if (!card || !picture || !showMedia(picture)) return;

    title.textContent = qs(".card__title", card)?.textContent.trim() ?? "";
    description.textContent = qs(".card__title + p", card)?.textContent.trim() ?? "";
    opening += 1;
    opener = trigger;
    pressedBackdrop = false;
    photoPointerType = "";
    resetTouch();
    setFullscreenMode();
    document.body.classList.add("is-lightbox-open");
    lightbox.showModal();
  };

  const close = async () => {
    const closingOpening = opening;
    if (isNativeFullscreen() && !enteringFullscreen) await exitNativeFullscreen();
    if (lightbox.open && opening === closingOpening) lightbox.close();
  };

  // Every close path — Escape, the close button and the backdrop — ends in this one event.
  const handleClose = async () => {
    if (lightbox.open) return;

    const closedOpening = opening;
    const trigger = opener;
    opener = null;
    pressedBackdrop = false;
    fullscreenOpening = 0;
    resetTouch();
    setFullscreenMode();
    document.body.classList.remove("is-lightbox-open");

    if (isNativeFullscreen() && !enteringFullscreen) await exitNativeFullscreen();
    if (!lightbox.open && opening === closedOpening && trigger?.isConnected) {
      trigger.focus();
    }
  };

  // A native button is activated by a mouse click, a tap, `Enter` and `Space` alike, so the
  // opening rule is decided from the activation itself: keyboard activation reports no click
  // count, a mouse waits for its `dblclick`, and every other pointer opens from the first tap.
  const isMouseActivation = (event) => {
    const pointerType = event.pointerType || lastPointerType;

    return pointerType ? pointerType === "mouse" : !coarsePointerQuery.matches;
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType;
    });

    trigger.addEventListener("click", (event) => {
      if (event.detail !== 0 && isMouseActivation(event)) return;

      open(trigger);
    });

    trigger.addEventListener("dblclick", (event) => {
      if (!isMouseActivation(event)) return;

      open(trigger);
    });
  });

  closeButton.addEventListener("click", close);
  fullscreenButton.addEventListener("click", toggleFullscreen);
  // Both controls remain inside the dialog in fullscreen, and a closed dialog receives no keyboard input.
  trapFocus(lightbox);
  document.addEventListener("fullscreenchange", syncNativeFullscreen);
  lightbox.addEventListener("cancel", handleFullscreenEscape);
  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (event.repeat) event.preventDefault();
    else handleFullscreenEscape(event);
  });

  const isPhoto = (target) => target instanceof HTMLImageElement && media.contains(target);

  media.addEventListener("dblclick", (event) => {
    // A touch sequence may also emit a compatibility mouse event.
    if (isPhoto(event.target) && photoPointerType !== "touch" && !event.sourceCapabilities?.firesTouchEvents) {
      toggleFullscreen();
    }
  });

  // The dialog fills the viewport and its content sits in the centred panel, so an event whose
  // target is the dialog itself landed outside that panel. Both halves of the click are checked
  // so a drag that starts on the image and ends on the backdrop never dismisses the lightbox.
  lightbox.addEventListener("pointerdown", (event) => {
    pressedBackdrop = event.target === lightbox;
    photoPointerType = event.pointerType;

    if (event.pointerType === "touch" && event.isPrimary && isPhoto(event.target)) {
      touchStart = event;
    } else {
      resetTouch();
    }
  });

  lightbox.addEventListener("pointermove", (event) => {
    if (event.pointerId === touchStart?.pointerId && pointerDistance(event, touchStart) > TAP_MOVE_LIMIT) {
      resetTouch();
    }
  });

  lightbox.addEventListener("pointercancel", resetTouch);
  lightbox.addEventListener("pointerup", (event) => {
    if (event.pointerId !== touchStart?.pointerId) return;

    const started = touchStart;
    touchStart = null;
    if (!isPhoto(event.target) || pointerDistance(event, started) > TAP_MOVE_LIMIT || event.timeStamp - started.timeStamp > DOUBLE_TAP_DELAY) {
      resetTouch();
      return;
    }

    if (previousTap && event.timeStamp - previousTap.timeStamp <= DOUBLE_TAP_DELAY && pointerDistance(event, previousTap) <= DOUBLE_TAP_DISTANCE) {
      previousTap = null;
      toggleFullscreen();
    } else {
      previousTap = event;
    }
  });

  lightbox.addEventListener("click", (event) => {
    const dismissed = pressedBackdrop && event.target === lightbox;
    pressedBackdrop = false;

    if (dismissed && !lightbox.dataset.fullscreen && !isNativeFullscreen()) void close();
  });

  lightbox.addEventListener("close", handleClose);

  lightbox.dataset.initialized = "true";

  // The hint describes the gestures wired above, so it is authored `hidden` and revealed only
  // here; without JavaScript, `showModal()` or the required markup it stays hidden.
  if (hint) hint.hidden = false;
};
