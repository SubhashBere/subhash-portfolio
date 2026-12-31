/**
 * Crisp inline vector logos for the Technical Matrix (#/expertise)
 */
const TECH_LOGOS = {
  unity: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F4F6F9" stroke-width="1.7"><path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"/><path d="M12 12l8-5M12 12L4 7M12 12v9.5"/></svg>`,
  unreal: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="12" cy="12" r="9.5" stroke="#F4F6F9" stroke-width="1.6"/><path d="M8.5 8v6.2c0 1.4.9 2.3 2.1 2.3 1.2 0 2-.7 2.4-1.5V8M15.5 8v8" stroke="#F4F6F9" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  arcore: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M20.5 12.2c0-.7-.1-1.3-.2-2H12v3.8h4.8c-.2 1.1-.8 2.1-1.8 2.7v2.3h2.9c1.7-1.5 2.6-3.9 2.6-6.8z" fill="#4285F4"/><path d="M12 21c2.4 0 4.4-.8 5.9-2.1l-2.9-2.3c-.8.5-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H4v2.3A9 9 0 0012 21z" fill="#34A853"/><path d="M7 13.8a5.4 5.4 0 010-3.5V8H4a9 9 0 000 8.1l3-2.3z" fill="#FBBC05"/><path d="M12 6.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 004 8l3 2.3c.7-2.1 2.7-3.7 5-3.7z" fill="#EA4335"/></svg>`,
  arkit: `<svg viewBox="0 0 24 24" width="18" height="18" fill="#F4F6F9"><path d="M16.4 12.7c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3.1-1.7-1.3-.1-2.5.8-3.2.8s-1.7-.8-2.8-.7c-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1 8.5.7 1 1.5 2.2 2.6 2.1 1 0 1.4-.7 2.7-.7s1.6.7 2.7.6c1.1 0 1.9-1 2.6-2 .8-1.2 1.1-2.3 1.2-2.4-.1-.1-2-.8-2-3zm-2-6.2c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"/></svg>`,
  opencv: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke-width="2.4"><circle cx="12" cy="7" r="3.4" stroke="#EA4335"/><circle cx="7" cy="16.2" r="3.4" stroke="#34A853"/><circle cx="17" cy="16.2" r="3.4" stroke="#4285F4"/></svg>`,
  python: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke-width="1.8"><path d="M12 3c-3.8 0-3.6 1.7-3.6 1.7V7h3.8v1H6.6S4 7.7 4 12s2.3 4.2 2.3 4.2H8v-2s-.1-2.3 2.2-2.3h3.8s2.1 0 2.1-2V5.3S16.3 3 12 3z" stroke="#3776AB" fill="#3776AB" fill-opacity="0.25"/><path d="M12 21c3.8 0 3.6-1.7 3.6-1.7V17h-3.8v-1h5.6S20 16.3 20 12s-2.3-4.2-2.3-4.2H16v2s.1 2.3-2.2 2.3H10s-2.1 0-2.1 2v4.6S7.7 21 12 21z" stroke="#FFD43B" fill="#FFD43B" fill-opacity="0.25"/></svg>`,
  yolo: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#7CE8FF" stroke-width="1.8"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M15 5h4v4M5 19v-4h4" stroke="#D4AF6A"/><circle cx="12" cy="12" r="2.2" fill="#7CE8FF"/></svg>`,
  mediapipe: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#7CE8FF" stroke-width="1.8"><circle cx="12" cy="5.5" r="2"/><circle cx="6.5" cy="12" r="2"/><circle cx="17.5" cy="12" r="2"/><circle cx="12" cy="18.5" r="2"/><path d="M10.5 7L8 10.5M13.5 7L16 10.5M8 13.5l2.5 3.5M16 13.5l-2.5 3.5" stroke="#D4AF6A"/></svg>`,
  threejs: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F4F6F9" stroke-width="1.6"><polygon points="12 3 21 19 3 19"/><polygon points="12 11 16.5 19 7.5 19" stroke="#7CE8FF"/><line x1="12" y1="3" x2="12" y2="11"/></svg>`,
  webgl: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="2.5" y="5" width="19" height="14" rx="3" stroke="#7CE8FF" stroke-width="1.6"/><text x="12" y="14.5" font-size="6.4" text-anchor="middle" fill="#F4F6F9" font-family="monospace" font-weight="700">GL</text></svg>`,
  js: `<svg viewBox="0 0 24 24" width="18" height="18"><rect x="3" y="3" width="18" height="18" rx="3" fill="#F7DF1E"/><text x="13" y="17.5" font-size="9.5" text-anchor="middle" fill="#111" font-family="sans-serif" font-weight="800">JS</text></svg>`,
  csharp: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12 2.2 20.5 7.1 20.5 16.9 12 21.8 3.5 16.9 3.5 7.1" fill="#68217A"/><text x="12" y="15.2" font-size="8.2" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">C#</text></svg>`,
  blender: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="13.5" cy="13.5" r="5" stroke="#F5792A" stroke-width="2"/><circle cx="13.5" cy="13.5" r="1.8" fill="#4285F4"/><path d="M9.5 10.5L4.5 7M12.5 8.6L8 4.5" stroke="#F5792A" stroke-width="2" stroke-linecap="round"/></svg>`,
  figma: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M8.5 3h3.5v6H8.5a3 3 0 110-6z" fill="#F24E1E"/><path d="M12 3h3.5a3 3 0 110 6H12V3z" fill="#FF7262"/><path d="M8.5 9H12v6H8.5a3 3 0 110-6z" fill="#A259FF"/><circle cx="15" cy="12" r="3" fill="#1ABCFE"/><path d="M8.5 15H12v3a3 3 0 11-3.5-3z" fill="#0ACF83"/></svg>`,
  git: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="12" y="2.5" width="13.4" height="13.4" rx="2.2" transform="rotate(45 12 2.5)" fill="#F05032"/><circle cx="12" cy="8.5" r="1.6" fill="#fff"/><circle cx="12" cy="15.5" r="1.6" fill="#fff"/><circle cx="15.5" cy="12" r="1.6" fill="#fff"/><path d="M12 10v4M12 10l2.5 1.5" stroke="#fff" stroke-width="1.3"/></svg>`,
  socket: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="12" cy="12" r="9" stroke="#F4F6F9" stroke-width="1.7"/><path d="M13 6.8L8.8 13h3.3L11 17.2 15.2 11h-3.3L13 6.8z" fill="#7CE8FF"/></svg>`,
  gamepad: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#D4AF6A" stroke-width="1.7"><rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r="0.8" fill="#7CE8FF"/><circle cx="17.5" cy="13" r="0.8" fill="#D4AF6A"/></svg>`,
  ai: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#7CE8FF" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><circle cx="5.5" cy="7" r="1.6"/><circle cx="18.5" cy="7" r="1.6"/><circle cx="5.5" cy="17" r="1.6"/><circle cx="18.5" cy="17" r="1.6"/><path d="M7 8l3 2.2M17 8l-3 2.2M7 16l3-2.2M17 16l-3-2.2" stroke="#D4AF6A"/></svg>`,
  default: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#7CE8FF" stroke-width="1.8"><polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5"/></svg>`,
};

