import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const MAX_RIPPLES = 8;

const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec4 uRipples[${MAX_RIPPLES}];

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;
  varying float vRipple;

  vec3 wave(vec2 p, vec2 dir, float amp, float len, float spd, float t) {
    float k = 6.2831853 / len;
    vec2 d = normalize(dir);
    float f = k * (dot(d, p) - spd * t);
    float h = amp * sin(f);
    float dh = amp * k * cos(f);
    return vec3(h, dh * d.x, dh * d.y);
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 p = wp.xz;

    vec3 w = vec3(0.0);
    w += wave(p, vec2(0.84, 0.54), 0.085, 10.5, 0.72, uTime);
    w += wave(p, vec2(-0.62, 0.78), 0.06, 6.4, 0.95, uTime);
    w += wave(p, vec2(0.32, -0.94), 0.036, 3.8, 1.25, uTime);

    float rH = 0.0;
    float rDx = 0.0;
    float rDz = 0.0;
    float energy = 0.0;

    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRipples[i];
      if (r.w > 0.001) {
        vec2 diff = p - r.xy;
        float dist = length(diff);
        float front = r.z * 4.2;
        float df = dist - front;
        float env = exp(-df * df * 1.15) * exp(-r.z * 0.85) * r.w;
        float ph = df * 5.8;
        rH += sin(ph) * 0.14 * env;
        float dh = cos(ph) * 5.8 * 0.14 * env;
        vec2 dir = dist > 0.001 ? diff / dist : vec2(0.0);
        rDx += dh * dir.x;
        rDz += dh * dir.y;
        energy += env;
      }
    }

    wp.y += w.x + rH;
    vNormal = normalize(vec3(-(w.y + rDx * 1.5), 1.0, -(w.z + rDz * 1.5)));
    vWorldPos = wp.xyz;
    vCrest = smoothstep(0.04, 0.18, w.x + rH);
    vRipple = clamp(energy, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCameraPos;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;
  varying float vRipple;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);

    float mx = cos(vWorldPos.x * 2.4 + uTime * 1.1) * sin(vWorldPos.z * 2.8 - uTime * 0.9) * 0.045;
    float mz = sin(vWorldPos.x * 2.9 - uTime * 1.0) * cos(vWorldPos.z * 2.2 + uTime * 1.0) * 0.045;
    N = normalize(N + vec3(mx, 0.0, mz));

    float NoV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 4.2);

    // Warm sacred saffron-gold & cool twilight reflection beneath the flying Hanuman Ji & राम emblem
    float distCenter = length(vWorldPos.xz - vec2(5.65, -2.2));
    float auraGlow = exp(-distCenter * 0.125);

    vec3 baseWater = vec3(0.018, 0.022, 0.036);
    vec3 saffron = vec3(1.0, 0.62, 0.22);
    vec3 gold = vec3(0.95, 0.78, 0.44);
    vec3 ice = vec3(0.55, 0.88, 1.0);

    vec3 col = mix(baseWater, vec3(0.11, 0.075, 0.05), auraGlow * 0.78);
    col += mix(saffron, gold, fresnel) * auraGlow * 0.24 * (0.45 + fresnel);

    vec3 H1 = normalize(V + normalize(vec3(0.35, 0.34, -0.87)));
    vec3 H2 = normalize(V + normalize(vec3(-0.62, 0.26, -0.74)));
    float specSun = pow(max(dot(N, H1), 0.0), 110.0);
    float specSoft = pow(max(dot(N, H1), 0.0), 16.0);
    float specIce = pow(max(dot(N, H2), 0.0), 90.0);

    col += gold * (specSun * 1.15 + specSoft * 0.16);
    col += ice * specIce * 0.65;
    col += mix(saffron, vec3(1.0), 0.35) * vCrest * 0.08 * fresnel;
    col += mix(ice, gold, 0.45) * vRipple * 0.46;

    float fogDist = length(uCameraPos - vWorldPos);
    float fog = 1.0 - exp(-pow(fogDist * 0.027, 2.0));
    col = mix(col, vec3(0.02, 0.022, 0.032), clamp(fog, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Glass Particle Vertex & Fragment Shaders
const GLASS_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aInteractive;

  uniform float uTime;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vShimmer;

  void main() {
    vec3 pos = position;

    // Gentle living hover breathing wave
    float breathe = sin(uTime * 1.45 + aPhase * 6.28318) * (0.015 + aInteractive * 0.032);
    pos.y += breathe;
    pos.z += cos(uTime * 1.1 + aPhase * 8.0) * (0.012 + aInteractive * 0.026);

    // Only scatter interactive particles (Flying Hanuman / embers) — NEVER scatter sacred राम!
    if (aInteractive > 0.5) {
      vec2 diff = pos.xy - uPointer;
      float d = length(diff);
      if (d < 1.25 && d > 0.001) {
        float force = (1.0 - d / 1.25) * 0.28;
        pos.xy += (diff / d) * force;
        pos.z += force * 0.5;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = 24.0 / max(1.0, -mvPos.z);
    vShimmer = 0.82 + 0.18 * sin(uTime * 2.4 + aPhase * 15.0);
    gl_PointSize = clamp(aSize * depthScale * vShimmer, 1.5, 9.5);
    vColor = aColor;
  }
`;

const GLASS_PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vShimmer;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r = length(uv);
    if (r > 0.5) discard;
    // Crisp refractive glass spark core + luminous soft halo
    float core = smoothstep(0.24, 0.0, r);
    float halo = smoothstep(0.5, 0.06, r) * 0.62;
    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.65);
    gl_FragColor = vec4(col, (core + halo) * vShimmer * 0.92);
  }
`;

// Post-processing Scroll-Velocity Radial Motion Blur + Subtle Film Grade
const MOTION_BLUR_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uBlur: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uBlur;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - 0.5;
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      if (uBlur > 0.0004) {
        vec3 acc = col;
        for (int i = 1; i <= 5; i++) {
          float s = float(i) * uBlur;
          acc += texture2D(tDiffuse, vUv - dir * s).rgb;
        }
        col = acc / 6.0;
      }

      // Soft warm-obsidian cinema grade (strictly clamped to avoid clipping artifacts)
      col = clamp(max(col, vec3(0.0)), 0.0, 1.0);
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col *= mix(vec3(0.95, 0.97, 1.02), vec3(1.04, 0.99, 0.93), smoothstep(0.15, 0.85, luma));

      // Gentle vignette focusing the viewer on the sacred sculpture & headline
      float dist = length(dir);
      col *= smoothstep(1.08, 0.34, dist);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

/**
 * Generates artistic glass particles for:
 * 1. Glowing sacred Devanagari "राम" emblem
 * 2. Stylized soaring Hanuman Ji silhouette carrying the Sanjeevani mountain peak
 * 3. Luminous sweeping saffron/gold/ice ember trail behind the flight arc
 */
function buildSacredParticleData() {
  const positions = [];
  const colors = [];
  const sizes = [];
  const phases = [];
  const interactives = [];

  const pushParticle = (x, y, z, r, g, b, size, interactive = 1.0) => {
    positions.push(x, y, z);
    colors.push(r, g, b);
    sizes.push(size);
    phases.push(Math.random());
    interactives.push(interactive);
  };

  // --- 1. Sample LARGE, NON-INTERACTIVE sacred "राम" calligraphy into luminous glass particles ---
  const textCanvas = document.createElement('canvas');
  textCanvas.width = 520;
  textCanvas.height = 220;
  const tCtx = textCanvas.getContext('2d');
  tCtx.fillStyle = '#000';
  tCtx.fillRect(0, 0, 520, 220);
  tCtx.fillStyle = '#fff';
  tCtx.textAlign = 'center';
  tCtx.textBaseline = 'middle';
  tCtx.font = '700 172px "Noto Sans Devanagari", "Nirmala UI", "Mangal", serif';
  tCtx.fillText('राम', 260, 118);

  const tData = tCtx.getImageData(0, 0, 520, 220).data;
  for (let y = 0; y < 220; y += 3) {
    for (let x = 0; x < 520; x += 3) {
      const idx = (y * 520 + x) * 4;
      if (tData[idx] > 100) {
        const px = 5.55 + (x / 520 - 0.5) * 5.6;
        const py = 1.62 + (0.5 - y / 220) * 2.38;
        const pz = -2.0 + (Math.random() - 0.5) * 0.14;
        const t = x / 520;
        const r = 1.0;
        const g = 0.7 + t * 0.24;
        const b = 0.28 + t * 0.34;
        pushParticle(px, py, pz, r, g, b, 2.9 + Math.random() * 1.1, 0.0);
      }
    }
  }

  // --- 2. Sample stylized heroic Flying Hanuman Ji carrying Sanjeevani silhouette ---
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 480;
  hCanvas.height = 360;
  const hCtx = hCanvas.getContext('2d');
  hCtx.fillStyle = '#000';
  hCtx.fillRect(0, 0, 480, 360);
  hCtx.fillStyle = '#fff';
  hCtx.strokeStyle = '#fff';

  // Graceful ascending silhouette (artistic minimal ink-sculpture form)
  // Flowing heroic body leaning diagonally upward-right
  hCtx.beginPath();
  hCtx.moveTo(155, 222); // back hip
  hCtx.quadraticCurveTo(212, 162, 272, 128); // arched torso
  hCtx.quadraticCurveTo(298, 114, 314, 134); // chest
  hCtx.quadraticCurveTo(266, 178, 206, 232); // lower torso
  hCtx.closePath();
  hCtx.fill();

  // Head & small pointed mukut (crown)
  hCtx.beginPath();
  hCtx.arc(286, 108, 22, 0, Math.PI * 2);
  hCtx.fill();
  hCtx.beginPath();
  hCtx.moveTo(272, 92);
  hCtx.lineTo(292, 62);
  hCtx.lineTo(304, 94);
  hCtx.closePath();
  hCtx.fill();

  // Raised right arm lifting glowing Sanjeevani mountain peak
  hCtx.lineWidth = 18;
  hCtx.lineCap = 'round';
  hCtx.beginPath();
  hCtx.moveTo(278, 130);
  hCtx.quadraticCurveTo(318, 92, 358, 86);
  hCtx.stroke();

  // Sanjeevani mountain peak hovering above palm
  hCtx.beginPath();
  hCtx.moveTo(316, 76);
  hCtx.lineTo(348, 34);
  hCtx.lineTo(368, 52);
  hCtx.lineTo(384, 30);
  hCtx.lineTo(414, 76);
  hCtx.closePath();
  hCtx.fill();

  // Extended left arm trailing gracefully with Gada silhouette
  hCtx.lineWidth = 15;
  hCtx.beginPath();
  hCtx.moveTo(256, 146);
  hCtx.quadraticCurveTo(216, 126, 178, 136);
  hCtx.stroke();
  hCtx.beginPath();
  hCtx.moveTo(182, 134);
  hCtx.lineTo(132, 106);
  hCtx.stroke();
  hCtx.beginPath();
  hCtx.arc(124, 102, 13, 0, Math.PI * 2);
  hCtx.fill();

  // Soaring bent forward leg & trailing back leg
  hCtx.lineWidth = 20;
  hCtx.beginPath();
  hCtx.moveTo(192, 224);
  hCtx.quadraticCurveTo(148, 250, 96, 266);
  hCtx.stroke();
  hCtx.beginPath();
  hCtx.moveTo(205, 226);
  hCtx.quadraticCurveTo(222, 264, 186, 294);
  hCtx.stroke();

  // Iconic graceful sweeping tail curve
  hCtx.lineWidth = 9;
  hCtx.beginPath();
  hCtx.moveTo(162, 224);
  hCtx.bezierCurveTo(96, 230, 56, 180, 94, 134);
  hCtx.bezierCurveTo(118, 104, 104, 76, 84, 68);
  hCtx.stroke();

  // Flowing Uttariya / cape arc
  hCtx.lineWidth = 7;
  hCtx.beginPath();
  hCtx.moveTo(262, 140);
  hCtx.bezierCurveTo(204, 178, 124, 176, 60, 226);
  hCtx.stroke();

  const hData = hCtx.getImageData(0, 0, 480, 360).data;
  for (let y = 0; y < 360; y += 3) {
    for (let x = 0; x < 480; x += 3) {
      const idx = (y * 480 + x) * 4;
      if (hData[idx] > 95) {
        const px = 5.15 + (x / 480 - 0.5) * 5.6;
        const py = 4.25 + (0.5 - y / 360) * 4.05;
        const pz = -2.8 + (Math.random() - 0.5) * 0.32;

        // Sanjeevani mountain peak glows crisp Ice-Cyan & Crystal; figure glows bright Saffron/Gold Glass!
        const isMountain = y < 86 && x > 305;
        if (isMountain) {
          pushParticle(px, py, pz, 0.62 + Math.random() * 0.28, 0.94, 1.0, 2.4 + Math.random() * 1.3);
        } else {
          const warmMix = Math.random();
          pushParticle(
            px,
            py,
            pz,
            1.0,
            0.72 + warmMix * 0.24,
            0.3 + warmMix * 0.48,
            2.2 + Math.random() * 1.35
          );
        }
      }
    }
  }

  // --- 3. Sweeping Luminous Flight Ember & Glass Stardust Trail ---
  for (let i = 0; i < 360; i++) {
    const u = Math.random();
    const px = 1.6 + u * 6.8 + (Math.random() - 0.5) * 1.2;
    const py = 1.1 + Math.pow(u, 0.85) * 4.8 + (Math.random() - 0.5) * 1.1;
    const pz = -4.2 + (Math.random() - 0.5) * 2.8;
    const isIce = i % 3 === 0;
    if (isIce) {
      pushParticle(px, py, pz, 0.52, 0.9, 1.0, 1.2 + Math.random() * 1.2);
    } else {
      pushParticle(px, py, pz, 1.0, 0.72 + Math.random() * 0.22, 0.32, 1.2 + Math.random() * 1.4);
    }
  }

  return { positions, colors, sizes, phases, interactives };
}

/**
 * Hero 3D World (Web3HeroScene.js)
 * Features:
 * - Glass-particle Flying Hanuman Ji carrying Sanjeevani peak
 * - Glowing sacred Devanagari "राम" emblem hovering above reflective water
 * - Interactive dark reflective GLSL water shader with hover/click ripples
 * - Selective UnrealBloomPass + Scroll-Velocity Radial Motion Blur post-processing
 */
export function mountWeb3HeroScene(container) {
  if (!container) return () => {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'w3-hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.remove();
    return () => {};
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050608');
  scene.fog = new THREE.FogExp2('#050608', 0.025);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 140);
  const baseCam = new THREE.Vector3(-0.3, 2.65, 11.4);
  const baseTarget = new THREE.Vector3(2.8, 2.55, -2.5);
  camera.position.copy(baseCam);
  camera.lookAt(baseTarget);

  // Subtle atmospheric lights
  scene.add(new THREE.HemisphereLight('#ffd59e', '#080b12', 0.65));
  const auraLight = new THREE.PointLight('#ff9e3d', 34, 40, 1.4);
  auraLight.position.set(5.1, 4.2, -2.6);
  scene.add(auraLight);

  // 1. Dark Reflective Interactive GLSL Water Floor (optimized 84x84 mesh)
  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, 10, 0));
  const waterGeo = new THREE.PlaneGeometry(110, 110, 84, 84);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uRipples: { value: ripples },
      uCameraPos: { value: camera.position.clone() },
    },
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0;
  scene.add(water);

  // 2. Glass-Particle Flying Hanuman Ji & Sacred "राम" Sculpture
  const data = buildSacredParticleData();
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  particleGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(data.colors, 3));
  particleGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(data.sizes, 1));
  particleGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(data.phases, 1));
  particleGeo.setAttribute('aInteractive', new THREE.Float32BufferAttribute(data.interactives, 1));

  const pointerWorld = new THREE.Vector2(99, 99);
  const smoothPointerWorld = new THREE.Vector2(99, 99);

  const particleMat = new THREE.ShaderMaterial({
    vertexShader: GLASS_PARTICLE_VERT,
    fragmentShader: GLASS_PARTICLE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPointer: { value: smoothPointerWorld },
    },
  });
  const sculpture = new THREE.Points(particleGeo, particleMat);
  scene.add(sculpture);

  // 3. Selective Bloom + Scroll-Velocity Radial Motion Blur Post-Processing
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.36, 0.58, 0.72);
  composer.addPass(bloomPass);

  const blurPass = new ShaderPass(MOTION_BLUR_SHADER);
  composer.addPass(blurPass);

  // Interaction & Scroll Velocity State
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const lastRipple = new THREE.Vector2(999, 999);
  let rippleIdx = 0;
  let ptrX = 0;
  let ptrY = 0;
  let smX = 0;
  let smY = 0;
  let scrollT = 0;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  function spawnRipple(x, z, strength = 0.9) {
    if (reducedMotion) return;
    ripples[rippleIdx].set(x, z, 0, strength);
    rippleIdx = (rippleIdx + 1) % MAX_RIPPLES;
  }

  function onPointerMove(e) {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    ptrX = nx;
    ptrY = ny;
    pointerWorld.set(nx * 5.2 + 2.1, ny * 3.8 + 2.7);

    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
      if (Math.hypot(hitPoint.x - lastRipple.x, hitPoint.z - lastRipple.y) > 0.72) {
        spawnRipple(hitPoint.x, hitPoint.z, 0.85);
        lastRipple.set(hitPoint.x, hitPoint.z);
      }
    }
  }

  function onPointerDown(e) {
    if (e.target.closest('a, button, input, textarea')) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
      spawnRipple(hitPoint.x, hitPoint.z, 1.5);
    }
  }

  function onScroll() {
    const y = window.scrollY;
    const vel = Math.min(1.0, Math.abs(y - lastScrollY) / 95);
    scrollVelocity = Math.max(scrollVelocity, vel);
    lastScrollY = y;
    scrollT = Math.max(0, Math.min(1, y / Math.max(1, window.innerHeight * 0.9)));
  }

  function resize() {
    const rw = container.clientWidth || window.innerWidth;
    const rh = container.clientHeight || window.innerHeight;
    renderer.setSize(rw, rh, false);
    composer.setPixelRatio(dpr);
    composer.setSize(rw, rh);
    bloomPass.resolution.set(rw, rh);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  const clock = new THREE.Clock();
  let rafId = null;
  let disposed = false;

  function onVisibility() {
    if (document.hidden) clock.stop();
    else clock.start();
  }
  document.addEventListener('visibilitychange', onVisibility);

  let isHeroVisible = true;
  const heroIo = new IntersectionObserver(
    ([entry]) => {
      isHeroVisible = Boolean(entry?.isIntersecting);
    },
    { rootMargin: '120px' }
  );
  heroIo.observe(container);

  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (!isHeroVisible) return;

    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    smX += (ptrX - smX) * Math.min(1, delta * 3.5);
    smY += (ptrY - smY) * Math.min(1, delta * 3.5);
    smoothPointerWorld.lerp(pointerWorld, Math.min(1, delta * 7.0));

    // Decay scroll velocity for silky motion blur & subtle FOV warp
    scrollVelocity *= Math.pow(0.06, delta);
    const targetFov = 44 + (reducedMotion ? 0 : scrollVelocity * 6.5);
    camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 8.0);
    camera.updateProjectionMatrix();

    const driftX = reducedMotion ? 0 : Math.sin(t * 0.24) * 0.26;
    const driftY = reducedMotion ? 0 : Math.cos(t * 0.19) * 0.12;
    camera.position.set(
      baseCam.x + driftX + smX * 0.6,
      baseCam.y + driftY + smY * 0.26 + scrollT * 0.65,
      baseCam.z - scrollT * 3.4
    );
    camera.lookAt(baseTarget.x + smX * 0.22, baseTarget.y + smY * 0.15, baseTarget.z);

    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (ripples[i].w > 0.001) {
        ripples[i].z += delta;
        if (ripples[i].z > 4.2) ripples[i].w = 0;
      }
    }

    waterMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    waterMat.uniforms.uCameraPos.value.copy(camera.position);
    particleMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    blurPass.uniforms.uBlur.value = reducedMotion ? 0 : scrollVelocity * 0.014;

    if (!reducedMotion) {
      sculpture.position.y = Math.sin(t * 0.9) * 0.12;
      auraLight.intensity = 24 + Math.sin(t * 1.8) * 5;
    }

    composer.render();
  }

  tick();

  return () => {
    disposed = true;
    heroIo.disconnect();
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
    bloomPass.dispose();
    composer.dispose();
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
    canvas.remove();
  };
}
