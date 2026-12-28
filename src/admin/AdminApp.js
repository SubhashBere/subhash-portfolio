import { isSupabaseConfigured, supabase } from '../services/supabase.js';
import { PROJECTS, GAMES } from '../data/siteData.js';

/**
 * Phase 06 — Private Admin CMS Dashboard (#/admin).
 * Supports Supabase Auth when configured, or displays clean setup guidance
 * alongside a preview of managed projects and games.
 */
export function renderAdminPage({ session = null, projects = PROJECTS, games = GAMES, activeTab = 'overview' } = {}) {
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
            <button type="button" id="admin-signout">Sign Out</button>
          </nav>
        </aside>
        <section class="admin-main-area">
          ${renderAdminTab(activeTab, projects, games)}
        </section>
      </div>
    </main>
  `;
}

function renderAdminTab(tab, projects, games) {
  if (tab === 'projects') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Manage Projects</h2>
        <table class="admin-table">
          <thead><tr><th>Title</th><th>Category</th><th>Status</th></tr></thead>
          <tbody>
            ${projects
              .map(
                (p) => `<tr><td>${p.title}</td><td>${p.badge || p.category}</td><td>${p.published ? 'Published' : 'Draft'}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }
  if (tab === 'games') {
    return `
      <div class="admin-panel-card">
        <h2 class="sub-h2">Manage Browser Games</h2>
        <table class="admin-table">
          <thead><tr><th>Game</th><th>Status</th><th>Source</th></tr></thead>
          <tbody>
            ${games
              .map(
                (g) => `<tr><td>${g.title}</td><td>${g.status}</td><td>${g.url ? 'Local Build' : 'Cloudflare R2 Slot'}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }
  return `
    <div class="admin-panel-card">
      <h2 class="sub-h2">Overview</h2>
      <div class="admin-stats-grid">
        <div class="admin-stat"><span>Total Projects</span><strong>${projects.length}</strong></div>
        <div class="admin-stat"><span>Published</span><strong>${projects.filter((p) => p.published).length}</strong></div>
        <div class="admin-stat"><span>Games</span><strong>${games.length}</strong></div>
        <div class="admin-stat"><span>Database</span><strong>Connected</strong></div>
      </div>
    </div>
  `;
}

export async function getAdminSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}
