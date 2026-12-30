import { supabase, isSupabaseConfigured } from './supabase.js';
import { PROJECTS, GAMES } from '../data/siteData.js';

function normalizeProject(row) {
  return {
    id: row.id,
    title: row.title || '',
    subtitle: row.subtitle || '',
    category: row.category || 'ar',
    badge: row.badge || (row.category ? row.category.toUpperCase() : 'XR Project'),
    summary: row.summary || row.description || '',
    description: row.summary || row.description || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    link_url: row.link_url || '',
    image_url: row.image_url || row.image || './images/proj-diamond-ar.jpg',
    image: row.image_url || row.image || './images/proj-diamond-ar.jpg',
    featured: Boolean(row.featured),
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    published: row.published !== false,
  };
}

function normalizeGame(row) {
  return {
    id: row.id,
    slug: row.slug || row.id,
    title: row.title || '',
    shortTitle: (row.title || '').replace(/\s+/, '<br/>'),
    category: row.category || 'WebGL',
    status: row.status || (row.game_url ? 'Play Live' : 'R2 Ready'),
    instructions: row.instructions || '',
    game_url: row.game_url || row.url || '',
    url: row.game_url || row.url || '',
    image_url: row.image_url || row.image || '',
    image: row.image_url || row.image || '',
    gradient: row.gradient || 'linear-gradient(135deg,#18364a 0%,#2d6d8e 55%,#7cbbe0 100%)',
    note: row.game_url || row.url ? '' : 'No playable URL configured yet. Add a hosted HTML5 or Unity WebGL URL in /admin → Games.',
    sort_order: Number.isFinite(row.sort_order) ? row.sort_order : 0,
    published: row.published !== false,
  };
}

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

export async function fetchAllProjectsForAdmin() {
  if (!isSupabaseConfigured || !supabase) return PROJECTS.map(normalizeProject);
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map(normalizeProject);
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

export async function fetchAllGamesForAdmin() {
  if (!isSupabaseConfigured || !supabase) return GAMES.map(normalizeGame);
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map(normalizeGame);
}

export async function uploadPortfolioMedia(file, folder = 'uploads') {
  if (!supabase) throw new Error('Supabase is not configured.');
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('portfolio-media').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from('portfolio-media').getPublicUrl(path);
  return data.publicUrl;
}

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

export async function fetchContactMessagesForAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data;
}
