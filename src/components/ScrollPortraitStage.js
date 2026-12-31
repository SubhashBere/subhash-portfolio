import { mountParticleGlobeMorph } from './ParticleGlobeMorph.js';

/**
 * Rock-Solid CSS Sticky + Direct Scroll Math Portrait Morph Choreography.
 * Zero dependency on GSAP ScrollTrigger pinning (which can break with overflow-x: hidden).
 * Works smoothly and reliably on desktop, trackpads, mouse wheels, and mobile touch!
 */
export function initHomeScrollChoreography() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = document.getElementById('w3-identity-track');
  const stage = document.getElementById('w3-identity-stage');
  if (!track || !stage) return () => {};

  const morph = mountParticleGlobeMorph(stage, { imageUrl: './images/subhash-bere.png' });

  const wordTop = stage.querySelector('.id-ghost-top');
  const wordBot = stage.querySelector('.id-ghost-bot');
  const progressBar = stage.querySelector('.id-progress-fill');
  const hudChip = stage.querySelector('.id-hud-chip');
  const callouts = Array.from(stage.querySelectorAll('.id-callout'));

  if (reducedMotion) {
    morph.setProgress(1);
    stage.classList.add('is-static-reveal');
    callouts.forEach((c) => { c.style.opacity = '1'; c.style.transform = 'none'; });
    return () => morph.dispose();
  }

  function updateFromScroll() {
    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    // 0 when top of track hits top of viewport -> 1 when bottom hits bottom
    const progress = Math.max(0, Math.min(1, -rect.top / scrollable));

    morph.setProgress(progress);

    if (wordTop) {
      wordTop.style.transform = `translate3d(${(-14 + progress * 26).toFixed(2)}%, 0, 0)`;
    }
    if (wordBot) {
      wordBot.style.transform = `translate3d(${(14 - progress * 26).toFixed(2)}%, 0, 0)`;
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
    if (hudChip) {
      const chipOpacity = Math.max(0, Math.min(1, (progress - 0.45) / 0.2));
      hudChip.style.opacity = String(chipOpacity);
    }

    callouts.forEach((el, idx) => {
      const start = 0.14 + idx * 0.14;
      const t = Math.max(0, Math.min(1, (progress - start) / 0.18));
      el.style.opacity = String(t);
      el.style.transform = `translate3d(0, ${((1 - t) * 24).toFixed(1)}px, 0)`;
    });
  }

  updateFromScroll();
  window.addEventListener('scroll', updateFromScroll, { passive: true });
  window.addEventListener('resize', updateFromScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', updateFromScroll);
    window.removeEventListener('resize', updateFromScroll);
    morph.dispose();
  };
}
