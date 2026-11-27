import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Check, CircleAlert, LogOut, Plus, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import type { Experience, Project } from '../data/portfolio';
import { hasSupabaseConfig, supabase, supabaseConfigurationError } from '../lib/supabase';

type AdminTab = 'projects' | 'experience';
type ProjectPayload = Omit<Project, 'id'>;
type ExperiencePayload = Omit<Experience, 'id'>;
function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function optionalWebUrl(value: string, label: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error(`${label} must start with https:// or http://.`);
    }
    return url.toString();
  } catch (error) {
    if (error instanceof Error && error.message === `${label} must start with https:// or http://.`) {
      throw error;
    }
    throw new Error(`${label} must be a complete web address, such as https://example.com.`);
  }
}

function linesToList(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    onSignedIn();
  }

  return (
    <form className="admin-login-form" onSubmit={submit}>
      <label>
        Email address
        <input
          autoComplete="username"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label>
        Password
        <input
          autoComplete="current-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      <button className="admin-button admin-button-primary" type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in securely'} <ArrowUpRight size={16} aria-hidden="true" />
      </button>
      <p className="login-footnote">Owner access only. There is no public account registration.</p>
    </form>
  );
}

function ProjectForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Project | null;
  onSave: (payload: ProjectPayload, id?: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [summary, setSummary] = useState(initial?.summary ?? '');
  const [highlights, setHighlights] = useState(initial?.highlights.join('\n') ?? '');
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '');
  const [linkUrl, setLinkUrl] = useState(initial?.link_url ?? '');
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? '');
  const [sortOrder, setSortOrder] = useState(String(initial?.sort_order ?? 1));
  const [published, setPublished] = useState(initial?.published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(initial?.title ?? '');
    setCategory(initial?.category ?? '');
    setSummary(initial?.summary ?? '');
    setHighlights(initial?.highlights.join('\n') ?? '');
    setTags(initial?.tags.join(', ') ?? '');
    setLinkUrl(initial?.link_url ?? '');
    setImageUrl(initial?.image_url ?? '');
    setSortOrder(String(initial?.sort_order ?? 1));
    setPublished(initial?.published ?? true);
    setError('');
  }, [initial]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await onSave({
        title: title.trim(),
        category: category.trim(),
        summary: summary.trim(),
        highlights: linesToList(highlights),
        tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        link_url: optionalWebUrl(linkUrl, 'Project link'),
        image_url: optionalWebUrl(imageUrl, 'Image link'),
        sort_order: Math.max(0, Number(sortOrder) || 0),
        published,
      }, initial?.id);
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="editor-form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Project title
          <input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={120} />
        </label>
        <label>
          Category
          <input
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="VR experience"
            required
            maxLength={80}
          />
        </label>
      </div>
      <label>
        Short description
        <textarea value={summary} onChange={(event) => setSummary(event.target.value)} required rows={3} maxLength={500} />
      </label>
      <label>
        Highlights <span className="field-hint">One item per line</span>
        <textarea value={highlights} onChange={(event) => setHighlights(event.target.value)} rows={4} maxLength={2000} />
      </label>
      <div className="form-grid">
        <label>
          Technologies <span className="field-hint">Comma-separated</span>
          <input value={tags} onChange={(event) => setTags(event.target.value)} maxLength={300} />
        </label>
        <label>
          Display order
          <input type="number" min="0" step="1" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
        </label>
      </div>
      <label>
        Project link <span className="field-hint">Optional; use a complete http(s) URL</span>
        <input type="url" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://…" />
      </label>
      <label>
        Image URL <span className="field-hint">Optional; use a public image URL</span>
        <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://…" />
      </label>
      <label className="toggle-row">
        <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />
        <span><strong>Visible on the public portfolio</strong><small>Unpublished projects stay in this editor.</small></span>
      </label>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="admin-button admin-button-primary" type="submit" disabled={busy}>
          <Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : initial ? 'Save changes' : 'Add project'}
        </button>
        <button className="admin-button admin-button-quiet" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function ExperienceForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Experience | null;
  onSave: (payload: ExperiencePayload, id?: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [role, setRole] = useState(initial?.role ?? '');
  const [company, setCompany] = useState(initial?.company ?? '');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [period, setPeriod] = useState(initial?.period ?? '');
  const [summary, setSummary] = useState(initial?.summary ?? '');
  const [highlights, setHighlights] = useState(initial?.highlights.join('\n') ?? '');
  const [sortOrder, setSortOrder] = useState(String(initial?.sort_order ?? 1));
  const [published, setPublished] = useState(initial?.published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRole(initial?.role ?? '');
    setCompany(initial?.company ?? '');
    setLocation(initial?.location ?? '');
    setPeriod(initial?.period ?? '');
    setSummary(initial?.summary ?? '');
    setHighlights(initial?.highlights.join('\n') ?? '');
    setSortOrder(String(initial?.sort_order ?? 1));
    setPublished(initial?.published ?? true);
    setError('');
  }, [initial]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await onSave({
        role: role.trim(),
        company: company.trim(),
        location: location.trim(),
        period: period.trim(),
        summary: summary.trim(),
        highlights: linesToList(highlights),
        sort_order: Math.max(0, Number(sortOrder) || 0),
        published,
      }, initial?.id);
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="editor-form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Role or title
          <input value={role} onChange={(event) => setRole(event.target.value)} required maxLength={120} />
        </label>
        <label>
          Company
          <input value={company} onChange={(event) => setCompany(event.target.value)} required maxLength={160} />
        </label>
      </div>
      <div className="form-grid">
        <label>
          Location <span className="field-hint">Optional</span>
          <input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={100} />
        </label>
        <label>
          Dates or period
          <input value={period} onChange={(event) => setPeriod(event.target.value)} placeholder="Apr 2026 – Aug 2026" required maxLength={80} />
        </label>
      </div>
      <label>
        Short description
        <textarea value={summary} onChange={(event) => setSummary(event.target.value)} required rows={3} maxLength={500} />
      </label>
      <label>
        Highlights <span className="field-hint">One item per line</span>
        <textarea value={highlights} onChange={(event) => setHighlights(event.target.value)} rows={4} maxLength={2000} />
      </label>
      <div className="form-grid form-grid-narrow">
        <label>
          Display order
          <input type="number" min="0" step="1" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
        </label>
      </div>
      <label className="toggle-row">
        <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />
        <span><strong>Visible on the public portfolio</strong><small>Unpublished entries stay in this editor.</small></span>
      </label>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="admin-button admin-button-primary" type="submit" disabled={busy}>
          <Save size={16} aria-hidden="true" /> {busy ? 'Saving…' : initial ? 'Save changes' : 'Add experience'}
        </button>
        <button className="admin-button admin-button-quiet" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [ownerVerified, setOwnerVerified] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [tab, setTab] = useState<AdminTab>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [listError, setListError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editingExperience, setEditingExperience] = useState<Experience | null>(null);
  const [confirmDelete, setConfirmDelete] = useState('');

  useEffect(() => {
    document.title = 'Owner sign in — Subhash Bere';
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthNotice(`Session could not be checked: ${error.message}`);
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) setOwnerVerified(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || !supabase) return;
    const client = supabase;
    let active = true;
    setOwnerVerified(false);
    setAuthNotice('');

    client
      .from('portfolio_admins')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthNotice(`Owner access could not be verified: ${error.message}`);
          await client.auth.signOut();
          return;
        }
        if (!data) {
          setAuthNotice('This account does not have owner access. Ask the site owner to grant access.');
          await client.auth.signOut();
          return;
        }
        setOwnerVerified(true);
      });

    return () => {
      active = false;
    };
  }, [session]);

  const loadEntries = useCallback(async () => {
    if (!supabase) return;
    setListError('');
    const [projectResult, experienceResult] = await Promise.all([
      supabase.from('projects').select('*').order('sort_order'),
      supabase.from('experiences').select('*').order('sort_order'),
    ]);

    if (projectResult.error) throw new Error(`Projects could not be loaded: ${projectResult.error.message}`);
    if (experienceResult.error) throw new Error(`Experience could not be loaded: ${experienceResult.error.message}`);

    setProjects(projectResult.data);
    setExperiences(experienceResult.data);
  }, []);

  useEffect(() => {
    if (!ownerVerified) return;
    loadEntries().catch((error: unknown) => setListError(messageFrom(error)));
  }, [ownerVerified, loadEntries]);

  async function saveProject(payload: ProjectPayload, id?: string) {
    if (!supabase) throw new Error('Supabase is not configured. Add the project environment variables and rebuild.');
    const result = id
      ? await supabase.from('projects').update(payload).eq('id', id)
      : await supabase.from('projects').insert(payload);
    if (result.error) throw new Error(`Project could not be saved: ${result.error.message}`);
    await loadEntries();
    setEditorOpen(false);
    setEditingProject(null);
  }

  async function saveExperience(payload: ExperiencePayload, id?: string) {
    if (!supabase) throw new Error('Supabase is not configured. Add the project environment variables and rebuild.');
    const result = id
      ? await supabase.from('experiences').update(payload).eq('id', id)
      : await supabase.from('experiences').insert(payload);
    if (result.error) throw new Error(`Experience could not be saved: ${result.error.message}`);
    await loadEntries();
    setEditorOpen(false);
    setEditingExperience(null);
  }

  async function deleteEntry(id: string) {
    if (!supabase) return;
    setBusy(true);
    setListError('');
    const result = tab === 'projects'
      ? await supabase.from('projects').delete().eq('id', id)
      : await supabase.from('experiences').delete().eq('id', id);
    setBusy(false);

    if (result.error) {
      setListError(`Entry could not be deleted: ${result.error.message}`);
      return;
    }
    setConfirmDelete('');
    await loadEntries().catch((error: unknown) => setListError(messageFrom(error)));
  }

  function startCreate() {
    setEditingProject(null);
    setEditingExperience(null);
    setEditorOpen(true);
    setConfirmDelete('');
  }

  function startEditProject(project: Project) {
    setEditingProject(project);
    setEditingExperience(null);
    setEditorOpen(true);
    setConfirmDelete('');
  }

  function startEditExperience(experience: Experience) {
    setEditingExperience(experience);
    setEditingProject(null);
    setEditorOpen(true);
    setConfirmDelete('');
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setAuthNotice(`Could not sign out: ${error.message}`);
    else {
      setProjects([]);
      setExperiences([]);
      setEditorOpen(false);
    }
  }

  if (!hasSupabaseConfig || !supabase) {
    return (
      <div className="admin-shell">
        <header className="admin-topbar"><Link to="/" className="admin-back-link"><ArrowLeft size={16} /> View portfolio</Link></header>
        <main className="admin-setup">
          <div className="admin-mark"><span>SB</span><ArrowUpRight size={17} aria-hidden="true" /></div>
          <p className="admin-eyebrow">Private content workspace</p>
          <h1>Owner sign in</h1>
          <p className="admin-lede">Connect this site to Supabase before signing in to manage projects and experience.</p>
          <div className="setup-notice" role="status">
            <CircleAlert size={18} aria-hidden="true" />
            <div>
              <strong>{supabaseConfigurationError ? 'Supabase configuration needs attention' : 'Supabase is not connected yet'}</strong>
              <p>{supabaseConfigurationError ?? 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then rebuild the site.'}</p>
            </div>
          </div>
          <Link className="admin-button admin-button-quiet" to="/">Return to portfolio</Link>
        </main>
      </div>
    );
  }

  if (!authReady || (session && !ownerVerified && !authNotice)) {
    return (
      <div className="admin-shell">
        <main className="admin-loading" role="status"><span className="loading-orbit" /> Checking owner access…</main>
      </div>
    );
  }

  if (!session || !ownerVerified) {
    return (
      <div className="admin-shell">
        <header className="admin-topbar">
          <Link to="/" className="admin-back-link"><ArrowLeft size={16} /> View portfolio</Link>
          <span className="admin-private-label">Private workspace</span>
        </header>
        <main className="admin-login">
          <div className="admin-login-aside">
            <span className="admin-overline">SUBHASH BERE / PORTFOLIO</span>
            <div className="admin-login-orbit" aria-hidden="true"><span /><i /></div>
            <h1>Keep the work<br />in motion.</h1>
            <p>Update projects and experience in one private place. Your changes appear on the public portfolio after saving.</p>
          </div>
          <div className="admin-login-card">
            <div className="admin-mark"><span>SB</span><ArrowUpRight size={17} aria-hidden="true" /></div>
            <h2>Owner sign in</h2>
            <p>Use the email and password configured for the portfolio owner.</p>
            {authNotice && <p className="form-message form-message-error" role="alert">{authNotice}</p>}
            <SignInForm onSignedIn={() => setAuthNotice('')} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <Link to="/" className="admin-back-link"><ArrowLeft size={16} /> View public portfolio</Link>
        <div className="admin-account">
          <span className="owner-indicator"><Check size={12} aria-hidden="true" /></span>
          <span>{session.user.email}</span>
          <button type="button" onClick={signOut}><LogOut size={15} aria-hidden="true" /> Sign out</button>
        </div>
      </header>

      <main className="admin-dashboard">
        <div className="admin-dashboard-heading">
          <div>
            <p className="admin-eyebrow">Private content workspace</p>
            <h1>Manage your portfolio</h1>
            <p>Changes are saved to Supabase and shown publicly when published.</p>
          </div>
          {!editorOpen && (
            <button className="admin-button admin-button-primary" type="button" onClick={startCreate}>
              <Plus size={17} aria-hidden="true" /> Add {tab === 'projects' ? 'project' : 'experience'}
            </button>
          )}
        </div>

        <div className="admin-summary-row">
          <div><span>Projects</span><strong>{projects.length}</strong></div>
          <div><span>Experience entries</span><strong>{experiences.length}</strong></div>
          <div><span>Published items</span><strong>{[...projects, ...experiences].filter((item) => item.published).length}</strong></div>
        </div>

        <div className="admin-workspace">
          <div className="admin-tabs" role="tablist" aria-label="Content type">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'projects'}
              onClick={() => { setTab('projects'); setEditorOpen(false); setConfirmDelete(''); }}
            >
              Projects <span>{projects.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'experience'}
              onClick={() => { setTab('experience'); setEditorOpen(false); setConfirmDelete(''); }}
            >
              Experience <span>{experiences.length}</span>
            </button>
          </div>

          {listError && <p className="form-message form-message-error" role="alert">{listError}</p>}

          {editorOpen ? (
            <section className="admin-editor-panel">
              <div className="editor-panel-heading">
                <div>
                  <p className="admin-eyebrow">{tab === 'projects' ? 'Selected work' : 'Career timeline'}</p>
                  <h2>{tab === 'projects' ? editingProject ? 'Edit project' : 'Add a project' : editingExperience ? 'Edit experience' : 'Add experience'}</h2>
                </div>
                <button className="admin-close-button" type="button" onClick={() => setEditorOpen(false)} aria-label="Close editor">×</button>
              </div>
              {tab === 'projects' ? (
                <ProjectForm initial={editingProject} onSave={saveProject} onCancel={() => setEditorOpen(false)} />
              ) : (
                <ExperienceForm initial={editingExperience} onSave={saveExperience} onCancel={() => setEditorOpen(false)} />
              )}
            </section>
          ) : tab === 'projects' ? (
            <div className="admin-entry-list" role="tabpanel">
              {projects.length === 0 && <p className="admin-empty">No projects yet. Add one to start building your portfolio.</p>}
              {projects.map((project) => (
                <article className="admin-entry" key={project.id}>
                  <div className="admin-entry-main">
                    <span className={`visibility-pill${project.published ? ' is-published' : ''}`}>
                      <span /> {project.published ? 'Published' : 'Draft'}
                    </span>
                    <h3>{project.title}</h3>
                    <p>{project.category} · {project.summary}</p>
                    {project.tags.length > 0 && <span className="admin-entry-tags">{project.tags.join(' · ')}</span>}
                  </div>
                  <div className="admin-entry-actions">
                    {confirmDelete === project.id ? (
                      <>
                        <span className="confirm-copy">Delete permanently?</span>
                        <button className="admin-action-delete" type="button" disabled={busy} onClick={() => deleteEntry(project.id)}>Confirm</button>
                        <button className="admin-action-button" type="button" onClick={() => setConfirmDelete('')}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="admin-action-button" type="button" onClick={() => startEditProject(project)}>Edit</button>
                        <button className="admin-icon-button" type="button" aria-label={`Delete ${project.title}`} onClick={() => setConfirmDelete(project.id)}><Trash2 size={16} /></button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="admin-entry-list" role="tabpanel">
              {experiences.length === 0 && <p className="admin-empty">No experience entries yet. Add one to start your timeline.</p>}
              {experiences.map((experience) => (
                <article className="admin-entry" key={experience.id}>
                  <div className="admin-entry-main">
                    <span className={`visibility-pill${experience.published ? ' is-published' : ''}`}>
                      <span /> {experience.published ? 'Published' : 'Draft'}
                    </span>
                    <h3>{experience.role}</h3>
                    <p>{experience.company}{experience.location ? ` · ${experience.location}` : ''} · {experience.period}</p>
                    <span className="admin-entry-tags">{experience.summary}</span>
                  </div>
                  <div className="admin-entry-actions">
                    {confirmDelete === experience.id ? (
                      <>
                        <span className="confirm-copy">Delete permanently?</span>
                        <button className="admin-action-delete" type="button" disabled={busy} onClick={() => deleteEntry(experience.id)}>Confirm</button>
                        <button className="admin-action-button" type="button" onClick={() => setConfirmDelete('')}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="admin-action-button" type="button" onClick={() => startEditExperience(experience)}>Edit</button>
                        <button className="admin-icon-button" type="button" aria-label={`Delete ${experience.role} at ${experience.company}`} onClick={() => setConfirmDelete(experience.id)}><Trash2 size={16} /></button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
