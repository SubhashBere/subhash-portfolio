import { isSupabaseConfigured, supabase } from '../services/supabase.js';
import { PROJECTS, GAMES } from '../data/siteData.js';
import { DEFAULT_SETTINGS } from '../services/portfolio.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function renderAdminPage({
  session = null,
  projects = PROJECTS,
  games = GAMES,
  experiences = [],
  skills = [],
  mediaFiles = [],
  messages = [],
  settings = DEFAULT_SETTINGS,
  activeTab = 'overview',
  editingProject = null,
  editingGame = null,
  editingExperience = null,
  showProjectForm = false,
  showGameForm = false,
  showExperienceForm = false,
  statusMessage = '',
} = {}) {
  if (!isSupabaseConfigured) {
    return `
      <main class="inner-page admin-shell">
        <div class="inner-container" style="max-width:780px; padding:4rem 1.25rem;">
          <div class="admin-panel-card">
            <p class="eyebrow">Portfolio Studio &middot; Private CMS</p>
            <h1 class="sub-h2">Admin Dashboard</h1>
            <div class="admin-callout">
              <strong>Supabase is not connected yet.</strong>
              <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to enable owner sign-in and live cloud CMS.</p>
            </div>
            <a href="#/" class="btn-dark-pill">&larr; Return to Portfolio</a>
          </div>
        </div>
      </main>
    `;
  }

  if (!session) {
    return `
      <main class="inner-page admin-shell">
        <div class="inner-container" style="max-width:460px; padding:5rem 1.25rem;">
          <div class="admin-panel-card">
            <p class="eyebrow">Protected Route</p>
            <h1 class="sub-h2">Owner Sign In</h1>
            <form id="admin-login-form" class="contact-glass-form" style="padding:0; border:none; background:none;">
              <label>Email <input type="email" name="email" required placeholder="owner@domain.com" /></label>
              <label>Password <input type="password" name="password" required placeholder="••••••••" /></label>
              <button type="submit" class="btn-dark-pill">Sign In &rarr;</button>
              <p id="admin-auth-status" class="form-status" role="status"></p>
            </form>
          </div>
        </div>
      </main>
    `;
  }

  const tabs = [
    ['overview', 'Overview'],
    ['projects', `Projects (${projects.length})`],
    ['games', `Games (${games.length})`],
    ['media', `Media (${mediaFiles.length})`],
    ['experience', `Experience (${experiences.length})`],
    ['skills', `Skills (${skills.length})`],
    ['resume', 'Resume PDF'],
    ['settings', 'Site Settings'],
    ['messages', `Messages (${messages.length})`],
  ];

  return `
    <main class="inner-page admin-shell">
      <div class="inner-container admin-layout">
        <aside class="admin-sidebar">
          <div class="eyebrow">Portfolio Studio</div>
          <nav class="admin-nav">
            ${tabs
              .map(
                ([id, label]) =>
                  `<button type="button" data-admin-tab="${id}" class="${activeTab === id ? 'is-active' : ''}">${label}</button>`
              )
              .join('')}
            <button type="button" id="admin-signout" style="margin-top:0.75rem; color:#b42318;">Sign Out</button>
          </nav>
        </aside>
        <section class="admin-main-area">
          ${statusMessage ? `<div class="admin-toast" role="status">${esc(statusMessage)}</div>` : ''}
          ${renderAdminTab({
            activeTab,
            projects,
            games,
            experiences,
            skills,
            mediaFiles,
            messages,
            settings,
            editingProject,
            editingGame,
            editingExperience,
            showProjectForm,
            showGameForm,
            showExperienceForm,
          })}
        </section>
      </div>
    </main>
  `;
}

