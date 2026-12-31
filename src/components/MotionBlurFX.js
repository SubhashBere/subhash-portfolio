/**
 * Lightweight site-wide smooth scroll-velocity skew & cinematic route fade.
 * NEVER leaves transform/filter on #app after animation so position:fixed
 * ScrollTrigger pins stay anchored strictly to the browser viewport!
 */
export function initGlobalVelocityFX() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;

  let lastY = window.scrollY;
  let velocity = 0;
  let rafRunning = false;

  function apply() {
    velocity *= 0.86;
    if (Math.abs(velocity) < 0.04) velocity = 0;

    const skew = Math.max(-1.6, Math.min(1.6, velocity * 0.045));
    document.documentElement.style.setProperty('--scroll-skew', `${skew.toFixed(3)}deg`);

    if (velocity !== 0) {
      requestAnimationFrame(apply);
    } else {
      rafRunning = false;
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      velocity += (y - lastY) * 0.25;
      lastY = y;
      if (!rafRunning) {
        rafRunning = true;
        requestAnimationFrame(apply);
      }
    },
    { passive: true }
  );
}

let cleanupTimer = null;

export function triggerRouteFlash() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const app = document.getElementById('app');
  if (!app) return;

  if (cleanupTimer) {
    clearTimeout(cleanupTimer);
    cleanupTimer = null;
  }

  app.classList.remove('w3-route-enter');
  // Start entrance animation cleanly and ALWAYS strip the class once finished
  requestAnimationFrame(() => {
    app.classList.add('w3-route-enter');
    cleanupTimer = setTimeout(() => {
      app.classList.remove('w3-route-enter');
      cleanupTimer = null;
    }, 380);
  });
}
