import { supabase, isSupabaseConfigured } from './supabase.js';
import { PROJECTS, GAMES, SKILLS, EXPERIENCES } from '../data/siteData.js';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isSafeHttpOrRelativeUrl(raw) {
  if (!raw) return false;
  const trimmed = String(raw).trim();
  if (trimmed.startsWith('./') || trimmed.startsWith('/')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function toEmbedUrl(raw) {
  if (!raw) return '';
  const url = String(raw).trim();
  // YouTube watch / short / embed
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  // Vimeo
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return '';
}

function normalizeProject(row) {
  const title = row.title || '';
  return {
    id: row.id,
    slug: row.slug || slugify(title) || row.id,
    title,
    subtitle: row.subtitle || '',
    category: row.category || 'ar',
    badge: row.badge || (row.category ? row.category.toUpperCase() : 'XR Project'),
    summary: row.summary || row.description || '',
    description: row.summary || row.description || '',
    full_description: row.full_description || '',
    role: row.role || '',
    duration: row.duration || '',
    status: row.status || 'Completed',
    challenges: row.challenges || '',
    implementation: row.implementation || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    link_url: row.link_url || '',
    github_url: row.github_url || '',
    demo_url: row.demo_url || '',
    video_url: row.video_url || '',
    seo_title: row.seo_title || '',
    seo_description: row.seo_description || '',
    image_url: row.image_url || row.image || './images/proj-diamond-ar.jpg',
    image: row.image_url || row.image || './images/proj-diamond-ar.jpg',
    featured: Boolean(row.featured),
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    published: row.published !== false,
  };
}

function normalizeGame(row) {
  const url = row.game_url || row.url || '';
  return {
    id: row.id,
    slug: row.slug || slugify(row.title) || row.id,
    title: row.title || '',
    shortTitle: (row.title || '').replace(/\s+/, '<br/>'),
    category: row.category || 'WebGL',
    status: row.status || (url ? 'Play Live' : 'R2 Ready'),
    instructions: row.instructions || '',
    game_url: url,
    url,
    embed_type: row.embed_type || 'iframe',
    platforms: Array.isArray(row.platforms) ? row.platforms : ['Desktop'],
    input_methods: Array.isArray(row.input_methods) ? row.input_methods : ['Mouse', 'Touch'],
    requires_webcam: Boolean(row.requires_webcam),
    privacy_note: row.privacy_note || '',
    preview_video_url: row.preview_video_url || '',
    image_url: row.image_url || row.image || '',
    image: row.image_url || row.image || '',
    gradient: row.gradient || 'linear-gradient(135deg,#18364a 0%,#2d6d8e 55%,#7cbbe0 100%)',
    note: url ? '' : 'No playable URL configured yet. Add a hosted HTML5 or Unity WebGL URL in /#/admin/games.',
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    published: row.published !== false,
  };
}

export const DEFAULT_SETTINGS = {
  id: 'default',
  hero_title_line1: 'BUILDING WORLDS',
  hero_title_line2: 'BEYOND REALITY.',
  hero_kicker: 'XR SOFTWARE ENGINEER • IMMERSIVE EXPERIENCE DEVELOPER',
  availability: 'Available for XR / Unity Opportunities',
  email: 'subhashbere1@gmail.com',
  phone: '+91 777 5044 459',
  location: 'Pune, India',
  linkedin_url: '',
  github_url: 'https://github.com/SubhashBere',
  youtube_url: '',
  resume_url: './files/subhash-bere-resume.pdf',
  seo_title: 'Subhash Bere — XR Software Engineer & Immersive Experience Developer',
  seo_description: 'Portfolio of Subhash Bere — Unity3D, AR/VR, Computer Vision, WebXR, and interactive phygital experiences.',
};

/* ===== PUBLIC FETCHERS (with safe snapshot fallback) ===== */
export async function fetchPublishedProjects() {
  if (!isSupabaseConfigured || !supabase) {
    return { projects: PROJECTS.map(normalizeProject), source: 'snapshot' };
  }
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error || !data) {
    return { projects: PROJECTS.map(normalizeProject), source: 'snapshot' };
  }
  return { projects: data.map(normalizeProject), source: 'supabase' };
}

export async function fetchProjectMedia(projectId) {
  if (!isSupabaseConfigured || !supabase || !projectId) return [];
  const { data, error } = await supabase
    .from('project_media')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  return error || !data ? [] : data;
}

export async function fetchPublishedGames() {
  if (!isSupabaseConfigured || !supabase) {
    return { games: GAMES.map(normalizeGame), source: 'snapshot' };
  }
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error || !data) {
    return { games: GAMES.map(normalizeGame), source: 'snapshot' };
  }
  return { games: data.map(normalizeGame), source: 'supabase' };
}