function renderProjectForm(project) {
  const isEdit = Boolean(project);
  const p = project || {
    title: '', slug: '', subtitle: '', category: 'ar', badge: 'AR Experience',
    summary: '', full_description: '', role: '', duration: '', status: 'Completed',
    challenges: '', implementation: '', tags: [], link_url: '', github_url: '',
    demo_url: '', video_url: '', image_url: '', sort_order: 0, featured: false, published: true,
  };

  return `
    <form id="admin-project-form" class="admin-form-card" data-edit-id="${isEdit ? esc(p.id) : ''}">
      <div class="admin-form-head">
        <h3>${isEdit ? 'Edit Project / Case Study' : 'Add New Project'}</h3>
        <button type="button" class="btn-light-pill" id="cancel-project-form">Cancel</button>
      </div>
      <div class="admin-form-grid">
        <label>Project Title *<input type="text" name="title" required maxlength="120" value="${esc(p.title)}" /></label>
        <label>URL Slug (auto if blank)<input type="text" name="slug" value="${esc(p.slug)}" placeholder="glimmora-diamond-ar" /></label>
        <label>Short Subtitle<input type="text" name="subtitle" maxlength="160" value="${esc(p.subtitle)}" /></label>
        <label>Category *
          <select name="category">
            ${['ar', 'vr', 'phygital', 'webxr', 'games', 'cv', 'other']
              .map((c) => `<option value="${c}" ${p.category === c ? 'selected' : ''}>${c.toUpperCase()}</option>`)
              .join('')}
          </select>
        </label>
        <label>Card Badge<input type="text" name="badge" maxlength="80" value="${esc(p.badge)}" placeholder="AR Experience" /></label>
        <label>Status<input type="text" name="status" value="${esc(p.status || 'Completed')}" placeholder="Completed / Prototype" /></label>
        <label>Role<input type="text" name="role" value="${esc(p.role)}" placeholder="XR Software Engineer" /></label>
        <label>Duration<input type="text" name="duration" value="${esc(p.duration)}" placeholder="e.g. 4 months" /></label>
        <label class="span-2">Short Summary (Card) *<textarea name="summary" required maxlength="500">${esc(p.summary || p.description || '')}</textarea></label>
        <label class="span-2">Full Overview (Case Study)<textarea name="full_description">${esc(p.full_description)}</textarea></label>
        <label class="span-2">Technical Implementation<textarea name="implementation">${esc(p.implementation)}</textarea></label>
        <label class="span-2">Challenges &amp; Solutions<textarea name="challenges">${esc(p.challenges)}</textarea></label>
        <label>Technologies (comma-separated)<input type="text" name="tags" value="${esc((p.tags || []).join(', '))}" /></label>
        <label>YouTube / Vimeo Demo URL<input type="url" name="video_url" value="${esc(p.video_url)}" placeholder="https://youtube.com/watch?v=..." /></label>
        <label>Live Demo URL<input type="url" name="demo_url" value="${esc(p.demo_url)}" placeholder="https://..." /></label>
        <label>GitHub Source URL<input type="url" name="github_url" value="${esc(p.github_url)}" placeholder="https://github.com/..." /></label>
        <label>Cover Image URL<input type="text" name="image_url" value="${esc(p.image_url)}" /></label>
        <label>Or Upload Cover Image<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        <label>Sort Order<input type="number" name="sort_order" min="0" value="${esc(p.sort_order ?? 0)}" /></label>
        <div class="admin-checkbox-row">
          <label class="chk"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''} /> Featured</label>
          <label class="chk"><input type="checkbox" name="published" ${p.published !== false ? 'checked' : ''} /> Published</label>
        </div>
      </div>
      <div class="admin-form-actions">
        <button type="submit" class="btn-dark-pill" id="save-project-btn">${isEdit ? 'Save Changes' : 'Create Project'}</button>
        <span id="project-form-status" class="form-status"></span>
      </div>
    </form>
  `;
}

