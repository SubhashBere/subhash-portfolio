import './styles/app.css';
import { Router } from './core/Router.js';
import { PROJECTS, GAMES } from './data/siteData.js';
import { fetchPublishedProjects } from './services/portfolio.js';
import { supabase } from './services/supabase.js';
import {
  renderHomePage,
  renderWorkPage,
  renderAboutPage,
  renderExpertisePage,
  renderArcadePage,
  renderContactPage,
} from './pages/Pages.js';
import { renderAdminPage, getAdminSession } from './admin/AdminApp.js';

const appRoot = document.getElementById('app');
const topNav = document.getElementById('top-nav');
const modal = document.getElementById('arcade-modal');
const modalTitle = document.getElementById('arcade-modal-title');
const modalDesc = document.getElementById('arcade-modal-desc');
const modalFrame = document.getElementById('arcade-iframe');
const modalFullscreen = document.getElementById('arcade-fullscreen');
const closeBtn = document.getElementById('arcade-close');

let activeProjects = PROJECTS;
let adminTab = 'overview';

function setActiveNav(route) {
  if (topNav) {
    topNav.classList.toggle('is-solid', route !== '/');
  }
  document.querySelectorAll('.nav-links a').forEach((link) => {
    const href = link.getAttribute('href').replace(/^#/, '');
    link.classList.toggle('is-active', href === route || (route === '/' && href === '/work'));
  });
}

function openGameModal(gameId) {
  const game = GAMES.find((g) => g.id === gameId);
  if (!game || !modal || !modalTitle) return;

  modalTitle.textContent = game.title;
  if (game.url && modalFrame) {
    modalFrame.src = game.url;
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
      modalDesc.textContent = game.note || game.instructions;
    }
    if (modalFullscreen) modalFullscreen.hidden = true;
  }
  modal.hidden = false;
}

if (closeBtn && modal) {
  closeBtn.addEventListener('click', () => {
    if (modalFrame) modalFrame.src = 'about:blank';
    modal.hidden = true;
  });
}

if (modalFullscreen && modalFrame) {
  modalFullscreen.addEventListener('click', () => {
    if (modalFrame.requestFullscreen) modalFrame.requestFullscreen();
  });
}

function bindPageEvents(route) {
  // Game launch buttons (Home + Arcade)
  document.querySelectorAll('[data-launch-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameModal(btn.dataset.launchGame));
  });

  // Work page filter pills
  if (route === '/work') {
    const pills = document.querySelectorAll('.filter-pill');
    const cards = document.querySelectorAll('.archive-card');
    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const cat = pill.dataset.filter;
        pills.forEach((p) => p.setAttribute('aria-pressed', p === pill ? 'true' : 'false'));
        cards.forEach((card) => {
          card.style.display = cat === 'all' || card.dataset.category === cat ? '' : 'none';
        });
      });
    });
  }

  // Contact form
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = document.getElementById('contact-status');
      if (status) {
        status.textContent = 'Thank you — message received! (Connect Supabase Edge Function for email delivery.)';
      }
      contactForm.reset();
    });
  }

  // Admin route interactions
  if (route === '/admin') {
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm && supabase) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const status = document.getElementById('admin-auth-status');
        const fd = new FormData(loginForm);
        const { error } = await supabase.auth.signInWithPassword({
          email: fd.get('email'),
          password: fd.get('password'),
        });
        if (error) {
          if (status) status.textContent = error.message;
        } else {
          renderRoute('/admin');
        }
      });
    }

    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adminTab = btn.dataset.adminTab;
        renderRoute('/admin');
      });
    });

    const signOutBtn = document.getElementById('admin-signout');
    if (signOutBtn && supabase) {
      signOutBtn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        renderRoute('/admin');
      });
    }
  }
}

async function renderRoute(route) {
  window.scrollTo(0, 0);
  setActiveNav(route);

  let html = '';
  if (route === '/work') {
    html = renderWorkPage(activeProjects);
  } else if (route === '/about') {
    html = renderAboutPage();
  } else if (route === '/expertise') {
    html = renderExpertisePage();
  } else if (route === '/arcade') {
    html = renderArcadePage(GAMES);
  } else if (route === '/contact') {
    html = renderContactPage();
  } else if (route === '/admin') {
    const session = await getAdminSession();
    html = renderAdminPage({ session, projects: activeProjects, games: GAMES, activeTab: adminTab });
  } else {
    html = renderHomePage(activeProjects, GAMES);
  }

  appRoot.innerHTML = html;
  bindPageEvents(route);
}

// Fetch live Supabase projects if configured, fallback cleanly to CV snapshot
fetchPublishedProjects().then(({ projects }) => {
  if (Array.isArray(projects) && projects.length > 0) {
    activeProjects = projects.map((p) => ({
      ...p,
      image: p.image || p.image_url || './images/proj-diamond-ar.jpg',
      badge: p.badge || p.category || 'XR Project',
      description: p.description || p.summary || '',
    }));
  }
});

const router = new Router(renderRoute);
router.start();
