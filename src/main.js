import './styles/app.css';
import { Router } from './core/Router.js';
import { PROJECTS, GAMES, EXPERIENCES, SKILLS } from './data/siteData.js';
import {
  DEFAULT_SETTINGS,
  slugify,
  fetchPublishedProjects,
  fetchProjectMedia,
  fetchPublishedGames,
  fetchPublishedExperiences,
  fetchPublishedSkills,
  groupSkillsByCategory,
  fetchSiteSettings,
  fetchAllProjectsForAdmin,
  fetchAllGamesForAdmin,
  fetchAllExperiencesForAdmin,
  fetchAllSkillsForAdmin,
  fetchContactMessagesForAdmin,
  listStorageFiles,
  deleteStorageFile,
  submitContactMessage,
  uploadPortfolioMedia,
} from './services/portfolio.js';
import { supabase } from './services/supabase.js';
import {
  renderHomePage,
  renderWorkPage,
  renderProjectDetailPage,
  renderAboutPage,
  renderExpertisePage,
  renderArcadePage,
  renderGameDetailPage,
  renderContactPage,
} from './pages/Pages.js';
import { renderAdminPage, getAdminSession } from './admin/AdminApp.js';
import { mountWeb3HeroScene } from './components/Web3HeroScene.js';
import { initHomeScrollChoreography } from './components/ScrollPortraitStage.js';
import { initGlobalVelocityFX, triggerRouteFlash } from './components/MotionBlurFX.js';
import {
  runCalibrationPreloader,
  bindMagneticButtons,
  bindSpotlightCards,
  initCommandPalette,
} from './components/Web3Chrome.js';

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
let publicExperiences = EXPERIENCES;
let publicSkills = SKILLS;
let siteSettings = DEFAULT_SETTINGS;

let adminProjects = PROJECTS;
let adminGames = GAMES;
let adminExperiences = [];
let adminSkills = [];
let adminMedia = [];
let adminMessages = [];

let adminState = {
  activeTab: 'overview',
  editingProject: null,
  editingGame: null,
  editingExperience: null,
  showProjectForm: false,
  showGameForm: false,
  showExperienceForm: false,
  statusMessage: '',
};

let disposeHero3D = null;
let disposeScrollFX = null;
let currentRoute = null;
let deferredInitTimer = null;

function updatePageSeo(title, description) {
  if (title) document.title = title;
  if (description) {
    let meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description);
  }
}

