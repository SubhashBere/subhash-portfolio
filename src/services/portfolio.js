import { supabase, isSupabaseConfigured } from './supabase.js';

/**
 * CV-verified fallback snapshot used automatically whenever Supabase
 * environment variables are not configured or the network is unavailable.
 */
export const fallbackProjects = [
  {
    id: 'glimmora-diamond-ar',
    title: 'Glimmora Diamond AR',
    subtitle: 'Virtual Try-On Experience',
    category: 'ar',
    badge: 'AR Experience',
    image_url: './images/proj-diamond-ar.jpg',
    description: 'Real-time ring, necklace, and earring virtual try-on powered by Unity and MediaPipe tracking.',
    tags: ['Unity', 'MediaPipe', 'WebGL'],
    featured: true,
  },
  {
    id: 'vintage-museum-vr',
    title: 'Vintage Cars & Bikes Museum VR',
    subtitle: 'Immersive Museum Tour',
    category: 'vr',
    badge: 'VR Experience',
    image_url: './images/proj-museum-vr.jpg',
    description: 'An immersive Unity 3D museum experience showcasing vintage automobiles and motorcycles.',
    tags: ['Unity 3D', 'VR', 'Lighting'],
    featured: true,
  },
  {
    id: 'fruit-catcher-phygital',
    title: 'Fruit Catcher Phygital Game',
    subtitle: 'Gesture Based Fun',
    category: 'phygital',
    badge: 'Phygital Game',
    image_url: './images/proj-fruit-phygital.jpg',
    description: 'Gesture-controlled game using real-time hand tracking with OpenCV and Unity.',
    tags: ['Unity', 'OpenCV', 'YOLO'],
    featured: true,
  },
  {
    id: 'dino-world-ar',
    title: 'Dino World AR',
    subtitle: 'AR Experience',
    category: 'ar',
    badge: 'AR Experience',
    image_url: './images/proj-dino-ar.jpg',
    description: 'Interactive AR experience with user-friendly interfaces and animated dinosaur models.',
    tags: ['ARCore', 'ARKit', 'C#'],
    featured: false,
  },
  {
    id: 'vr-construction-training',
    title: 'VR Construction Training',
    subtitle: 'Safety Simulation',
    category: 'vr',
    badge: 'VR Training',
    image_url: './images/proj-vr-construction.jpg',
    description: 'Realistic virtual-reality simulation designed to optimize construction safety and training.',
    tags: ['Unity 3D', 'VR', 'C#'],
    featured: false,
  },
  {
    id: 'interior-design-vr',
    title: 'Interior Design in VR',
    subtitle: 'Virtual Crafting Spaces',
    category: 'vr',
    badge: 'VR Experience',
    image_url: './images/proj-interior-vr.jpg',
    description: 'Interactive virtual-reality crafting spaces for exploring and customizing interior design.',
    tags: ['Unity 3D', 'VR', 'Shaders'],
    featured: false,
  },
];

export async function fetchPublishedProjects() {
  if (!isSupabaseConfigured || !supabase) {
    return { projects: fallbackProjects, source: 'snapshot' };
  }

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('published', true)
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return { projects: fallbackProjects, source: 'snapshot' };
  }

  return { projects: data, source: 'supabase' };
}
