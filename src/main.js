import './styles/app.css';
import { Router } from './core/Router.js';
import { PROJECTS, GAMES } from './data/siteData.js';
import {
  fetchPublishedProjects,
  fetchAllProjectsForAdmin,
  fetchPublishedGames,
  fetchAllGamesForAdmin,
  fetchContactMessagesForAdmin,
  submitContactMessage,
  uploadPortfolioMedia,
} from './services/portfolio.js';
import { openLevelCompleteGame } from './components/LevelComplete3D.js';
import { mountHeroWaterOverlay } from './components/HeroWaterOverlay.js';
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

let publicProjects = PROJECTS;
let publicGames = GAMES;
let adminProjects = PROJECTS;
let adminGames = GAMES;
let adminMessages = [];

let adminState = {
  activeTab: 'overview',
  editingProject: null,
  editingGame: null,
  showProjectForm: false,
  showGameForm: false,
  statusMessage: '',
};

function setActiveNav(route) {
  if (topNav) topNav.classList.toggle('is-solid', route !== '/');
  document.querySelectorAll('.nav-links a').forEach((link) => {
    const href = link.getAttribute('href').replace(/^#/, '');
    link.classList.toggle('is-active', href === route || (route === '/' && href === '/work'));
  });
}

function openGameModal(gameId) {
  const pool = [...adminGames, ...publicGames];
  const game = pool.find((g) => g.id === gameId || g.slug === gameId);
  if (!game || !modal || !modalTitle) return;

  modalTitle.textContent = game.title;
  const playUrl = game.url || game.game_url || '';
  if (playUrl && modalFrame) {
    modalFrame.src = playUrl;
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
      modalDesc.textContent = game.note || game.instructions || 'No playable URL configured yet.';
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

async function refreshPublicData() {
  const [projRes, gameRes] = await Promise.all([fetchPublishedProjects(), fetchPublishedGames()]);
  if (projRes.projects.length > 0) publicProjects = projRes.projects;
  if (gameRes.games.length > 0) publicGames = gameRes.games;
}

async function refreshAdminData() {
  const [allProj, allGames, allMsgs] = await Promise.all([
    fetchAllProjectsForAdmin(),
    fetchAllGamesForAdmin(),
    fetchContactMessagesForAdmin(),
  ]);
  adminProjects = allProj;
  adminGames = allGames;
  adminMessages = allMsgs;
  await refreshPublicData();
}

function setToast(msg) {
  adminState.statusMessage = msg;
}

let disposeHero3D = null;

function bindPageEvents(route) {
  if (route === '/') {
    const stage = document.querySelector('.home-stage');
    if (stage) disposeHero3D = mountHeroWaterOverlay(stage);

    // Subtle 3D tilt + cursor specular sheen on Featured Project cards
    document.querySelectorAll('.glass-project-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rotY = (px - 0.5) * 9;
        const rotX = (0.5 - py) * 7;
        card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-6px)`;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  document.querySelectorAll('[data-launch-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameModal(btn.dataset.launchGame));
  });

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

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('contact-status');
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const fd = new FormData(contactForm);
      const name = String(fd.get('name') || '').trim();
      const email = String(fd.get('email') || '').trim();
      const message = String(fd.get('message') || '').trim();

      if (submitBtn) submitBtn.disabled = true;
      if (status) status.textContent = 'Sending message...';

      try {
        await submitContactMessage({ name, email, message });
        if (status) status.textContent = 'Message sent! Launching celebration...';
        contactForm.reset();
        openLevelCompleteGame({ senderName: name });
      } catch (err) {
        if (status) status.textContent = err.message || 'Could not send message. Please try again.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (route === '/admin') {
    bindAdminEvents();
  }
}

function bindAdminEvents() {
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
        setToast('Signed in successfully.');
        renderRoute('/admin');
      }
    });
  }

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.activeTab = btn.dataset.adminTab;
      adminState.showProjectForm = false;
      adminState.showGameForm = false;
      adminState.editingProject = null;
      adminState.editingGame = null;
      adminState.statusMessage = '';
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-admin-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.adminQuick === 'add-project') {
        adminState.activeTab = 'projects';
        adminState.showProjectForm = true;
        adminState.editingProject = null;
      } else if (btn.dataset.adminQuick === 'add-game') {
        adminState.activeTab = 'games';
        adminState.showGameForm = true;
        adminState.editingGame = null;
      }
      renderRoute('/admin');
    });
  });

  const signOutBtn = document.getElementById('admin-signout');
  if (signOutBtn && supabase) {
    signOutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      adminState.statusMessage = '';
      renderRoute('/admin');
    });
  }

  // ===== PROJECT CRUD =====
  const addProjBtn = document.getElementById('btn-open-add-project');
  if (addProjBtn) {
    addProjBtn.addEventListener('click', () => {
      adminState.showProjectForm = true;
      adminState.editingProject = null;
      renderRoute('/admin');
    });
  }

  const cancelProjBtn = document.getElementById('cancel-project-form');
  if (cancelProjBtn) {
    cancelProjBtn.addEventListener('click', () => {
      adminState.showProjectForm = false;
      adminState.editingProject = null;
      renderRoute('/admin');
    });
  }

  document.querySelectorAll('[data-edit-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.editingProject = adminProjects.find((p) => p.id === btn.dataset.editProject) || null;
      adminState.showProjectForm = true;
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-toggle-project-pub]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = btn.dataset.current !== '1';
      const { error } = await supabase.from('projects').update({ published: next }).eq('id', btn.dataset.toggleProjectPub);
      setToast(error ? error.message : next ? 'Project published.' : 'Project moved to draft.');
      await refreshAdminData();
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-delete-project]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this project permanently?')) return;
      const { error } = await supabase.from('projects').delete().eq('id', btn.dataset.deleteProject);
      setToast(error ? error.message : 'Project deleted.');
      await refreshAdminData();
      renderRoute('/admin');
    });
  });

  const projForm = document.getElementById('admin-project-form');
  if (projForm && supabase) {
    projForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('project-form-status');
      const saveBtn = document.getElementById('save-project-btn');
      saveBtn.disabled = true;
      if (status) status.textContent = 'Saving...';

      try {
        const fd = new FormData(projForm);
        let imageUrl = String(fd.get('image_url') || '').trim() || null;
        const file = fd.get('cover_file');
        if (file && file.size > 0) {
          if (status) status.textContent = 'Uploading image...';
          imageUrl = await uploadPortfolioMedia(file, 'projects');
        }

        const tags = String(fd.get('tags') || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const payload = {
          title: String(fd.get('title') || '').trim(),
          subtitle: String(fd.get('subtitle') || '').trim(),
          category: String(fd.get('category') || 'ar'),
          badge: String(fd.get('badge') || '').trim(),
          summary: String(fd.get('summary') || '').trim(),
          tags,
          link_url: String(fd.get('link_url') || '').trim() || null,
          image_url: imageUrl,
          sort_order: Number(fd.get('sort_order') || 0),
          featured: fd.get('featured') === 'on',
          published: fd.get('published') === 'on',
        };

        const editId = projForm.dataset.editId;
        const { error } = editId
          ? await supabase.from('projects').update(payload).eq('id', editId)
          : await supabase.from('projects').insert(payload);

        if (error) throw error;

        adminState.showProjectForm = false;
        adminState.editingProject = null;
        setToast(editId ? 'Project updated!' : 'Project added to portfolio!');
        await refreshAdminData();
        renderRoute('/admin');
      } catch (err) {
        if (status) status.textContent = err.message || 'Failed to save project.';
        saveBtn.disabled = false;
      }
    });
  }

  // ===== GAME CRUD =====
  const addGameBtn = document.getElementById('btn-open-add-game');
  if (addGameBtn) {
    addGameBtn.addEventListener('click', () => {
      adminState.showGameForm = true;
      adminState.editingGame = null;
      renderRoute('/admin');
    });
  }

  const cancelGameBtn = document.getElementById('cancel-game-form');
  if (cancelGameBtn) {
    cancelGameBtn.addEventListener('click', () => {
      adminState.showGameForm = false;
      adminState.editingGame = null;
      renderRoute('/admin');
    });
  }

  document.querySelectorAll('[data-edit-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.editingGame = adminGames.find((g) => g.id === btn.dataset.editGame) || null;
      adminState.showGameForm = true;
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-delete-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this game permanently?')) return;
      const { error } = await supabase.from('games').delete().eq('id', btn.dataset.deleteGame);
      setToast(error ? error.message : 'Game deleted.');
      await refreshAdminData();
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-delete-message]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this contact message?')) return;
      const { error } = await supabase.from('contact_messages').delete().eq('id', btn.dataset.deleteMessage);
      setToast(error ? error.message : 'Message deleted.');
      await refreshAdminData();
      renderRoute('/admin');
    });
  });

  const gameForm = document.getElementById('admin-game-form');
  if (gameForm && supabase) {
    gameForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('game-form-status');
      const saveBtn = document.getElementById('save-game-btn');
      saveBtn.disabled = true;
      if (status) status.textContent = 'Saving...';

      try {
        const fd = new FormData(gameForm);
        let imageUrl = String(fd.get('image_url') || '').trim() || null;
        const file = fd.get('thumb_file');
        if (file && file.size > 0) {
          if (status) status.textContent = 'Uploading thumbnail...';
          imageUrl = await uploadPortfolioMedia(file, 'games');
        }

        const payload = {
          title: String(fd.get('title') || '').trim(),
          slug: String(fd.get('slug') || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-'),
          category: String(fd.get('category') || '').trim(),
          status: String(fd.get('status') || 'Play Live').trim(),
          game_url: String(fd.get('game_url') || '').trim() || null,
          image_url: imageUrl,
          instructions: String(fd.get('instructions') || '').trim(),
          sort_order: Number(fd.get('sort_order') || 0),
          published: fd.get('published') === 'on',
        };

        const editId = gameForm.dataset.editId;
        const { error } = editId
          ? await supabase.from('games').update(payload).eq('id', editId)
          : await supabase.from('games').insert(payload);

        if (error) throw error;

        adminState.showGameForm = false;
        adminState.editingGame = null;
        setToast(editId ? 'Game updated!' : 'Game added to Playstation!');
        await refreshAdminData();
        renderRoute('/admin');
      } catch (err) {
        if (status) status.textContent = err.message || 'Failed to save game.';
        saveBtn.disabled = false;
      }
    });
  }
}

async function renderRoute(route) {
  if (disposeHero3D) {
    disposeHero3D();
    disposeHero3D = null;
  }
  window.scrollTo(0, 0);
  setActiveNav(route);

  let html = '';
  if (route === '/work') {
    html = renderWorkPage(publicProjects);
  } else if (route === '/about') {
    html = renderAboutPage();
  } else if (route === '/expertise') {
    html = renderExpertisePage();
  } else if (route === '/arcade') {
    html = renderArcadePage(publicGames);
  } else if (route === '/contact') {
    html = renderContactPage();
  } else if (route === '/admin') {
    const session = await getAdminSession();
    if (session) await refreshAdminData();
    html = renderAdminPage({
      session,
      projects: adminProjects,
      games: adminGames,
      messages: adminMessages,
      ...adminState,
    });
  } else {
    html = renderHomePage(publicProjects, publicGames);
  }

  appRoot.innerHTML = html;
  bindPageEvents(route);
}

const router = new Router(renderRoute);
refreshPublicData().finally(() => {
  router.start();
});
