import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * HAPE / Web3-flagship scroll choreography:
 * - Smooth Lenis inertia scrolling on the Home page
 * - Pinned ScrollTrigger circular-aperture portrait reveal with giant
 *   opposing kinetic typography, rotating orbital ring, and sequential HUD callouts
 * - Staggered entrance reveals on Bento cards below the fold
 * Returns a strict cleanup function for SPA route transitions.
 */
export function initHomeScrollChoreography() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('w3-identity-stage');
  if (!stage) return () => {};

  if (reducedMotion) {
    stage.classList.add('is-static-reveal');
    return () => {};
  }

  // Smooth inertia scroll (Home page only)
  const lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);

  const rafCallback = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(rafCallback);
  gsap.ticker.lagSmoothing(0);

  const ctx = gsap.context(() => {
    const mask = stage.querySelector('.id-portrait-mask');
    const img = stage.querySelector('.id-portrait-img');
    const ring = stage.querySelector('.id-orbital-ring');
    const wordTop = stage.querySelector('.id-ghost-top');
    const wordBot = stage.querySelector('.id-ghost-bot');
    const progressBar = stage.querySelector('.id-progress-fill');
    const callouts = gsap.utils.toArray('.id-callout', stage);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=190%',
        scrub: 0.75,
        pin: true,
        anticipatePin: 1,
      },
    });

    // Opposing monumental ghost typography slide
    if (wordTop) tl.fromTo(wordTop, { xPercent: -12 }, { xPercent: 10, ease: 'none' }, 0);
    if (wordBot) tl.fromTo(wordBot, { xPercent: 12 }, { xPercent: -10, ease: 'none' }, 0);

    // Dramatic aperture reveal of the portrait + depth zoom settle
    if (mask) {
      tl.fromTo(
        mask,
        { clipPath: 'circle(14% at 50% 48%)' },
        { clipPath: 'circle(54% at 50% 48%)', duration: 0.62, ease: 'power2.inOut' },
        0
      );
    }
    if (img) {
      tl.fromTo(
        img,
        { scale: 1.24, filter: 'contrast(1.25) saturate(0.25) brightness(0.72)' },
        { scale: 1.0, filter: 'contrast(1.16) saturate(0.88) brightness(0.95)', duration: 0.65, ease: 'power2.out' },
        0
      );
    }
    if (ring) {
      tl.fromTo(
        ring,
        { scale: 0.42, rotation: -65, opacity: 0.9 },
        { scale: 1.18, rotation: 115, opacity: 0.35, duration: 1, ease: 'none' },
        0
      );
    }
    if (progressBar) {
      tl.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0);
    }

    // Sequential HUD capability callouts locking in around the portrait
    callouts.forEach((el, idx) => {
      const startAt = 0.22 + idx * 0.2;
      tl.fromTo(
        el,
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' },
        startAt
      );
    });

    // Subtle below-the-fold Bento card stagger reveals
    gsap.utils.toArray('.w3-bento-card').forEach((card, i) => {
      gsap.from(card, {
        y: 36,
        opacity: 0,
        duration: 0.72,
        delay: (i % 3) * 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: card,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, stage);

  return () => {
    ctx.revert();
    gsap.ticker.remove(rafCallback);
    lenis.destroy();
  };
}
