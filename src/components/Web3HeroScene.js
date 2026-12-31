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

    // Warm sacred saffron-gold reflection directly beneath the glowing राम & Flying Hanuman Ji
    float distCenter = length(vWorldPos.xz - vec2(4.0, -2.2));
    float auraGlow = exp(-distCenter * 0.125);

    vec3 baseWater = vec3(0.018, 0.022, 0.036);
    vec3 saffron = vec3(1.0, 0.62, 0.22);
    vec3 gold = vec3(0.95, 0.78, 0.44);
    vec3 ice = vec3(0.55, 0.88, 1.0);

    vec3 col = mix(baseWater, vec3(0.11, 0.075, 0.045), auraGlow * 0.8);
    col += mix(saffron, gold, fresnel) * auraGlow * 0.28 * (0.45 + fresnel);

    vec3 H1 = normalize(V + normalize(vec3(0.45, 0.34, -0.82)));
    float specSun = pow(max(dot(N, H1), 0.0), 110.0);
    float specSoft = pow(max(dot(N, H1), 0.0), 16.0);
    col += gold * (specSun * 1.15 + specSoft * 0.18);
    col += mix(ice, gold, 0.45) * vRipple * 0.48;
    col += mix(saffron, vec3(1.0), 0.35) * vCrest * 0.08 * fresnel;

    float fogDist = length(uCameraPos - vWorldPos);
    float fog = 1.0 - exp(-pow(fogDist * 0.026, 2.0));
    col = mix(col, vec3(0.02, 0.022, 0.032), clamp(fog, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Crisp Luminous Glass Particle Shaders
const GLASS_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vShimmer;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 1.4 + aPhase * 6.28318) * 0.032;
    pos.z += cos(uTime * 1.05 + aPhase * 8.0) * 0.028;

    vec2 diff = pos.xy - uPointer;
    float d = length(diff);
    if (d < 1.2 && d > 0.001) {
      float force = (1.0 - d / 1.2) * 0.32;
      pos.xy += (diff / d) * force;
      pos.z += force * 0.55;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = 24.0 / max(1.0, -mvPos.z);
    vShimmer = 0.8 + 0.2 * sin(uTime * 2.5 + aPhase * 17.0);
    gl_PointSize = clamp(aSize * depthScale * vShimmer, 2.0, 10.0);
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
    // Bright glass-spark core + soft refractive aura
    float core = smoothstep(0.28, 0.0, r);
    float halo = smoothstep(0.5, 0.06, r) * 0.65;
    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.55);
    gl_FragColor = vec4(col, (core + halo) * vShimmer);
  }
