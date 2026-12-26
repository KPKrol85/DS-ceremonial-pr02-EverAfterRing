// The effect runs only for a primary mouse-like pointer and only while motion is allowed.
const ACTIVATION_QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

// Declared per theme in `css/tokens.css`.
const COLOR_TOKENS = ["--color-trail-gold", "--color-trail-champagne", "--color-trail-rose"];

// A heart is released only after the pointer has covered the distance and the interval has passed,
// so density stays even at any pointer speed. Lengths are CSS pixels and times are milliseconds.
const MAX_PARTICLES = 24;
const EMISSION_DISTANCE = 18;
const EMISSION_INTERVAL = 50;

const FADE_IN_SHARE = 0.12;
const PEAK_OPACITY = 0.85;
const EDGE_FADE = 24;

// A heart one unit wide, centred on the origin.
const HEART_PATH =
  "M0 .42C-.16 .28-.5 .08-.5-.18-.5-.36-.37-.46-.25-.46-.13-.46-.04-.38 0-.27 .04-.38 .13-.46 .25-.46 .37-.46 .5-.36 .5-.18 .5 .08 .16 .28 0 .42Z";

const randomBetween = (min, max) => min + Math.random() * (max - min);

export const initHeartTrail = () => {
  const area = document.querySelector("[data-heart-trail]");
  const canvas = area?.querySelector("canvas");
  const context = canvas?.getContext("2d");
  if (!context) return;

  const heart = new Path2D(HEART_PATH);
  const areaStyle = getComputedStyle(area);
  const activationQuery = window.matchMedia(ACTIVATION_QUERY);

  let particles = [];
  let width = 0;
  let height = 0;
  let origin = null;
  let lastEmission = 0;
  let animationFrameId = null;

  // Matches the backing store to the measured size and the current pixel ratio. Assigning either
  // dimension reallocates the canvas, so it happens only when a value actually changed.
  const syncCanvasSize = (ratio) => {
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);

    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  };

  const drawParticle = (particle, progress, ratio) => {
    const seconds = (progress * particle.lifetime) / 1000;
    const x = particle.x + particle.sway * Math.sin(progress * Math.PI);
    const y = particle.y + particle.speed * seconds;
    const fade = Math.min(1, progress / FADE_IN_SHARE) * (1 - progress ** 2);
    const edgeFade = Math.min(1, Math.max(0, height - y) / EDGE_FADE);

    context.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
    context.rotate(particle.angle + particle.spin * seconds);
    context.scale(particle.size, particle.size);
    context.globalAlpha = PEAK_OPACITY * fade * edgeFade;
    context.fillStyle = particle.color;
    context.fill(heart);
  };

  // Each frame requests the next one only while hearts remain, and the last frame leaves the
  // canvas transparent.
  const renderFrame = () => {
    animationFrameId = null;

    const now = performance.now();
    const ratio = window.devicePixelRatio || 1;

    particles = particles.filter(({ bornAt, lifetime }) => now - bornAt < lifetime);

    syncCanvasSize(ratio);
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((particle) => drawParticle(particle, (now - particle.bornAt) / particle.lifetime, ratio));

    if (particles.length > 0) requestRender();
  };

  const requestRender = () => {
    animationFrameId ??= requestAnimationFrame(renderFrame);
  };

  const emitParticle = (clientX, clientY, now) => {
    const bounds = canvas.getBoundingClientRect();
    const size = randomBetween(6, 14);

    particles.push({
      x: clientX - bounds.left + randomBetween(-6, 6),
      // Keeps a heart released at the top edge clear of the location panel.
      y: Math.max(size, clientY - bounds.top),
      size,
      speed: randomBetween(24, 42),
      sway: randomBetween(-8, 8),
      angle: randomBetween(-0.35, 0.35),
      spin: randomBetween(-0.6, 0.6),
      lifetime: randomBetween(800, 1300),
      bornAt: now,
      color: areaStyle.getPropertyValue(COLOR_TOKENS[Math.floor(Math.random() * COLOR_TOKENS.length)]).trim()
    });
    requestRender();
  };

  // Browsers also dispatch pointer moves when content scrolls under a resting mouse. Measuring the
  // distance in viewport coordinates ignores those.
  const handlePointerMove = ({ pointerType, clientX, clientY }) => {
    if (pointerType !== "mouse") return;

    origin ??= { x: clientX, y: clientY };
    if (Math.hypot(clientX - origin.x, clientY - origin.y) < EMISSION_DISTANCE) return;

    const now = performance.now();
    if (now - lastEmission < EMISSION_INTERVAL || particles.length >= MAX_PARTICLES) return;

    origin = { x: clientX, y: clientY };
    lastEmission = now;
    emitParticle(clientX, clientY, now);
  };

  const handlePointerLeave = () => {
    origin = null;
  };

  const clearParticles = () => {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    particles = [];
    origin = null;
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  const syncActivation = () => {
    if (activationQuery.matches) {
      area.addEventListener("pointermove", handlePointerMove);
      area.addEventListener("pointerleave", handlePointerLeave);
    } else {
      area.removeEventListener("pointermove", handlePointerMove);
      area.removeEventListener("pointerleave", handlePointerLeave);
      clearParticles();
    }
  };

  // Observing the size avoids layout reads in the frame loop. The backing store follows on the next
  // rendered frame.
  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
  }).observe(canvas);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearParticles();
  });
  activationQuery.addEventListener("change", syncActivation);
  syncActivation();
};
