import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { HeroScene } from '../scenes/HeroScene.js';
import { detectDeviceProfile } from '../utils/deviceDetection.js';
import { PerformanceMonitor } from '../utils/performance.js';

gsap.registerPlugin(ScrollTrigger);

export class App {
  constructor() {
    this.device = detectDeviceProfile();
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.isDisposed = false;
    this.lastScrollY = 0;
    this.scrollVelocity = 0;

    this.canvas = document.getElementById('hero-canvas');
    this.fpsEl = document.getElementById('telemetry-fps');
    this.msEl = document.getElementById('telemetry-ms');
    this.callsEl = document.getElementById('telemetry-calls');
    this.trisEl = document.getElementById('telemetry-tris');
    this.tierButtons = Array.from(document.querySelectorAll('.quality-btn'));

    this._initScene();
    this._initScroll();
    this._initTelemetry();
    this._bindEvents();
    this._initAnimations();
    this._startLoop();
  }

  _initScene() {
    this.heroScene = new HeroScene(this.canvas, {
      initialTier: this.device.initialTier,
      reducedMotion: this.device.prefersReducedMotion,
    });
    this._syncTierButtons(this.device.initialTier);
  }

  _initScroll() {
    if (!this.device.prefersReducedMotion) {
      this.lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      this.lenis.on('scroll', ScrollTrigger.update);
    }

    this._onScroll = () => {
      const y = window.scrollY;
      this.scrollVelocity = Math.min(1, Math.abs(y - this.lastScrollY) / 140);
      this.lastScrollY = y;

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, y / maxScroll));
      this.heroScene.setScrollProgress(progress);
    };
    window.addEventListener('scroll', this._onScroll, { passive: true });
    this._onScroll();
  }

  _initTelemetry() {
    this.perf = new PerformanceMonitor({
      onSample: ({ fps, frameMs, calls, triangles }) => {
        if (this.fpsEl) this.fpsEl.textContent = `${fps}`;
        if (this.msEl) this.msEl.textContent = `${frameMs.toFixed(1)}ms`;
        if (this.callsEl) this.callsEl.textContent = `${calls}`;
        if (this.trisEl) {
          this.trisEl.textContent =
            triangles >= 1000 ? `${(triangles / 1000).toFixed(1)}k` : `${triangles}`;
        }
      },
      onRecommendDowngrade: () => {
        if (this.heroScene.tier === 'high') {
          this.setQualityTier('balanced');
        } else if (this.heroScene.tier === 'balanced') {
          this.setQualityTier('performance');
        }
      },
    });
  }

  setQualityTier(tier) {
    this.heroScene.setQualityTier(tier);
    this._syncTierButtons(tier);
  }

  _syncTierButtons(activeTier) {
    for (const btn of this.tierButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.tier === activeTier ? 'true' : 'false');
    }
  }

  _bindEvents() {
    this._onResize = () => {
      this.heroScene.resize();
      ScrollTrigger.refresh();
    };
    this._onPointerMove = (e) => this.heroScene.setPointer(e.clientX, e.clientY);
    this._onPointerDown = (e) => {
      if (e.target.closest('button, a, input, textarea, .telemetry-hud, .arcade-modal')) return;
      this.heroScene.triggerSplash(e.clientX, e.clientY);
    };
    this._onVisibility = () => {
      if (document.hidden) this.clock.stop();
      else this.clock.start();
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);

    for (const btn of this.tierButtons) {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.tier;
        if (tier) this.setQualityTier(tier);
      });
    }

    // Contact form feedback (Phase 03 client preview)
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const status = document.getElementById('contact-status');
        if (status) {
          status.textContent = 'Thank you — message captured (Supabase Edge Function wiring in Phase 04).';
        }
        contactForm.reset();
      });
    }

    // Interactive click-to-load Game Arcade modal (supports real iframes & fullscreen)
    const modal = document.getElementById('arcade-modal');
    const modalTitle = document.getElementById('arcade-modal-title');
    const modalDesc = document.getElementById('arcade-modal-desc');
    const modalFrame = document.getElementById('arcade-iframe');
    const modalFullscreen = document.getElementById('arcade-fullscreen');
    const closeBtn = document.getElementById('arcade-close');

    document.querySelectorAll('[data-game-title]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!modal || !modalTitle) return;
        const url = btn.dataset.gameUrl || '';
        modalTitle.textContent = btn.dataset.gameTitle || 'Playable Experience';
        if (modalFrame && url) {
          modalFrame.src = url;
          modalFrame.hidden = false;
          if (modalDesc) modalDesc.hidden = true;
          if (modalFullscreen) modalFullscreen.hidden = false;
        } else {
          if (modalFrame) {
            modalFrame.src = 'about:blank';
            modalFrame.hidden = true;
          }
          if (modalDesc) {
            modalDesc.hidden = false;
            modalDesc.textContent = btn.dataset.gameNote || 'Hosted build ready for Cloudflare R2 (large asset excluded from GitHub).';
          }
          if (modalFullscreen) modalFullscreen.hidden = true;
        }
        modal.hidden = false;
      });
    });

    if (modalFullscreen && modalFrame) {
      modalFullscreen.addEventListener('click', () => {
        if (modalFrame.requestFullscreen) modalFrame.requestFullscreen();
      });
    }

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        if (modalFrame) modalFrame.src = 'about:blank';
        modal.hidden = true;
      });
    }

    // Project category filtering
    const filterBtns = document.querySelectorAll('.filter-pill');
    const projectCards = document.querySelectorAll('.project-card');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filter;
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        projectCards.forEach((card) => {
          const match = cat === 'all' || card.dataset.category === cat;
          card.style.display = match ? '' : 'none';
        });
      });
    });

    // Collapsible GPU Telemetry toggle
    const telemetryToggle = document.getElementById('telemetry-toggle');
    const telemetryBody = document.getElementById('telemetry-body');
    if (telemetryToggle && telemetryBody) {
      telemetryToggle.addEventListener('click', () => {
        const expanded = telemetryToggle.getAttribute('aria-expanded') === 'true';
        telemetryToggle.setAttribute('aria-expanded', String(!expanded));
        telemetryBody.hidden = expanded;
      });
    }
  }

  _initAnimations() {
    if (this.device.prefersReducedMotion) return;

    gsap.from('.hero-stagger', {
      y: 26,
      opacity: 0,
      duration: 1.0,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });

    gsap.utils.toArray('.reveal-up').forEach((el) => {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 0.85,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      });
    });
  }

  _startLoop() {
    const tick = (time) => {
      if (this.isDisposed) return;
      this.rafId = requestAnimationFrame(tick);

      if (this.lenis) {
        this.lenis.raf(time);
      }

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      // Decay scroll velocity for subtle motion blur
      this.scrollVelocity *= Math.pow(0.08, delta);
      this.heroScene.setMotionBlur(this.scrollVelocity * 0.012);

      this.heroScene.update(elapsed, delta);
      this.perf.tick(delta, this.heroScene.renderer.info);
    };

    this.clock.start();
    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.isDisposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.lenis) this.lenis.destroy();
    ScrollTrigger.getAll().forEach((t) => t.kill());
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('scroll', this._onScroll);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.heroScene.dispose();
  }
}