`;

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
      col = clamp(max(col, vec3(0.0)), 0.0, 1.0);
      float dist = length(dir);
      col *= smoothstep(1.12, 0.36, dist);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

/**
 * Pure Procedural Glass-Particle Artwork (NO flat JPG pasted image!):
 * 1. Glowing sacred Devanagari "राम" calligraphy right above the reflective water
 * 2. Dense, high-clarity heroic Flying Hanuman Ji carrying the Sanjeevani mountain
 *    + gada + crown + sweeping tail + flowing cape (all shifted RIGHT so zero overlap!)
 * 3. Luminous golden & ice-cyan glass ember trail behind the flight arc
 */
function buildSacredParticleData() {
  const positions = [];
  const colors = [];
  const sizes = [];
  const phases = [];

  const push = (x, y, z, r, g, b, size) => {
    positions.push(x, y, z);
    colors.push(r, g, b);
    sizes.push(size);
    phases.push(Math.random());
  };

  // --- 1. Sacred "राम" glowing right above the reflective golden water ---
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 420;
  tCanvas.height = 170;
  const tCtx = tCanvas.getContext('2d');
  tCtx.fillStyle = '#000';
  tCtx.fillRect(0, 0, 420, 170);
  tCtx.fillStyle = '#fff';
  tCtx.textAlign = 'center';
  tCtx.textBaseline = 'middle';
  tCtx.font = '700 132px "Noto Sans Devanagari", "Nirmala UI", "Mangal", serif';
  tCtx.fillText('राम', 210, 92);

  const tData = tCtx.getImageData(0, 0, 420, 170).data;
  for (let y = 0; y < 170; y += 3) {
    for (let x = 0; x < 420; x += 3) {
      const i = (y * 420 + x) * 4;
      if (tData[i] > 110) {
        const px = 4.05 + (x / 420 - 0.5) * 3.2;
        const py = 1.45 + (0.5 - y / 170) * 1.45;
        const pz = -2.0 + (Math.random() - 0.5) * 0.16;
        const t = x / 420;
        push(px, py, pz, 1.0, 0.68 + t * 0.24, 0.26 + t * 0.34, 2.4 + Math.random() * 1.2);
      }
    }
  }

  // --- 2. Dense, Crystal-Clear Flying Hanuman Ji Glass-Particle Sculpture ---
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 520;
  hCanvas.height = 380;
  const ctx = hCanvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 520, 380);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Muscular heroic torso soaring diagonally upward-right
  ctx.beginPath();
  ctx.moveTo(185, 224);
  ctx.quadraticCurveTo(232, 162, 294, 126);
  ctx.quadraticCurveTo(324, 112, 342, 134);
  ctx.quadraticCurveTo(328, 174, 268, 214);
  ctx.quadraticCurveTo(222, 240, 185, 224);
  ctx.closePath();
  ctx.fill();

  // Head + distinct Mukut (crown)
  ctx.beginPath();
  ctx.arc(318, 102, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(300, 86);
  ctx.lineTo(320, 44);
  ctx.lineTo(338, 86);
  ctx.closePath();
  ctx.fill();

  // Raised right arm lifting glowing Sanjeevani mountain peak high
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(308, 126);
  ctx.quadraticCurveTo(352, 92, 396, 86);
  ctx.stroke();

  // Crisp glowing Sanjeevani mountain peak (ice-cyan crystal particles)
  ctx.beginPath();
  ctx.moveTo(348, 72);
  ctx.lineTo(382, 22);
  ctx.lineTo(404, 48);
  ctx.lineTo(426, 18);
  ctx.lineTo(462, 72);
  ctx.closePath();
  ctx.fill();

  // Back arm carrying iconic golden Gada (mace)
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(286, 146);
  ctx.quadraticCurveTo(238, 122, 192, 134);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(192, 134);
  ctx.lineTo(132, 100);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(122, 96, 18, 0, Math.PI * 2);
  ctx.fill();

  // Bent heroic flying leg & extended trailing leg
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(212, 224);
  ctx.quadraticCurveTo(162, 252, 102, 274);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(232, 226);
  ctx.quadraticCurveTo(260, 270, 218, 312);
  ctx.stroke();

  // Iconic sweeping upward curved tail
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(186, 224);
  ctx.bezierCurveTo(106, 232, 62, 174, 102, 122);
  ctx.bezierCurveTo(128, 88, 108, 58, 86, 48);
  ctx.stroke();

  // Flowing sacred saffron uttariya / cape ribbon
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(294, 138);
  ctx.bezierCurveTo(222, 178, 140, 176, 62, 236);
  ctx.stroke();

  const hData = ctx.getImageData(0, 0, 520, 380).data;
  // Tight 3px sampling = MUCH denser, clearer, instantly recognizable silhouette!
  for (let y = 0; y < 380; y += 3) {
    for (let x = 0; x < 520; x += 3) {
      const i = (y * 520 + x) * 4;
      if (hData[i] > 110) {
        const px = 4.25 + (x / 520 - 0.5) * 5.1;
        const py = 4.35 + (0.5 - y / 380) * 3.7;
        const pz = -2.4 + (Math.random() - 0.5) * 0.22;

        const isMountain = y < 78 && x > 340;
        const isGada = x < 146 && y < 120;
        if (isMountain) {
          push(px, py, pz, 0.55 + Math.random() * 0.3, 0.94, 1.0, 2.5 + Math.random() * 1.1);
        } else if (isGada) {
          push(px, py, pz, 1.0, 0.86, 0.42, 2.4 + Math.random() * 1.0);
        } else {
          // Bright luminous saffron-gold glass silhouette
          const w = Math.random();
          push(px, py, pz, 1.0, 0.68 + w * 0.24, 0.24 + w * 0.36, 2.25 + Math.random() * 0.95);
        }
      }
    }
  }

  // --- 3. Subtle ambient glass stardust trail ---
  for (let i = 0; i < 240; i++) {
    const u = Math.random();
    const px = 0.6 + u * 6.8 + (Math.random() - 0.5) * 1.4;
    const py = 1.0 + Math.pow(u, 0.85) * 5.0 + (Math.random() - 0.5) * 1.2;
    const pz = -3.8 + (Math.random() - 0.5) * 2.6;
    if (i % 3 === 0) {
      push(px, py, pz, 0.52, 0.9, 1.0, 1.6 + Math.random() * 1.2);
    } else {
      push(px, py, pz, 1.0, 0.72 + Math.random() * 0.2, 0.3, 1.6 + Math.random() * 1.2);
    }
  }

  return { positions, colors, sizes, phases };
}

export function mountWeb3HeroScene(container) {
  if (!container) return () => {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'w3-hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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
  const baseCam = new THREE.Vector3(-0.65, 2.55, 10.8);
  const baseTarget = new THREE.Vector3(1.95, 2.55, -2.2);
  camera.position.copy(baseCam);
  camera.lookAt(baseTarget);

  scene.add(new THREE.HemisphereLight('#ffd59e', '#080b12', 0.65));

  // 1. Dark Reflective Interactive GLSL Water Floor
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
  scene.add(new THREE.Mesh(waterGeo, waterMat));

  // 2. Dense Pure Glass-Particle Flying Hanuman Ji & "राम"
  const data = buildSacredParticleData();
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  particleGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(data.colors, 3));
  particleGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(data.sizes, 1));
  particleGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(data.phases, 1));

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

  // 3. Selective Bloom + Scroll-Velocity Radial Motion Blur
  const rw0 = container.clientWidth || window.innerWidth;
  const rh0 = container.clientHeight || window.innerHeight;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(rw0, rh0), 0.3, 0.52, 0.72);
  composer.addPass(bloomPass);
  const blurPass = new ShaderPass(MOTION_BLUR_SHADER);
  composer.addPass(blurPass);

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
    pointerWorld.set(nx * 5.2 + 2.8, ny * 3.8 + 2.9);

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

  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    smX += (ptrX - smX) * Math.min(1, delta * 3.5);
    smY += (ptrY - smY) * Math.min(1, delta * 3.5);
    smoothPointerWorld.lerp(pointerWorld, Math.min(1, delta * 7.0));

    scrollVelocity *= Math.pow(0.06, delta);
    const targetFov = 44 + (reducedMotion ? 0 : scrollVelocity * 6.0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 8.0);
    camera.updateProjectionMatrix();

    camera.position.set(
      baseCam.x + smX * 0.45,
      baseCam.y + smY * 0.22 + scrollT * 0.55,
      baseCam.z - scrollT * 3.2
    );
    camera.lookAt(baseTarget.x + smX * 0.18, baseTarget.y + smY * 0.14, baseTarget.z);

    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (ripples[i].w > 0.001) {
        ripples[i].z += delta;
        if (ripples[i].z > 4.2) ripples[i].w = 0;
      }
    }

    waterMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    waterMat.uniforms.uCameraPos.value.copy(camera.position);
    particleMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    blurPass.uniforms.uBlur.value = reducedMotion ? 0 : scrollVelocity * 0.013;

    if (!reducedMotion) {
      sculpture.position.y = Math.sin(t * 0.95) * 0.12;
    }

    composer.render();
  }

  tick();

  return () => {
    disposed = true;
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