function setActiveNav(route) {
  if (topNav) topNav.classList.toggle('is-solid', route !== '/');
  document.querySelectorAll('.nav-links a').forEach((link) => {
    const href = link.getAttribute('href').replace(/^#/, '');
    const active =
      href === route ||
      (route === '/' && href === '/work') ||
      (route.startsWith('/work/') && href === '/work') ||
      ((route.startsWith('/play') || route.startsWith('/arcade')) && href === '/arcade');
    link.classList.toggle('is-active', active);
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
    if (modalFrame) { modalFrame.src = 'about:blank'; modalFrame.hidden = true; }
    if (modalDesc) { modalDesc.hidden = false; modalDesc.textContent = game.note || game.instructions; }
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
  const [projRes, gameRes, exps, skillRows, settings] = await Promise.all([
    fetchPublishedProjects(),
    fetchPublishedGames(),
    fetchPublishedExperiences(),
    fetchPublishedSkills(),
    fetchSiteSettings(),
  ]);
  if (projRes.projects.length > 0) publicProjects = projRes.projects;
  if (gameRes.games.length > 0) publicGames = gameRes.games;
  publicExperiences = exps;
  publicSkills = groupSkillsByCategory(skillRows);
  siteSettings = settings;
}

async function refreshAdminData() {
  const [p, g, e, s, m, msgs, settings] = await Promise.all([
    fetchAllProjectsForAdmin(),
    fetchAllGamesForAdmin(),
    fetchAllExperiencesForAdmin(),
    fetchAllSkillsForAdmin(),
    listStorageFiles('portfolio-media'),
    fetchContactMessagesForAdmin(),
    fetchSiteSettings(),
  ]);
  adminProjects = p;
  adminGames = g;
  adminExperiences = e;
  adminSkills = s;
  adminMedia = m;
  adminMessages = msgs;
  siteSettings = settings;
  await refreshPublicData();
}

function setToast(msg) {
  adminState.statusMessage = msg;
}

function bindPageEvents(route) {
  if (route === '/') {
    // Defer heavy WebGL shader compile & ScrollTrigger pin off the interaction paint frame (fixes 305ms INP)
    deferredInitTimer = setTimeout(() => {
      deferredInitTimer = null;
      const hero = document.getElementById('w3-hero');
      if (hero && currentRoute === '/') {
        disposeHero3D = mountWeb3HeroScene(hero);
      }
      if (currentRoute === '/') {
        disposeScrollFX = initHomeScrollChoreography();
      }
    }, 0);
  }

  bindMagneticButtons(appRoot);
  bindSpotlightCards(appRoot);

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
        const { openLevelCompleteGame } = await import('./components/LevelComplete3D.js');
        openLevelCompleteGame({ senderName: name });
      } catch (err) {
        if (status) status.textContent = err.message || 'Could not send message.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (route.startsWith('/admin')) bindAdminEvents();
}

function bindAdminEvents() {
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm && supabase) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('admin-auth-status');
      const fd = new FormData(loginForm);
      const { error } = await supabase.auth.signInWithPassword({ email: fd.get('email'), password: fd.get('password') });
      if (error) { if (status) status.textContent = error.message; }
      else { setToast('Signed in successfully.'); renderRoute('/admin'); }
    });
  }

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      adminState.activeTab = btn.dataset.adminTab;
      adminState.showProjectForm = false;
      adminState.showGameForm = false;
      adminState.showExperienceForm = false;
      adminState.statusMessage = '';
      renderRoute('/admin');
    });
  });

  document.querySelectorAll('[data-admin-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.adminQuick === 'add-project') {
        adminState.activeTab = 'projects'; adminState.showProjectForm = true; adminState.editingProject = null;
      } else {
        adminState.activeTab = 'games'; adminState.showGameForm = true; adminState.editingGame = null;
      }
      renderRoute('/admin');
    });
  });

  document.getElementById('admin-signout')?.addEventListener('click', async () => {
    await supabase.auth.signOut();
    adminState.statusMessage = '';
    renderRoute('/admin');
  });

  // Projects CRUD
  document.getElementById('btn-open-add-project')?.addEventListener('click', () => {
    adminState.showProjectForm = true; adminState.editingProject = null; renderRoute('/admin');
  });
  document.getElementById('cancel-project-form')?.addEventListener('click', () => {
    adminState.showProjectForm = false; adminState.editingProject = null; renderRoute('/admin');
  });
  document.querySelectorAll('[data-edit-project]').forEach((b) => b.addEventListener('click', () => {
    adminState.editingProject = adminProjects.find((p) => p.id === b.dataset.editProject) || null;
    adminState.showProjectForm = true; renderRoute('/admin');
  }));
  document.querySelectorAll('[data-toggle-project-pub]').forEach((b) => b.addEventListener('click', async () => {
    const next = b.dataset.current !== '1';
    const { error } = await supabase.from('projects').update({ published: next }).eq('id', b.dataset.toggleProjectPub);
    setToast(error ? error.message : next ? 'Project published.' : 'Moved to draft.');
    await refreshAdminData(); renderRoute('/admin');
  }));
  document.querySelectorAll('[data-delete-project]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this project permanently?')) return;
    const { error } = await supabase.from('projects').delete().eq('id', b.dataset.deleteProject);
    setToast(error ? error.message : 'Project deleted.');
    await refreshAdminData(); renderRoute('/admin');
  }));

  document.getElementById('admin-project-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const status = document.getElementById('project-form-status');
    const saveBtn = document.getElementById('save-project-btn');
    saveBtn.disabled = true;
    try {
      const fd = new FormData(form);
      let imageUrl = String(fd.get('image_url') || '').trim() || null;
      const file = fd.get('cover_file');
      if (file && file.size > 0) {
        if (status) status.textContent = 'Uploading image...';
        imageUrl = (await uploadPortfolioMedia(file, 'projects')).url;
      }
      const title = String(fd.get('title') || '').trim();
      const payload = {
        title,
        slug: slugify(fd.get('slug') || title),
        subtitle: String(fd.get('subtitle') || '').trim(),
        category: String(fd.get('category') || 'ar'),
        badge: String(fd.get('badge') || '').trim(),
        status: String(fd.get('status') || 'Completed').trim(),
        role: String(fd.get('role') || '').trim(),
        duration: String(fd.get('duration') || '').trim(),
        summary: String(fd.get('summary') || '').trim(),
        full_description: String(fd.get('full_description') || '').trim(),
        implementation: String(fd.get('implementation') || '').trim(),
        challenges: String(fd.get('challenges') || '').trim(),
        tags: String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean),
        video_url: String(fd.get('video_url') || '').trim() || null,
        demo_url: String(fd.get('demo_url') || '').trim() || null,
        github_url: String(fd.get('github_url') || '').trim() || null,
        image_url: imageUrl,
        sort_order: Number(fd.get('sort_order') || 0),
        featured: fd.get('featured') === 'on',
        published: fd.get('published') === 'on',
      };
      const editId = form.dataset.editId;
      const { error } = editId
        ? await supabase.from('projects').update(payload).eq('id', editId)
        : await supabase.from('projects').insert(payload);
      if (error) throw error;
      adminState.showProjectForm = false; adminState.editingProject = null;
      setToast(editId ? 'Project updated!' : 'Project created!');
      await refreshAdminData(); renderRoute('/admin');
    } catch (err) {
      if (status) status.textContent = err.message;
      saveBtn.disabled = false;
    }
  });

  // Games CRUD
  document.getElementById('btn-open-add-game')?.addEventListener('click', () => {
    adminState.showGameForm = true; adminState.editingGame = null; renderRoute('/admin');
  });
  document.getElementById('cancel-game-form')?.addEventListener('click', () => {
    adminState.showGameForm = false; adminState.editingGame = null; renderRoute('/admin');
  });
  document.querySelectorAll('[data-edit-game]').forEach((b) => b.addEventListener('click', () => {
    adminState.editingGame = adminGames.find((g) => g.id === b.dataset.editGame) || null;
    adminState.showGameForm = true; renderRoute('/admin');
  }));
  document.querySelectorAll('[data-delete-game]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this game permanently?')) return;
    const { error } = await supabase.from('games').delete().eq('id', b.dataset.deleteGame);
    setToast(error ? error.message : 'Game deleted.');
    await refreshAdminData(); renderRoute('/admin');
  }));

  document.getElementById('admin-game-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const status = document.getElementById('game-form-status');
    const saveBtn = document.getElementById('save-game-btn');
    saveBtn.disabled = true;
    try {
      const fd = new FormData(form);
      let imageUrl = String(fd.get('image_url') || '').trim() || null;
      const file = fd.get('thumb_file');
      if (file && file.size > 0) imageUrl = (await uploadPortfolioMedia(file, 'games')).url;
      const payload = {
        title: String(fd.get('title') || '').trim(),
        slug: slugify(fd.get('slug') || fd.get('title')),
        category: String(fd.get('category') || '').trim(),
        status: String(fd.get('status') || 'Play Live').trim(),
        embed_type: String(fd.get('embed_type') || 'iframe'),
        platforms: String(fd.get('platforms') || '').split(',').map((t) => t.trim()).filter(Boolean),
        input_methods: String(fd.get('input_methods') || '').split(',').map((t) => t.trim()).filter(Boolean),
        game_url: String(fd.get('game_url') || '').trim() || null,
        image_url: imageUrl,
        instructions: String(fd.get('instructions') || '').trim(),
        privacy_note: String(fd.get('privacy_note') || '').trim(),
        requires_webcam: fd.get('requires_webcam') === 'on',
        sort_order: Number(fd.get('sort_order') || 0),
        published: fd.get('published') === 'on',
      };
      const editId = form.dataset.editId;
      const { error } = editId
        ? await supabase.from('games').update(payload).eq('id', editId)
        : await supabase.from('games').insert(payload);
      if (error) throw error;
      adminState.showGameForm = false; adminState.editingGame = null;
      setToast(editId ? 'Game updated!' : 'Game added!');
      await refreshAdminData(); renderRoute('/admin');
    } catch (err) {
      if (status) status.textContent = err.message;
      saveBtn.disabled = false;
    }
  });

  // Media Library
  document.getElementById('admin-media-upload-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('media-upload-status');
    const fd = new FormData(e.currentTarget);
    const file = fd.get('media_file');
    if (!file || file.size === 0) return;
    if (status) status.textContent = 'Uploading...';
    try {
      await uploadPortfolioMedia(file, String(fd.get('folder') || 'uploads'));
      setToast('Media uploaded!');
      await refreshAdminData(); renderRoute('/admin');
    } catch (err) {
      if (status) status.textContent = err.message;
    }
  });
  document.querySelectorAll('[data-copy-url]').forEach((b) => b.addEventListener('click', () => {
    navigator.clipboard?.writeText(b.dataset.copyUrl);
    b.textContent = 'Copied!';
    setTimeout(() => { b.textContent = 'Copy URL'; }, 1200);
  }));
  document.querySelectorAll('[data-delete-media]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this media file permanently?')) return;
    try {
      await deleteStorageFile(b.dataset.deleteMedia);
      setToast('File deleted.');
      await refreshAdminData(); renderRoute('/admin');
    } catch (err) { setToast(err.message); renderRoute('/admin'); }
  }));

  // Experience CRUD
  document.getElementById('btn-open-add-exp')?.addEventListener('click', () => {
    adminState.showExperienceForm = true; adminState.editingExperience = null; renderRoute('/admin');
  });
  document.getElementById('cancel-exp-form')?.addEventListener('click', () => {
    adminState.showExperienceForm = false; adminState.editingExperience = null; renderRoute('/admin');
  });
  document.querySelectorAll('[data-edit-exp]').forEach((b) => b.addEventListener('click', () => {
    adminState.editingExperience = adminExperiences.find((x) => x.id === b.dataset.editExp) || null;
    adminState.showExperienceForm = true; renderRoute('/admin');
  }));
  document.querySelectorAll('[data-delete-exp]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this experience entry?')) return;
    await supabase.from('experiences').delete().eq('id', b.dataset.deleteExp);
    setToast('Experience deleted.');
    await refreshAdminData(); renderRoute('/admin');
  }));
  document.getElementById('admin-exp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      role: String(fd.get('role') || '').trim(),
      company: String(fd.get('company') || '').trim(),
      location: String(fd.get('location') || '').trim(),
      period: String(fd.get('period') || '').trim(),
      summary: String(fd.get('summary') || '').trim(),
      sort_order: Number(fd.get('sort_order') || 0),
      published: fd.get('published') === 'on',
    };
    const editId = form.dataset.editId;
    const { error } = editId
      ? await supabase.from('experiences').update(payload).eq('id', editId)
      : await supabase.from('experiences').insert(payload);
    setToast(error ? error.message : 'Experience saved.');
    adminState.showExperienceForm = false; adminState.editingExperience = null;
    await refreshAdminData(); renderRoute('/admin');
  });

  // Skills CRUD
  document.getElementById('admin-skill-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from('portfolio_skills').insert({
      category: String(fd.get('category') || '').trim(),
      name: String(fd.get('name') || '').trim(),
      sort_order: adminSkills.length + 1,
      published: true,
    });
    setToast(error ? error.message : 'Skill added.');
    await refreshAdminData(); renderRoute('/admin');
  });
  document.querySelectorAll('[data-delete-skill]').forEach((b) => b.addEventListener('click', async () => {
    await supabase.from('portfolio_skills').delete().eq('id', b.dataset.deleteSkill);
    setToast('Skill deleted.');
    await refreshAdminData(); renderRoute('/admin');
  }));

  // Resume Upload
  document.getElementById('admin-resume-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('resume-upload-status');
    const fd = new FormData(e.currentTarget);
    const file = fd.get('resume_file');
    if (!file || file.size === 0) return;
    if (status) status.textContent = 'Uploading PDF...';
    try {
      const { url } = await uploadPortfolioMedia(file, 'cv', 'portfolio-documents');
      const { error } = await supabase.from('portfolio_settings').upsert({ id: 'default', resume_url: url, updated_at: new Date().toISOString() });
      if (error) throw error;
      setToast('Active Resume PDF updated!');
      await refreshAdminData(); renderRoute('/admin');
    } catch (err) {
      if (status) status.textContent = err.message;
    }
  });

  // Site Settings
  document.getElementById('admin-settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      id: 'default',
      hero_title_line1: String(fd.get('hero_title_line1') || '').trim(),
      hero_title_line2: String(fd.get('hero_title_line2') || '').trim(),
      hero_kicker: String(fd.get('hero_kicker') || '').trim(),
      availability: String(fd.get('availability') || '').trim(),
      location: String(fd.get('location') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      github_url: String(fd.get('github_url') || '').trim(),
      linkedin_url: String(fd.get('linkedin_url') || '').trim(),
      youtube_url: String(fd.get('youtube_url') || '').trim(),
      seo_title: String(fd.get('seo_title') || '').trim(),
      seo_description: String(fd.get('seo_description') || '').trim(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('portfolio_settings').upsert(payload);
    setToast(error ? error.message : 'Site settings saved!');
    await refreshAdminData(); renderRoute('/admin');
  });

  // Messages delete
  document.querySelectorAll('[data-delete-message]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Delete this contact message?')) return;
    await supabase.from('contact_messages').delete().eq('id', b.dataset.deleteMessage);
    setToast('Message deleted.');
    await refreshAdminData(); renderRoute('/admin');
  }));
}

