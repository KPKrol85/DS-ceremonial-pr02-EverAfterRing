import { qs, qsa, trapFocus } from "../utils.js";

// The card markup declares the layout width of each portfolio image; the lightbox renders the
// same image at up to the container width, so the enlarged copy asks for that size instead and
// the larger candidates, up to the native 1448px variant, are used where the viewport needs them.
const LIGHTBOX_SIZES = "(min-width: 1200px) 1100px, 92vw";
const FULLSCREEN_SIZES = "100vw";
const DOUBLE_TAP_DELAY = 350;
const DOUBLE_TAP_DISTANCE = 32;
const TAP_MOVE_LIMIT = 12;
const SWIPE_DISTANCE = 48;
// A swipe must travel clearly further sideways than up or down.
const SWIPE_AXIS_RATIO = 1.5;

const setImageSizes = (container, sizes) => {
  qsa("source, img", container).forEach((source) => source.setAttribute("sizes", sizes));
};

const pointerDistance = (first, second) =>
  Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);

// Dragging the photo left brings in the next one, dragging it right the previous one.
const swipeStep = (start, end) => {
  const x = end.clientX - start.clientX;
  const y = end.clientY - start.clientY;

  if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) < Math.abs(y) * SWIPE_AXIS_RATIO) return 0;

  return x < 0 ? 1 : -1;
};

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
  const previousButton = qs("[data-lightbox-previous]", lightbox);
  const nextButton = qs("[data-lightbox-next]", lightbox);
  const position = qs("[data-lightbox-position]", lightbox);
  const status = qs("[data-lightbox-status]", lightbox);
  // The cards are the gallery: their document order is the navigation order and their markup is
  // the only source of every photo, title and description.
  const triggers = qsa("[data-lightbox-trigger]").filter(
    (trigger) => trigger.closest(".card") && qs("picture img", trigger)
  );
  // The gesture hint is optional, so a page without it still gets a working lightbox.
  const hint = qs("[data-lightbox-hint]");

  if (!figure || !media || !title || !description || !closeButton || !fullscreenButton) return;
  if (!previousButton || !nextButton || !position || !status || triggers.length === 0) return;

  const coarsePointerQuery = window.matchMedia("(pointer: coarse)");
  const viewport = window.visualViewport;
  let activeIndex = 0;
  let opener = null;
  let lastPointerType = "";
  let pressedBackdrop = false;
  let photoPointerType = "";
  let touchStart = null;
  let touchMoved = false;
  let previousTap = null;
  let opening = 0;
  let fullscreenOpening = 0;
  let enteringFullscreen = false;
  let fullscreenExit = null;

  const resetTouch = () => {
    touchStart = null;
    touchMoved = false;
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

    setImageSizes(enlarged, lightbox.dataset.fullscreen ? FULLSCREEN_SIZES : LIGHTBOX_SIZES);
    // The card copy is deferred until it scrolls into view; this one is being opened right now.
    qs("img", enlarged).removeAttribute("loading");
    media.replaceChildren(enlarged);
  };

  // Everything that describes the active photo changes together, and only here. The opener, the
  // dialog and the fullscreen mode are left alone.
  const showPhoto = (index) => {
    const trigger = triggers[index];
    const card = trigger.closest(".card");

    activeIndex = index;
    resetTouch();
    showMedia(qs("picture", trigger));
    title.textContent = qs(".card__title", card)?.textContent.trim() ?? "";
    description.textContent = qs(".card__title + p", card)?.textContent.trim() ?? "";
    position.textContent = `${index + 1} / ${triggers.length}`;
    status.textContent = `Zdjęcie ${index + 1} z ${triggers.length}: ${title.textContent}`;
  };

  const navigate = (step) => {
    if (!lightbox.open) return;

    showPhoto((activeIndex + step + triggers.length) % triggers.length);
  };

  const open = (trigger) => {
    if (lightbox.open) return;

    opening += 1;
    opener = trigger;
    pressedBackdrop = false;
    photoPointerType = "";
    setFullscreenMode();
    showPhoto(triggers.indexOf(trigger));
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
  previousButton.addEventListener("click", () => navigate(-1));
  nextButton.addEventListener("click", () => navigate(1));
  // A click on the photo leaves the focus on the page body, so the arrow keys are read from the
  // document. Modified arrows keep their browser meaning, such as `Alt` + `ArrowLeft`.
  document.addEventListener("keydown", (event) => {
    if (!lightbox.open || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    if (!event.repeat) navigate(event.key === "ArrowLeft" ? -1 : 1);
  });
  // All controls remain inside the dialog in fullscreen, and a closed dialog receives no keyboard input.
  trapFocus(lightbox);
  document.addEventListener("fullscreenchange", syncNativeFullscreen);
  lightbox.addEventListener("cancel", handleFullscreenEscape);
  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (event.repeat) event.preventDefault();
    else handleFullscreenEscape(event);
  });

  // On a pinch-zoomed page a horizontal drag has to pan the view, so the stylesheet hands the
  // gesture back to the browser and swipes are not read until the zoom is reset.
  const syncZoom = () => lightbox.toggleAttribute("data-zoomed", viewport?.scale > 1.01);

  viewport?.addEventListener("resize", syncZoom);
  syncZoom();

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

    // A second finger is never primary, so a pinch cancels the gesture the first one started.
    if (event.pointerType === "touch" && event.isPrimary && isPhoto(event.target)) {
      touchStart = event;
      touchMoved = false;
    } else {
      resetTouch();
    }
  });

  lightbox.addEventListener("pointermove", (event) => {
    if (event.pointerId === touchStart?.pointerId && pointerDistance(event, touchStart) > TAP_MOVE_LIMIT) {
      touchMoved = true;
    }
  });

  lightbox.addEventListener("pointercancel", resetTouch);
  lightbox.addEventListener("pointerup", (event) => {
    if (event.pointerId !== touchStart?.pointerId) return;

    const started = touchStart;
    touchStart = null;

    // Once the finger has travelled, the gesture is a swipe or nothing; it never counts as a tap.
    if (touchMoved || pointerDistance(event, started) > TAP_MOVE_LIMIT) {
      const step = lightbox.hasAttribute("data-zoomed") ? 0 : swipeStep(started, event);

      resetTouch();
      if (step) navigate(step);
      return;
    }

    if (!isPhoto(event.target) || event.timeStamp - started.timeStamp > DOUBLE_TAP_DELAY) {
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
