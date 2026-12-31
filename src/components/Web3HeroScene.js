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

    float distCenter = length(vWorldPos.xz - vec2(4.2, -2.2));
    float auraGlow = exp(-distCenter * 0.13);

    vec3 baseWater = vec3(0.018, 0.022, 0.036);
    vec3 saffron = vec3(1.0, 0.62, 0.22);
    vec3 gold = vec3(0.95, 0.78, 0.44);
    vec3 ice = vec3(0.55, 0.88, 1.0);

    vec3 col = mix(baseWater, vec3(0.11, 0.075, 0.045), auraGlow * 0.76);
    col += mix(saffron, gold, fresnel) * auraGlow * 0.24 * (0.45 + fresnel);

    vec3 H1 = normalize(V + normalize(vec3(0.45, 0.34, -0.82)));
    float specSun = pow(max(dot(N, H1), 0.0), 110.0);
    float specSoft = pow(max(dot(N, H1), 0.0), 16.0);
    col += gold * (specSun * 1.05 + specSoft * 0.16);
    col += mix(ice, gold, 0.45) * vRipple * 0.46;
    col += mix(saffron, vec3(1.0), 0.35) * vCrest * 0.07 * fresnel;

    float fogDist = length(uCameraPos - vWorldPos);
    float fog = 1.0 - exp(-pow(fogDist * 0.027, 2.0));
    col = mix(col, vec3(0.02, 0.022, 0.032), clamp(fog, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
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
 * Generates a crisp, watermark-free sacred circular "राम · राम · राम" mandala ring texture.
 */
function createRamMandalaTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle radial golden glow
  const glow = ctx.createRadialGradient(c, c, size * 0.14, c, c, size * 0.48);
  glow.addColorStop(0, 'rgba(255, 168, 64, 0.24)');
  glow.addColorStop(0.55, 'rgba(212, 175, 106, 0.09)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Concentric fine golden rings
  const ringRadii = [340, 392, 444];
  ringRadii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 1 ? 'rgba(255, 204, 128, 0.55)' : 'rgba(212, 175, 106, 0.32)';
    ctx.lineWidth = idx === 1 ? 2.2 : 1.2;
    ctx.stroke();
  });

  // Circular repeating "राम" mantra around the ring
  const mantraCount = 16;
  ctx.font = '700 32px "Noto Sans Devanagari", "Nirmala UI", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 210, 130, 0.88)';
  for (let i = 0; i < mantraCount; i++) {
    const angle = (i / mantraCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(c + Math.cos(angle) * 366, c + Math.sin(angle) * 366);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText('राम', 0, 0);
    ctx.restore();
  }

  // Outer smaller ring "राम"
  ctx.font = '600 22px "Noto Sans Devanagari", "Nirmala UI", serif';
  ctx.fillStyle = 'rgba(255, 176, 86, 0.62)';
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2 + 0.1;
    ctx.save();
    ctx.translate(c + Math.cos(angle) * 418, c + Math.sin(angle) * 418);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText('राम', 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Removes the pure white background from the clean Hanuman Ji reference artwork
 * so it floats seamlessly inside the dark obsidian 3D space!
 */
function createCleanHanumanTexture(onReady) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 768;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    // Smoothly convert white/ivory backdrop to transparent alpha while preserving warm saffron/gold/skin
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      const sat = max - min;

      // High-luminance, low-saturation pixels -> fade out smoothly
      if (min > 232 && sat < 24) {
        d[i + 3] = 0;
      } else if (min > 205 && sat < 28) {
        const fade = (232 - min) / 27;
        d[i + 3] = Math.round(d[i + 3] * Math.max(0, Math.min(1, fade)));
      }
    }

    // Soft bottom vignette fade so base blends into reflective water aura
    const fadeStart = h * 0.88;
    for (let y = Math.floor(fadeStart); y < h; y++) {
      const aMul = Math.max(0, 1 - (y - fadeStart) / (h - fadeStart));
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        d[idx + 3] = Math.round(d[idx + 3] * aMul);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    onReady(tex, w / h);
  };
  img.src = './images/hanuman-sacred.jpg';
}

/**
 * Hero 3D World (Web3HeroScene.js)
 * - Crystal-clear floating Hanuman Ji sacred artwork (right side — zero headline overlap!)
 * - Rotating 3D circular "राम · राम · राम" mandala ring behind him
 * - Interactive dark reflective GLSL water shader with hover/click ripples
 * - Shimmering glass stardust embers + UnrealBloomPass + Scroll-Velocity Radial Motion Blur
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
  renderer.toneMappingExposure = 1.05;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050608');
  scene.fog = new THREE.FogExp2('#050608', 0.025);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 140);
  const baseCam = new THREE.Vector3(-0.6, 2.35, 10.6);
  const baseTarget = new THREE.Vector3(1.85, 2.25, -2.2);
  camera.position.copy(baseCam);
  camera.lookAt(baseTarget);

  scene.add(new THREE.HemisphereLight('#ffd59e', '#080b12', 0.7));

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

  // 2. Sacred Centerpiece Group (strictly on the RIGHT so left headline is 100% clear!)
  const sacredGroup = new THREE.Group();
  sacredGroup.position.set(4.15, 2.75, -2.2);
  scene.add(sacredGroup);

  // Rotating circular "राम · राम · राम" mandala ring behind Hanuman Ji
  const mandalaTex = createRamMandalaTexture();
  const mandalaMat = new THREE.MeshBasicMaterial({
    map: mandalaTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), mandalaMat);
  mandalaMesh.position.z = -0.35;
  sacredGroup.add(mandalaMesh);

  // Crisp background-removed Hanuman Ji artwork plane
  let hanumanMesh = null;
  createCleanHanumanTexture((tex, aspect) => {
    const h = 5.4;
    const w = h * aspect;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    });
    hanumanMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    hanumanMesh.position.set(0, -0.1, 0.15);
    sacredGroup.add(hanumanMesh);
  });

  // 3. Delicate Shimmering Glass Ember Particles around Hanuman Ji
  const pCount = 160;
  const pPos = new Float32Array(pCount * 3);
  const pMeta = [];
  for (let i = 0; i < pCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.6 + Math.random() * 2.8;
    const x = Math.cos(angle) * radius;
    const y = (Math.random() - 0.5) * 5.2;
    const z = (Math.random() - 0.5) * 2.0;
    pPos[i * 3] = x;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = z;
    pMeta.push({ x, y, z, spd: 0.25 + Math.random() * 0.4, phase: Math.random() * 6.28 });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: '#ffcf86',
    size: 0.065,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const embers = new THREE.Points(pGeo, pMat);
  sacredGroup.add(embers);

  // 4. Selective Bloom + Scroll-Velocity Radial Motion Blur
  const rw0 = container.clientWidth || window.innerWidth;
  const rh0 = container.clientHeight || window.innerHeight;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(rw0, rh0), 0.24, 0.5, 0.8);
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
    // Responsive placement: center on narrow mobile, right-aligned on desktop
    sacredGroup.position.x = rw < 900 ? 1.5 : 4.15;
    sacredGroup.scale.setScalar(rw < 900 ? 0.72 : 1.0);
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
    blurPass.uniforms.uBlur.value = reducedMotion ? 0 : scrollVelocity * 0.013;

    if (!reducedMotion) {
      mandalaMesh.rotation.z = t * 0.14;
      sacredGroup.position.y = 2.75 + Math.sin(t * 0.95) * 0.14;
      sacredGroup.rotation.y = smX * 0.14;

      const arr = pGeo.attributes.position.array;
      for (let i = 0; i < pCount; i++) {
        const m = pMeta[i];
        arr[i * 3] = m.x + Math.sin(t * 0.6 + m.phase) * 0.12;
        arr[i * 3 + 1] = ((m.y + t * m.spd + 2.6) % 5.2) - 2.6;
      }
      pGeo.attributes.position.needsUpdate = true;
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
    mandalaTex.dispose();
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