async function renderRoute(route) {
  // Fast path: clicking active nav brand (#/) or same route just scrolls to top (sub-10ms INP)
  if (route === currentRoute && !route.startsWith('/admin')) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (deferredInitTimer) { clearTimeout(deferredInitTimer); deferredInitTimer = null; }
  if (disposeHero3D) { disposeHero3D(); disposeHero3D = null; }
  if (disposeScrollFX) { disposeScrollFX(); disposeScrollFX = null; }
  currentRoute = route;
  document.body.dataset.mode = route.startsWith('/admin') ? 'admin' : 'public';
  window.scrollTo(0, 0);
  setActiveNav(route);

  let html = '';
  if (route.startsWith('/work/')) {
    const slug = route.replace('/work/', '').trim();
    const proj = publicProjects.find((p) => p.slug === slug || p.id === slug);
    const media = proj ? await fetchProjectMedia(proj.id) : [];
    updatePageSeo(proj ? `${proj.seo_title || proj.title} — Subhash Bere` : 'Project — Subhash Bere', proj?.seo_description || proj?.description);
    html = renderProjectDetailPage(proj, media, publicProjects);
  } else if (route === '/work') {
    updatePageSeo('Work — Subhash Bere', siteSettings.seo_description);
    html = renderWorkPage(publicProjects);
  } else if (route.startsWith('/play/')) {
    const slug = route.replace('/play/', '').trim();
    const game = publicGames.find((g) => g.slug === slug || g.id === slug);
    updatePageSeo(game ? `${game.title} — Playground · Subhash Bere` : 'Playground — Subhash Bere', game?.instructions);
    html = renderGameDetailPage(game);
  } else if (route === '/arcade' || route === '/play') {
    updatePageSeo('Playstation / Playground — Subhash Bere', 'Playable hand-tracking and WebGL experiences.');
    html = renderArcadePage(publicGames);
  } else if (route === '/about') {
    updatePageSeo('About — Subhash Bere', siteSettings.seo_description);
    html = renderAboutPage(publicExperiences, siteSettings);
  } else if (route === '/expertise') {
    updatePageSeo('Expertise — Subhash Bere', siteSettings.seo_description);
    html = renderExpertisePage(publicSkills);
  } else if (route === '/contact') {
    updatePageSeo('Contact — Subhash Bere', siteSettings.seo_description);
    html = renderContactPage(siteSettings);
  } else if (route.startsWith('/admin')) {
    const sub = route.replace(/^\/admin\/?/, '');
    if (sub && ['projects', 'games', 'media', 'experience', 'skills', 'resume', 'settings', 'messages'].includes(sub)) {
      adminState.activeTab = sub;
    }
    const session = await getAdminSession();
    if (session) await refreshAdminData();
    updatePageSeo('Admin Studio — Subhash Bere');
    html = renderAdminPage({
      session,
      projects: adminProjects,
      games: adminGames,
      experiences: adminExperiences,
      skills: adminSkills,
      mediaFiles: adminMedia,
      messages: adminMessages,
      settings: siteSettings,
      ...adminState,
    });
  } else {
    updatePageSeo(siteSettings.seo_title, siteSettings.seo_description);
    html = renderHomePage(publicProjects, publicGames, siteSettings);
  }

  appRoot.innerHTML = html;
  if (route !== '/') triggerRouteFlash();
  bindPageEvents(route);
}