export function getTechLogo(name) {
  const n = String(name || '').toLowerCase();
  if (n.includes('unity')) return TECH_LOGOS.unity;
  if (n.includes('unreal')) return TECH_LOGOS.unreal;
  if (n.includes('arcore') || n.includes('ar foundation')) return TECH_LOGOS.arcore;
  if (n.includes('arkit') || n.includes('ios')) return TECH_LOGOS.arkit;
  if (n.includes('opencv')) return TECH_LOGOS.opencv;
  if (n.includes('python')) return TECH_LOGOS.python;
  if (n.includes('yolo')) return TECH_LOGOS.yolo;
  if (n.includes('mediapipe')) return TECH_LOGOS.mediapipe;
  if (n.includes('three')) return TECH_LOGOS.threejs;
  if (n.includes('webgl') || n.includes('glsl') || n.includes('shader')) return TECH_LOGOS.webgl;
  if (n.includes('javascript') || n.includes('html') || n.includes('css')) return TECH_LOGOS.js;
  if (n.includes('c#')) return TECH_LOGOS.csharp;
  if (n.includes('blender') || n.includes('adobe')) return TECH_LOGOS.blender;
  if (n.includes('figma')) return TECH_LOGOS.figma;
  if (n.includes('git')) return TECH_LOGOS.git;
  if (n.includes('socket') || n.includes('rest') || n.includes('api')) return TECH_LOGOS.socket;
  if (n.includes('steam') || n.includes('quest') || n.includes('game') || n.includes('fps') || n.includes('physics')) return TECH_LOGOS.gamepad;
  if (n.includes('ai') || n.includes('ml') || n.includes('tracking') || n.includes('calibration')) return TECH_LOGOS.ai;
  return TECH_LOGOS.default;
}

export const MATRIX_HIGHLIGHTS = [
  { label: 'Unity', key: 'unity' },
  { label: 'Unreal Engine', key: 'unreal' },
  { label: 'ARCore', key: 'arcore' },
  { label: 'ARKit', key: 'arkit' },
  { label: 'OpenCV', key: 'opencv' },
  { label: 'Python', key: 'python' },
  { label: 'Three.js', key: 'threejs' },
  { label: 'C#', key: 'csharp' },
];