function renderGameForm(game) {
  const isEdit = Boolean(game);
  const g = game || {
    title: '', slug: '', category: 'Hand Tracking · HTML5', status: 'Play Live',
    embed_type: 'iframe', platforms: ['Desktop'], input_methods: ['Mouse', 'Touch'],
    requires_webcam: false, privacy_note: '', instructions: '', game_url: '', image_url: '',
    sort_order: 0, published: true,
  };

  return `
    <form id="admin-game-form" class="admin-form-card" data-edit-id="${isEdit ? esc(g.id) : ''}">
      <div class="admin-form-head">
        <h3>${isEdit ? 'Edit Game' : 'Add New Game'}</h3>
        <button type="button" class="btn-light-pill" id="cancel-game-form">Cancel</button>
      </div>
      <div class="admin-form-grid">
        <label>Game Title *<input type="text" name="title" required maxlength="120" value="${esc(g.title)}" /></label>
        <label>Slug *<input type="text" name="slug" required maxlength="80" value="${esc(g.slug)}" /></label>
        <label>Category<input type="text" name="category" value="${esc(g.category)}" /></label>
        <label>Status Label<input type="text" name="status" value="${esc(g.status)}" /></label>
        <label>Embed Type
          <select name="embed_type">
            <option value="iframe" ${g.embed_type === 'iframe' ? 'selected' : ''}>HTML5 / Iframe</option>
            <option value="unity_webgl" ${g.embed_type === 'unity_webgl' ? 'selected' : ''}>Unity WebGL</option>
          </select>
        </label>
        <label>Platforms (comma-separated)<input type="text" name="platforms" value="${esc((g.platforms || []).join(', '))}" /></label>
        <label class="span-2">Playable Game URL (HTML5 / Hosted Unity WebGL)<input type="text" name="game_url" value="${esc(g.game_url || g.url || '')}" /></label>
        <label>Input Methods (comma-separated)<input type="text" name="input_methods" value="${esc((g.input_methods || []).join(', '))}" /></label>
        <label>Sort Order<input type="number" name="sort_order" min="0" value="${esc(g.sort_order ?? 0)}" /></label>
        <label>Thumbnail URL<input type="text" name="image_url" value="${esc(g.image_url || g.image || '')}" /></label>
        <label>Or Upload Thumbnail<input type="file" name="thumb_file" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        <label class="span-2">Instructions / Controls<textarea name="instructions">${esc(g.instructions)}</textarea></label>
        <label class="span-2">Webcam Privacy Note<input type="text" name="privacy_note" value="${esc(g.privacy_note)}" /></label>
        <div class="admin-checkbox-row span-2">
          <label class="chk"><input type="checkbox" name="requires_webcam" ${g.requires_webcam ? 'checked' : ''} /> Uses Optional Webcam</label>
          <label class="chk"><input type="checkbox" name="published" ${g.published !== false ? 'checked' : ''} /> Published</label>
        </div>
      </div>
      <div class="admin-form-actions">
        <button type="submit" class="btn-dark-pill" id="save-game-btn">${isEdit ? 'Save Game' : 'Create Game'}</button>
        <span id="game-form-status" class="form-status"></span>
      </div>
    </form>
  `;
}

function renderExperienceForm(exp) {
  const isEdit = Boolean(exp);
  const e = exp || { role: '', company: '', location: '', period: '', summary: '', sort_order: 0, published: true };
  return `
    <form id="admin-exp-form" class="admin-form-card" data-edit-id="${isEdit ? esc(e.id) : ''}">
      <div class="admin-form-head">
        <h3>${isEdit ? 'Edit Experience' : 'Add Experience'}</h3>
        <button type="button" class="btn-light-pill" id="cancel-exp-form">Cancel</button>
      </div>
      <div class="admin-form-grid">
        <label>Role / Title *<input type="text" name="role" required value="${esc(e.role)}" /></label>
        <label>Company *<input type="text" name="company" required value="${esc(e.company)}" /></label>
        <label>Period *<input type="text" name="period" required value="${esc(e.period)}" placeholder="Apr 2026 – Aug 2026" /></label>
        <label>Location<input type="text" name="location" value="${esc(e.location)}" placeholder="Pune" /></label>
        <label class="span-2">Summary *<textarea name="summary" required>${esc(e.summary)}</textarea></label>
        <label>Sort Order<input type="number" name="sort_order" min="0" value="${esc(e.sort_order ?? 0)}" /></label>
        <div class="admin-checkbox-row"><label class="chk"><input type="checkbox" name="published" ${e.published !== false ? 'checked' : ''} /> Published</label></div>
      </div>
      <div class="admin-form-actions">
        <button type="submit" class="btn-dark-pill">Save Experience</button>
      </div>
    </form>
  `;
}

