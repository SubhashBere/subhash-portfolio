import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { mountParticleGlobeMorph } from './ParticleGlobeMorph.js';

gsap.registerPlugin(ScrollTrigger);

/**
 * Live 3D Particle Globe -> Portrait Morph Choreography:
 * - Mounts the GPU GLSL Fibonacci globe sampling your actual portrait pixels
 * - Pinning #w3-identity-stage scrubs the morph progress (0 -> 1) so particles
 *   fly off the spinning 3D globe and reshape into your living portrait!
 * - Opposing ghost typography, receding grid, and 4 HUD callouts lock in
 */
export function initHomeScrollChoreography() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('w3-identity-stage');
  if (!stage) return () => {};

  const morph = mountParticleGlobeMorph(stage, { imageUrl: './images/subhash-bere.png' });

  if (reducedMotion) {
    morph.setProgress(1);
    stage.classList.add('is-static-reveal');
    return () => morph.dispose();
  }

  const lenis = new Lenis({
    duration: 1.08,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);

  const rafCallback = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(rafCallback);
  gsap.ticker.lagSmoothing(0);

  const ctx = gsap.context(() => {
    const wordTop = stage.querySelector('.id-ghost-top');
    const wordBot = stage.querySelector('.id-ghost-bot');
    const grid = stage.querySelector('.id-spatial-grid');
    const hudChip = stage.querySelector('.id-hud-chip');
    const progressBar = stage.querySelector('.id-progress-fill');
    const callouts = gsap.utils.toArray('.id-callout', stage);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=200%',
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          morph.setProgress(self.progress);
        },
      },
    });

    if (grid) {
      tl.fromTo(grid, { opacity: 0.22, yPercent: 18 }, { opacity: 0.65, yPercent: 0, ease: 'none', duration: 1 }, 0);
    }
    if (wordTop) tl.fromTo(wordTop, { xPercent: -15 }, { xPercent: 12, ease: 'none', duration: 1 }, 0);
    if (wordBot) tl.fromTo(wordBot, { xPercent: 15 }, { xPercent: -12, ease: 'none', duration: 1 }, 0);
    if (hudChip) tl.fromTo(hudChip, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.25 }, 0.55);
    if (progressBar) tl.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0);

    callouts.forEach((el, idx) => {
      const startAt = 0.22 + idx * 0.16;
      tl.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' }, startAt);
    });

    gsap.utils.toArray('.w3-bento-card').forEach((card, i) => {
      gsap.from(card, {
        y: 34,
        opacity: 0,
        duration: 0.7,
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

  // Recalculate trigger offsets after hero WebGL canvas finishes painting
  const refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);

  return () => {
    clearTimeout(refreshTimer);
    morph.dispose();
    ctx.revert();
    gsap.ticker.remove(rafCallback);
    lenis.destroy();
  };
}