export async function fetchPublishedExperiences() {
  if (!isSupabaseConfigured || !supabase) return EXPERIENCES;
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true });
  if (error || !data || data.length === 0) return EXPERIENCES;
  return data;
}

export async function fetchPublishedSkills() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('portfolio_skills')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true });
  if (error || !data) return [];
  return data;
}

export function groupSkillsByCategory(rows) {
  if (!rows || rows.length === 0) return SKILLS;
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.category)) map.set(r.category, []);
    map.get(r.category).push(r.name);
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
}

export async function fetchSiteSettings() {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_SETTINGS;
  const { data, error } = await supabase
    .from('portfolio_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();
  if (error || !data) return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...data };
}

/* ===== ADMIN FETCHERS ===== */
export async function fetchAllProjectsForAdmin() {
  if (!isSupabaseConfigured || !supabase) return PROJECTS.map(normalizeProject);
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  return error || !data ? [] : data.map(normalizeProject);
}

export async function fetchAllGamesForAdmin() {
  if (!isSupabaseConfigured || !supabase) return GAMES.map(normalizeGame);
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  return error || !data ? [] : data.map(normalizeGame);
}

export async function fetchAllExperiencesForAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .order('sort_order', { ascending: true });
  return error || !data ? [] : data;
}

export async function fetchAllSkillsForAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('portfolio_skills')
    .select('*')
    .order('sort_order', { ascending: true });
  return error || !data ? [] : data;
}

export async function fetchContactMessagesForAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  return error || !data ? [] : data;
}

/* ===== STORAGE / MEDIA LIBRARY ===== */
export async function uploadPortfolioMedia(file, folder = 'uploads', bucket = 'portfolio-media') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { url: data.publicUrl, path, bucket };
}

export async function listStorageFiles(bucket = 'portfolio-media') {
  if (!supabase) return [];
  const folders = ['', 'projects', 'games', 'uploads'];
  const results = [];
  for (const folder of folders) {
    const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 100 });
    if (error || !data) continue;
    for (const item of data) {
      if (!item.id) continue; // skip folder placeholders
      const fullPath = folder ? `${folder}/${item.name}` : item.name;
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(fullPath);
      results.push({
        name: item.name,
        path: fullPath,
        bucket,
        size: item.metadata?.size || 0,
        mime: item.metadata?.mimetype || '',
        created_at: item.created_at,
        url: pub.publicUrl,
      });
    }
  }
  return results;
}

export async function deleteStorageFile(path, bucket = 'portfolio-media') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw error;
  return true;
}

/* ===== CONTACT SUBMISSION ===== */
export async function submitContactMessage({ name, email, message }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Contact service is not configured yet.');
  }
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanMessage = String(message || '').trim();
  if (!cleanName || !cleanEmail || !cleanMessage) {
    throw new Error('Please fill in your name, email, and message.');
  }
  const { error } = await supabase.from('contact_messages').insert({
    name: cleanName,
    email: cleanEmail,
    message: cleanMessage,
  });
  if (error) throw error;
  return true;
}