function renderAdminTab({
  activeTab, projects, games, experiences, skills, mediaFiles, messages, settings,
  editingProject, editingGame, editingExperience, showProjectForm, showGameForm, showExperienceForm,
}) {
  if (activeTab === 'projects') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div><h2 class="sub-h2" style="margin-bottom:0.2rem;">Projects &amp; Case Studies</h2><p class="dock-sub">Live edits reflect on #/work and #/work/:slug immediately.</p></div>
          <button type="button" class="btn-dark-pill" id="btn-open-add-project">+ Add Project</button>
        </div>
        ${showProjectForm ? renderProjectForm(editingProject) : ''}
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Title</th><th>Category</th><th>Featured</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${projects.map((p) => `
                <tr>
                  <td><strong>${esc(p.title)}</strong><div class="cell-sub">#/work/${esc(p.slug || p.id)}</div></td>
                  <td>${esc(p.badge || p.category)}</td>
                  <td><span class="status-pill ${p.featured ? 'is-gold' : ''}">${p.featured ? 'Featured' : '—'}</span></td>
                  <td><span class="status-pill ${p.published ? 'is-ok' : 'is-draft'}">${p.published ? 'Published' : 'Draft'}</span></td>
                  <td class="actions-cell">
                    <button type="button" class="act-btn" data-edit-project="${esc(p.id)}">Edit</button>
                    <button type="button" class="act-btn" data-toggle-project-pub="${esc(p.id)}" data-current="${p.published ? '1' : '0'}">${p.published ? 'Unpublish' : 'Publish'}</button>
                    <button type="button" class="act-btn is-danger" data-delete-project="${esc(p.id)}">Delete</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (activeTab === 'games') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div><h2 class="sub-h2" style="margin-bottom:0.2rem;">Playground / Games</h2><p class="dock-sub">Manage HTML5 and Unity WebGL experiences.</p></div>
          <button type="button" class="btn-dark-pill" id="btn-open-add-game">+ Add Game</button>
        </div>
        ${showGameForm ? renderGameForm(editingGame) : ''}
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Game</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${games.map((g) => `
                <tr>
                  <td><strong>${esc(g.title)}</strong><div class="cell-sub">${esc(g.category)}</div></td>
                  <td>${esc(g.embed_type || 'iframe')}</td>
                  <td>${esc(g.status)}</td>
                  <td class="actions-cell">
                    <button type="button" class="act-btn" data-edit-game="${esc(g.id)}">Edit</button>
                    <button type="button" class="act-btn" data-launch-game="${esc(g.id)}">Test</button>
                    <button type="button" class="act-btn is-danger" data-delete-game="${esc(g.id)}">Delete</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (activeTab === 'media') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div><h2 class="sub-h2" style="margin-bottom:0.2rem;">Media Library</h2><p class="dock-sub">Bucket: <code>portfolio-media</code> (images &amp; videos up to 50 MB)</p></div>
        </div>
        <form id="admin-media-upload-form" class="admin-form-card" style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:center;">
          <input type="file" name="media_file" required accept="image/*,video/mp4,video/webm" />
          <select name="folder">
            <option value="projects">projects/</option>
            <option value="games">games/</option>
            <option value="uploads">uploads/</option>
          </select>
          <button type="submit" class="btn-dark-pill">Upload Media</button>
          <span id="media-upload-status" class="form-status"></span>
        </form>
        <div class="media-grid">
          ${mediaFiles.length === 0 ? '<p class="dock-sub">No uploaded files yet.</p>' : mediaFiles.map((f) => `
            <div class="media-tile">
              ${f.mime?.startsWith('video/') ? `<video src="${esc(f.url)}" muted></video>` : `<img src="${esc(f.url)}" alt="${esc(f.name)}" loading="lazy" />`}
              <div class="media-tile-meta">
                <strong title="${esc(f.path)}">${esc(f.name)}</strong>
                <span>${formatBytes(f.size)}</span>
                <div class="actions-cell" style="margin-top:0.35rem;">
                  <button type="button" class="act-btn" data-copy-url="${esc(f.url)}">Copy URL</button>
                  <button type="button" class="act-btn is-danger" data-delete-media="${esc(f.path)}">Delete</button>
                </div>
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  if (activeTab === 'experience') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <h2 class="sub-h2" style="margin-bottom:0;">Experience Timeline</h2>
          <button type="button" class="btn-dark-pill" id="btn-open-add-exp">+ Add Role</button>
        </div>
        ${showExperienceForm ? renderExperienceForm(editingExperience) : ''}
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Role</th><th>Company</th><th>Period</th><th>Actions</th></tr></thead>
            <tbody>
              ${experiences.map((e) => `
                <tr>
                  <td><strong>${esc(e.role)}</strong></td>
                  <td>${esc(e.company)}</td>
                  <td>${esc(e.period)}</td>
                  <td class="actions-cell">
                    <button type="button" class="act-btn" data-edit-exp="${esc(e.id)}">Edit</button>
                    <button type="button" class="act-btn is-danger" data-delete-exp="${esc(e.id)}">Delete</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (activeTab === 'skills') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Skills &amp; Technologies</h2>
        <form id="admin-skill-form" class="admin-form-card" style="display:flex; gap:0.75rem; flex-wrap:wrap; align-items:center;">
          <input type="text" name="category" required placeholder="Category (e.g. XR Development)" />
          <input type="text" name="name" required placeholder="Skill (e.g. Unreal Engine)" />
          <button type="submit" class="btn-dark-pill">+ Add Skill</button>
        </form>
        <div class="table-wrap">
          <table class="admin-table">
            <thead><tr><th>Category</th><th>Skill</th><th>Actions</th></tr></thead>
            <tbody>
              ${skills.map((s) => `
                <tr>
                  <td>${esc(s.category)}</td>
                  <td><strong>${esc(s.name)}</strong></td>
                  <td><button type="button" class="act-btn is-danger" data-delete-skill="${esc(s.id)}">Delete</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  if (activeTab === 'resume') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Resume Manager</h2>
        <p class="dock-sub" style="margin-bottom:1rem;">Active Resume URL: <a href="${esc(settings.resume_url)}" target="_blank" style="text-decoration:underline;">${esc(settings.resume_url)}</a></p>
        <form id="admin-resume-form" class="admin-form-card">
          <label>Upload New CV PDF (max 10 MB)<input type="file" name="resume_file" required accept="application/pdf" /></label>
          <div class="admin-form-actions">
            <button type="submit" class="btn-dark-pill">Upload &amp; Set Active CV</button>
            <span id="resume-upload-status" class="form-status"></span>
          </div>
        </form>
      </div>`;
  }

  if (activeTab === 'settings') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Site Settings &amp; SEO</h2>
        <form id="admin-settings-form" class="admin-form-card">
          <div class="admin-form-grid">
            <label>Hero Line 1<input type="text" name="hero_title_line1" value="${esc(settings.hero_title_line1)}" /></label>
            <label>Hero Line 2<input type="text" name="hero_title_line2" value="${esc(settings.hero_title_line2)}" /></label>
            <label class="span-2">Hero Subtitle / Kicker<input type="text" name="hero_kicker" value="${esc(settings.hero_kicker)}" /></label>
            <label>Availability Badge<input type="text" name="availability" value="${esc(settings.availability)}" /></label>
            <label>Location<input type="text" name="location" value="${esc(settings.location)}" /></label>
            <label>Email<input type="email" name="email" value="${esc(settings.email)}" /></label>
            <label>Phone<input type="text" name="phone" value="${esc(settings.phone)}" /></label>
            <label>GitHub URL<input type="url" name="github_url" value="${esc(settings.github_url)}" /></label>
            <label>LinkedIn URL<input type="url" name="linkedin_url" value="${esc(settings.linkedin_url)}" /></label>
            <label class="span-2">YouTube URL<input type="url" name="youtube_url" value="${esc(settings.youtube_url)}" /></label>
            <label class="span-2">SEO Title<input type="text" name="seo_title" value="${esc(settings.seo_title)}" /></label>
            <label class="span-2">SEO Meta Description<textarea name="seo_description">${esc(settings.seo_description)}</textarea></label>
          </div>
          <div class="admin-form-actions">
            <button type="submit" class="btn-dark-pill">Save Site Settings</button>
          </div>
        </form>
      </div>`;
  }

  if (activeTab === 'messages') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Contact Messages</h2>
        ${messages.length === 0 ? '<p class="dock-sub">No messages yet.</p>' : `
          <div class="table-wrap">
            <table class="admin-table">
              <thead><tr><th>From</th><th>Message</th><th>Received</th><th>Actions</th></tr></thead>
              <tbody>
                ${messages.map((m) => `
                  <tr>
                    <td><strong>${esc(m.name)}</strong><div class="cell-sub">${esc(m.email)}</div></td>
                    <td style="max-width:360px; white-space:pre-wrap;">${esc(m.message)}</td>
                    <td class="cell-sub">${m.created_at ? esc(new Date(m.created_at).toLocaleDateString()) : '—'}</td>
                    <td><button type="button" class="act-btn is-danger" data-delete-message="${esc(m.id)}">Delete</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>`}
      </div>`;
  }

  return `
    <div class="admin-panel-card">
      <div class="admin-header-bar">
        <h2 class="sub-h2" style="margin-bottom:0;">Overview</h2>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" class="btn-dark-pill" data-admin-quick="add-project">+ Add Project</button>
          <button type="button" class="btn-light-pill" data-admin-quick="add-game">+ Add Game</button>
        </div>
      </div>
      <div class="admin-stats-grid">
        <div class="admin-stat"><span>Projects</span><strong>${projects.length}</strong></div>
        <div class="admin-stat"><span>Games</span><strong>${games.length}</strong></div>
        <div class="admin-stat"><span>Media Files</span><strong>${mediaFiles.length}</strong></div>
        <div class="admin-stat"><span>Messages</span><strong>${messages.length}</strong></div>
      </div>
    </div>`;
}

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}
