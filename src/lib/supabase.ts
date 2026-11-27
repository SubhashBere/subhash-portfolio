import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resumePortfolio, type Experience, type PortfolioContent, type Project } from '../data/portfolio';
import type { Database } from './database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient<Database> | null = null;
let clientError: string | null = null;

if (hasSupabaseConfig && supabaseUrl && supabaseAnonKey) {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.hostname !== 'localhost') {
      throw new Error('The Supabase URL must use HTTPS.');
    }
    client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  } catch (error) {
    clientError = error instanceof Error ? error.message : 'Supabase configuration is invalid.';
  }
}

export const supabase = client;
export const supabaseConfigurationError = clientError;

export async function loadPublicPortfolio(): Promise<{
  content: PortfolioContent;
  source: 'resume' | 'cloud';
}> {
  if (!client) {
    return { content: resumePortfolio, source: 'resume' };
  }

  const [projectResult, experienceResult] = await Promise.all([
    client.from('projects').select('*').eq('published', true).order('sort_order'),
    client.from('experiences').select('*').eq('published', true).order('sort_order'),
  ]);

  if (projectResult.error) {
    throw new Error(`Projects could not be loaded: ${projectResult.error.message}`);
  }
  if (experienceResult.error) {
    throw new Error(`Experience could not be loaded: ${experienceResult.error.message}`);
  }

  const projects: Project[] = projectResult.data.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    summary: row.summary,
    highlights: row.highlights,
    tags: row.tags,
    link_url: row.link_url,
    image_url: row.image_url,
    sort_order: row.sort_order,
    published: row.published,
  }));
  const experiences: Experience[] = experienceResult.data.map((row) => ({
    id: row.id,
    role: row.role,
    company: row.company,
    location: row.location,
    period: row.period,
    summary: row.summary,
    highlights: row.highlights,
    sort_order: row.sort_order,
    published: row.published,
  }));

  return { content: { projects, experiences }, source: 'cloud' };
}