// Prevent default hash re-dispatch cost when clicking brand logo while already on #/
document.querySelector('.nav-brand')?.addEventListener('click', (e) => {
  if (currentRoute === '/') {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

runCalibrationPreloader();
initGlobalVelocityFX();
initCommandPalette({
  getItems: () => [
    { label: 'Home // XR Portal', href: '#/', group: 'Route' },
    { label: 'Work // Archive', href: '#/work', group: 'Route' },
    { label: 'Playstation // Lab', href: '#/arcade', group: 'Route' },
    { label: 'About // Dossier', href: '#/about', group: 'Route' },
    { label: 'Expertise // Matrix', href: '#/expertise', group: 'Route' },
    { label: 'Contact // Transmit', href: '#/contact', group: 'Route' },
    { label: 'Admin Studio CMS', href: '#/admin', group: 'Private' },
    { label: 'Download Resume (PDF)', href: siteSettings.resume_url || './files/subhash-bere-resume.pdf', group: 'File', external: true },
    ...publicProjects.map((p) => ({ label: p.title, href: `#/work/${p.slug || p.id}`, group: 'Project' })),
    ...publicGames.map((g) => ({ label: g.title, href: `#/play/${g.slug || g.id}`, group: 'Game' })),
  ],
});

const router = new Router(renderRoute);
refreshPublicData().finally(() => router.start());
