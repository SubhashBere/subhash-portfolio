/**
 * Detects device capabilities, reduced-motion preference, and optimal initial rendering tier.
 */
export function detectDeviceProfile() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallScreen = window.innerWidth < 768;
  const hardwareConcurrency = navigator.hardwareConcurrency || 4;
  const deviceMemory = navigator.deviceMemory || 8;
  const dpr = window.devicePixelRatio || 1;

  let initialTier = 'high';
  if (prefersReducedMotion || isSmallScreen || hardwareConcurrency <= 4 || deviceMemory <= 4) {
    initialTier = isSmallScreen || deviceMemory <= 2 ? 'performance' : 'balanced';
  }

  return {
    prefersReducedMotion,
    isSmallScreen,
    hardwareConcurrency,
    deviceMemory,
    dpr,
    initialTier,
  };
}

export const QUALITY_PRESETS = {
  high: {
    label: 'High',
    maxDpr: 2,
    waterSegments: 160,
    waveOctaves: 4,
    particleCount: 240,
    shadows: true,
  },
  balanced: {
    label: 'Balanced',
    maxDpr: 1.5,
    waterSegments: 104,
    waveOctaves: 3,
    particleCount: 120,
    shadows: false,
  },
  performance: {
    label: 'Performance',
    maxDpr: 1,
    waterSegments: 64,
    waveOctaves: 2,
    particleCount: 56,
    shadows: false,
  },
};
