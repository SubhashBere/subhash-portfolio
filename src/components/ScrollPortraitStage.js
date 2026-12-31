import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Advanced 3D Spatial Portrait Reveal Rig:
 * - Multi-plane perspective (Z-depth grid, opposing ghost type, dual 3D gimbals,
 *   corner reticles, holographic laser scanline, and 4 Z-floating telemetry callouts)
 * - Smooth GPU-composited scroll choreography (zero filter repaints!)
 * - Live mouse-driven 3D tilt across the entire spatial chamber
 */
export function initHomeScrollChoreography() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.getElementById('w3-identity-stage');
  if (!stage) return () => {};

  if (reducedMotion) {
    stage.classList.add('is-static-reveal');
    return () => {};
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

  // Live pointer-driven 3D tilt of the spatial rig
  const rig = stage.querySelector('.id-rig');
  const onPointerMove = (e) => {
    if (!rig) return;
    const r = stage.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
    gsap.to(rig, {
      rotateY: nx * 8.5,
      rotateX: -ny * 6.5,
      duration: 0.65,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };
  const onPointerLeave = () => {
    if (!rig) return;
    gsap.to(rig, { rotateY: 0, rotateX: 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
  };
  stage.addEventListener('pointermove', onPointerMove, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const ctx = gsap.context(() => {
    const centerpiece = stage.querySelector('.id-centerpiece');
    const mask = stage.querySelector('.id-portrait-mask');
    const img = stage.querySelector('.id-portrait-img');
    const scanline = stage.querySelector('.id-scanline');
    const gimbalOuter = stage.querySelector('.id-gimbal--outer');
    const gimbalInner = stage.querySelector('.id-gimbal--inner');
    const corners = stage.querySelector('.id-reticle-corners');
    const hudChip = stage.querySelector('.id-hud-chip');
    const grid = stage.querySelector('.id-spatial-grid');
    const wordTop = stage.querySelector('.id-ghost-top');
    const wordBot = stage.querySelector('.id-ghost-bot');
    const progressBar = stage.querySelector('.id-progress-fill');
    const callouts = gsap.utils.toArray('.id-callout', stage);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=210%',
        scrub: 0.7,
        pin: true,
        anticipatePin: 1,
      },
    });

    // Background 3D horizon grid glides forward toward viewer
    if (grid) {
      tl.fromTo(grid, { opacity: 0.2, yPercent: 18 }, { opacity: 0.62, yPercent: 0, ease: 'none', duration: 1 }, 0);
    }

    // Opposing monumental ghost typography
    if (wordTop) tl.fromTo(wordTop, { xPercent: -16 }, { xPercent: 12, ease: 'none', duration: 1 }, 0);
    if (wordBot) tl.fromTo(wordBot, { xPercent: 16 }, { xPercent: -12, ease: 'none', duration: 1 }, 0);

    // 3D Centerpiece flies forward from depth while straightening in pitch/yaw
    if (centerpiece) {
      tl.fromTo(
        centerpiece,
        { z: -200, rotateY: -22, rotateX: 16, scale: 0.8 },
        { z: 40, rotateY: 0, rotateX: 0, scale: 1.0, duration: 0.62, ease: 'power2.out' },
        0
      );
    }

    // Spatial diamond/octagonal portal aperture -> full frame
    if (mask) {
      tl.fromTo(
        mask,
        { clipPath: 'polygon(50% 24%, 74% 50%, 50% 76%, 26% 50%)' },
        { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.58, ease: 'power2.inOut' },
        0
      );
    }

    if (img) {
      tl.fromTo(
        img,
        { scale: 1.24, opacity: 0.65 },
        { scale: 1.0, opacity: 1.0, duration: 0.62, ease: 'power2.out' },
        0
      );
    }

    // Holographic laser scanline sweeps cleanly across portrait during reveal
    if (scanline) {
      tl.fromTo(
        scanline,
        { yPercent: -10, opacity: 0 },
        { yPercent: 105, opacity: 0.95, duration: 0.52, ease: 'power1.inOut' },
        0.08
      ).to(scanline, { opacity: 0, duration: 0.14 }, 0.6);
    }

    // Dual counter-rotating 3D orbital gimbals
    if (gimbalOuter) {
      tl.fromTo(
        gimbalOuter,
        { rotateZ: -80, rotateX: 68, scale: 0.65, opacity: 0.9 },
        { rotateZ: 120, rotateX: 52, scale: 1.18, opacity: 0.48, duration: 1, ease: 'none' },
        0
      );
    }
    if (gimbalInner) {
      tl.fromTo(
        gimbalInner,
        { rotateZ: 90, rotateY: 55, scale: 0.55, opacity: 0.8 },
        { rotateZ: -110, rotateY: -30, scale: 1.08, opacity: 0.55, duration: 1, ease: 'none' },
        0
      );
    }

    // Corner targeting reticles lock in tight
    if (corners) {
      tl.fromTo(corners, { scale: 1.32, opacity: 0 }, { scale: 1.0, opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.25);
    }
    if (hudChip) {
      tl.fromTo(hudChip, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.25 }, 0.52);
    }

    if (progressBar) {
      tl.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0);
    }

    // Sequential Z-depth floating telemetry callouts
    callouts.forEach((el, idx) => {
      const startAt = 0.24 + idx * 0.17;
      tl.fromTo(
        el,
        { opacity: 0, y: 34, z: -90 },
        { opacity: 1, y: 0, z: 75, duration: 0.2, ease: 'power2.out' },
        startAt
      );
    });

    // Below-the-fold Bento card stagger reveals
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
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerleave', onPointerLeave);
    ctx.revert();
    gsap.ticker.remove(rafCallback);
    lenis.destroy();
  };
}
