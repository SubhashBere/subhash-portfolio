import { isSupabaseConfigured, supabase } from '../services/supabase.js';
import { PROJECTS, GAMES } from '../data/siteData.js';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderAdminPage({
  session = null,
  projects = PROJECTS,
  games = GAMES,
  messages = [],
  activeTab = 'overview',
  editingProject = null,
  editingGame = null,
  showProjectForm = false,
  showGameForm = false,
  statusMessage = '',
} = {}) {
  if (!isSupabaseConfigured) {
    return `
      <main class="inner-page admin-shell">
        <div class="inner-container" style="max-width:780px; padding:4rem 1.25rem;">
          <div class="admin-panel-card">
            <p class="eyebrow">Phase 06 &middot; Private CMS Workspace</p>
            <h1 style="font-family:var(--font-display); font-size:2.6rem; font-weight:400; margin-bottom:0.75rem;">
              Admin Dashboard
            </h1>
            <div class="admin-callout">
              <strong>Supabase is not connected yet.</strong>
              <p>Create a free Supabase project, run <code>supabase/schema.sql</code>, and set <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to enable owner sign-in and live cloud CRUD without redeploying.</p>
            </div>
            <div class="admin-stats-grid">
              <div class="admin-stat"><span>Snapshot Projects</span><strong>${projects.length}</strong></div>
              <div class="admin-stat"><span>Featured on Home</span><strong>${projects.filter((p) => p.featured).length}</strong></div>
              <div class="admin-stat"><span>Arcade Games</span><strong>${games.length}</strong></div>
              <div class="admin-stat"><span>Auth Mode</span><strong>Setup Pending</strong></div>
            </div>
            <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:1.5rem;">
              <a href="#/" class="btn-dark-pill">&larr; Return to Portfolio</a>
              <a href="#/work" class="btn-light-pill">View Projects</a>
            </div>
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
            <h1 style="font-family:var(--font-display); font-size:2.3rem; font-weight:400; margin-bottom:1.25rem;">Owner Sign In</h1>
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

  return `
    <main class="inner-page admin-shell">
      <div class="inner-container admin-layout">
        <aside class="admin-sidebar">
          <div class="eyebrow">Admin CMS</div>
          <nav class="admin-nav">
            <button type="button" data-admin-tab="overview" class="${activeTab === 'overview' ? 'is-active' : ''}">Overview</button>
            <button type="button" data-admin-tab="projects" class="${activeTab === 'projects' ? 'is-active' : ''}">Projects (${projects.length})</button>
            <button type="button" data-admin-tab="games" class="${activeTab === 'games' ? 'is-active' : ''}">Games (${games.length})</button>
            <button type="button" data-admin-tab="messages" class="${activeTab === 'messages' ? 'is-active' : ''}">Messages (${messages.length})</button>
            <button type="button" id="admin-signout">Sign Out</button>
          </nav>
        </aside>
        <section class="admin-main-area">
          ${statusMessage ? `<div class="admin-toast" role="status">${esc(statusMessage)}</div>` : ''}
          ${renderAdminTab({ activeTab, projects, games, messages, editingProject, editingGame, showProjectForm, showGameForm })}
        </section>
      </div>
    </main>
  `;
}

function renderProjectForm(project) {
  const isEdit = Boolean(project);
  const p = project || {
    title: '',
    subtitle: '',
    category: 'ar',
    badge: 'AR Experience',
    summary: '',
    tags: [],
    link_url: '',
    image_url: '',
    sort_order: 0,
    featured: false,
    published: true,
  };

  return `
    <form id="admin-project-form" class="admin-form-card" data-edit-id="${isEdit ? esc(p.id) : ''}">
      <div class="admin-form-head">
        <h3>${isEdit ? 'Edit Project' : 'Add New Project'}</h3>
        <button type="button" class="btn-light-pill" id="cancel-project-form">Cancel</button>
      </div>

      <div class="admin-form-grid">
        <label>Project Title *
          <input type="text" name="title" required maxlength="120" value="${esc(p.title)}" placeholder="e.g. Glimmora Diamond AR" />
        </label>
        <label>Short Subtitle
          <input type="text" name="subtitle" maxlength="160" value="${esc(p.subtitle)}" placeholder="e.g. Virtual Try-On Experience" />
        </label>
        <label>Category *
          <select name="category">
            <option value="ar" ${p.category === 'ar' ? 'selected' : ''}>AR</option>
            <option value="vr" ${p.category === 'vr' ? 'selected' : ''}>VR</option>
            <option value="phygital" ${p.category === 'phygital' ? 'selected' : ''}>Phygital</option>
            <option value="webxr" ${p.category === 'webxr' ? 'selected' : ''}>WebXR</option>
            <option value="other" ${p.category === 'other' ? 'selected' : ''}>Other</option>
          </select>
        </label>
        <label>Card Badge
          <input type="text" name="badge" maxlength="80" value="${esc(p.badge)}" placeholder="e.g. AR Experience" />
        </label>
        <label class="span-2">Description / Summary *
          <textarea name="summary" required maxlength="500" placeholder="Short description shown on project cards...">${esc(p.summary || p.description || '')}</textarea>
        </label>
        <label>Technologies (comma-separated)
          <input type="text" name="tags" value="${esc((p.tags || []).join(', '))}" placeholder="Unity, MediaPipe, WebGL" />
        </label>
        <label>External / Live Demo / YouTube URL
          <input type="url" name="link_url" value="${esc(p.link_url)}" placeholder="https://..." />
        </label>
        <label>Cover Image URL
          <input type="text" name="image_url" value="${esc(p.image_url)}" placeholder="https://... or ./images/..." />
        </label>
        <label>Or Upload Cover Image (to Supabase Storage)
          <input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/gif" />
        </label>
        <label>Sort Order
          <input type="number" name="sort_order" min="0" value="${esc(p.sort_order ?? 0)}" />
        </label>
        <div class="admin-checkbox-row">
          <label class="chk"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''} /> Featured on Home</label>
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
    title: '',
    slug: '',
    category: 'Hand Tracking · HTML5',
    status: 'Play Live',
    instructions: '',
    game_url: '',
    image_url: '',
    gradient: 'linear-gradient(135deg,#18364a 0%,#2d6d8e 55%,#7cbbe0 100%)',
    sort_order: 0,
    published: true,
  };

  return `
    <form id="admin-game-form" class="admin-form-card" data-edit-id="${isEdit ? esc(g.id) : ''}">
      <div class="admin-form-head">
        <h3>${isEdit ? 'Edit Game' : 'Add New Game'}</h3>
        <button type="button" class="btn-light-pill" id="cancel-game-form">Cancel</button>
      </div>

      <div class="admin-form-grid">
        <label>Game Title *
          <input type="text" name="title" required maxlength="120" value="${esc(g.title)}" placeholder="e.g. Fruit Slice" />
        </label>
        <label>Slug *
          <input type="text" name="slug" required maxlength="80" value="${esc(g.slug)}" placeholder="e.g. fruit-slice" />
        </label>
        <label>Category
          <input type="text" name="category" maxlength="80" value="${esc(g.category)}" placeholder="e.g. Hand Tracking · HTML5" />
        </label>
        <label>Status Label
          <input type="text" name="status" maxlength="60" value="${esc(g.status)}" placeholder="Play Live / R2 Ready" />
        </label>
        <label class="span-2">Playable Game URL (HTML5 / Unity WebGL hosted URL)
          <input type="text" name="game_url" value="${esc(g.game_url || g.url || '')}" placeholder="https://your-r2-domain/game/index.html" />
        </label>
        <label>Thumbnail URL
          <input type="text" name="image_url" value="${esc(g.image_url || g.image || '')}" placeholder="https://... or ./images/..." />
        </label>
        <label>Or Upload Thumbnail (to Supabase Storage)
          <input type="file" name="thumb_file" accept="image/jpeg,image/png,image/webp,image/gif" />
        </label>
        <label class="span-2">Instructions / Controls
          <textarea name="instructions" placeholder="How to play, webcam/keyboard/touch controls...">${esc(g.instructions)}</textarea>
        </label>
        <label>Sort Order
          <input type="number" name="sort_order" min="0" value="${esc(g.sort_order ?? 0)}" />
        </label>
        <div class="admin-checkbox-row">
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

function renderAdminTab({ activeTab, projects, games, messages = [], editingProject, editingGame, showProjectForm, showGameForm }) {
  if (activeTab === 'projects') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div>
            <h2 class="sub-h2" style="margin-bottom:0.2rem;">Manage Projects</h2>
            <p class="dock-sub">Changes save directly to Supabase and appear live on the portfolio.</p>
          </div>
          <button type="button" class="btn-dark-pill" id="btn-open-add-project">+ Add Project</button>
        </div>

        ${showProjectForm ? renderProjectForm(editingProject) : ''}

        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Featured</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${projects
                .map(
                  (p) => `
                <tr>
                  <td>
                    <strong>${esc(p.title)}</strong>
                    ${p.subtitle ? `<div class="cell-sub">${esc(p.subtitle)}</div>` : ''}
                  </td>
                  <td>${esc(p.badge || p.category)}</td>
                  <td><span class="status-pill ${p.featured ? 'is-gold' : ''}">${p.featured ? 'Featured' : '—'}</span></td>
                  <td><span class="status-pill ${p.published ? 'is-ok' : 'is-draft'}">${p.published ? 'Published' : 'Draft'}</span></td>
                  <td class="actions-cell">
                    <button type="button" class="act-btn" data-edit-project="${esc(p.id)}">Edit</button>
                    <button type="button" class="act-btn" data-toggle-project-pub="${esc(p.id)}" data-current="${p.published ? '1' : '0'}">${p.published ? 'Unpublish' : 'Publish'}</button>
                    <button type="button" class="act-btn is-danger" data-delete-project="${esc(p.id)}">Delete</button>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (activeTab === 'games') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div>
            <h2 class="sub-h2" style="margin-bottom:0.2rem;">Manage Browser Games</h2>
            <p class="dock-sub">Add HTML5 or hosted Unity WebGL URLs for the Playstation arcade.</p>
          </div>
          <button type="button" class="btn-dark-pill" id="btn-open-add-game">+ Add Game</button>
        </div>

        ${showGameForm ? renderGameForm(editingGame) : ''}

        <div class="table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Game</th>
                <th>Status</th>
                <th>Source</th>
                <th>Published</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${games
                .map(
                  (g) => `
                <tr>
                  <td>
                    <strong>${esc(g.title)}</strong>
                    <div class="cell-sub">${esc(g.category)}</div>
                  </td>
                  <td>${esc(g.status)}</td>
                  <td>${g.url ? 'URL Configured' : 'Cloudflare R2 Slot'}</td>
                  <td><span class="status-pill ${g.published ? 'is-ok' : 'is-draft'}">${g.published ? 'Published' : 'Draft'}</span></td>
                  <td class="actions-cell">
                    <button type="button" class="act-btn" data-edit-game="${esc(g.id)}">Edit</button>
                    <button type="button" class="act-btn" data-launch-game="${esc(g.id)}">Test</button>
                    <button type="button" class="act-btn is-danger" data-delete-game="${esc(g.id)}">Delete</button>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (activeTab === 'messages') {
    return `
      <div class="admin-panel-card">
        <div class="admin-header-bar">
          <div>
            <h2 class="sub-h2" style="margin-bottom:0.2rem;">Contact Messages</h2>
            <p class="dock-sub">Inquiries submitted via the public Contact form.</p>
          </div>
        </div>
        ${
          messages.length === 0
            ? '<p class="dock-sub" style="padding:1rem 0;">No messages yet.</p>'
            : `<div class="table-wrap">
                <table class="admin-table">
                  <thead>
                    <tr><th>From</th><th>Message</th><th>Received</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    ${messages
                      .map(
                        (m) => `
                      <tr>
                        <td>
                          <strong>${esc(m.name)}</strong>
                          <div class="cell-sub">${esc(m.email)}</div>
                        </td>
                        <td style="max-width:360px; white-space:pre-wrap;">${esc(m.message)}</td>
                        <td class="cell-sub">${m.created_at ? esc(new Date(m.created_at).toLocaleDateString()) : '—'}</td>
                        <td class="actions-cell">
                          <button type="button" class="act-btn is-danger" data-delete-message="${esc(m.id)}">Delete</button>
                        </td>
                      </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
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
        <div class="admin-stat"><span>Total Projects</span><strong>${projects.length}</strong></div>
        <div class="admin-stat"><span>Featured on Home</span><strong>${projects.filter((p) => p.featured).length}</strong></div>
        <div class="admin-stat"><span>Published Games</span><strong>${games.filter((g) => g.published).length}</strong></div>
        <div class="admin-stat"><span>Messages</span><strong>${messages.length}</strong></div>
      </div>
    </div>
  `;
}

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}
