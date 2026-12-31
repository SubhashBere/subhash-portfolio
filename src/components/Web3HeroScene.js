import * as THREE from 'three';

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
    w += wave(p, vec2(0.84, 0.54), 0.09, 10.5, 0.72, uTime);
    w += wave(p, vec2(-0.62, 0.78), 0.065, 6.4, 0.95, uTime);
    w += wave(p, vec2(0.32, -0.94), 0.04, 3.8, 1.25, uTime);
    w += wave(p, vec2(-0.9, -0.43), 0.025, 2.3, 1.55, uTime);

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
  uniform vec3 uIceDir;
  uniform vec3 uGoldDir;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;
  varying float vRipple;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);

    // Subtle micro-ripple normal shimmer
    float mx = cos(vWorldPos.x * 2.4 + uTime * 1.2) * sin(vWorldPos.z * 2.8 - uTime * 0.9) * 0.045;
    float mz = sin(vWorldPos.x * 2.9 - uTime * 1.1) * cos(vWorldPos.z * 2.2 + uTime * 1.0) * 0.045;
    N = normalize(N + vec3(mx, 0.0, mz));

    float NoV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 4.2);

    vec3 R = reflect(-V, N);
    // Deep obsidian ocean base with subtle cyan portal reflection glow
    float distPortal = length(vWorldPos.xz - vec2(3.1, -2.5));
    float portalGlow = exp(-distPortal * 0.13);

    vec3 baseWater = vec3(0.02, 0.032, 0.052);
    vec3 iceColor = vec3(0.486, 0.91, 1.0);
    vec3 goldColor = vec3(0.83, 0.686, 0.415);

    vec3 col = mix(baseWater, vec3(0.05, 0.11, 0.16), portalGlow * 0.85);
    col += iceColor * portalGlow * 0.18 * (0.4 + fresnel);

    // Specular glints from Ice portal light & Champagne rim light
    vec3 H1 = normalize(V + normalize(uIceDir));
    vec3 H2 = normalize(V + normalize(uGoldDir));
    float specIce = pow(max(dot(N, H1), 0.0), 120.0);
    float specGold = pow(max(dot(N, H2), 0.0), 80.0);
    float softGold = pow(max(dot(N, H2), 0.0), 14.0);

    col += iceColor * specIce * 1.25;
    col += goldColor * (specGold * 0.95 + softGold * 0.14);

    // Subtle crest sheen & luminous interactive hover ripple ring
    col += iceColor * vCrest * 0.08 * fresnel;
    col += mix(iceColor, vec3(1.0), 0.35) * vRipple * 0.48;

    // Fade seamlessly into void obsidian horizon fog
    float fogDist = length(uCameraPos - vWorldPos);
    float fog = 1.0 - exp(-pow(fogDist * 0.028, 2.0));
    col = mix(col, vec3(0.02, 0.024, 0.031), clamp(fog, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Full-viewport live Web3 spatial 3D hero scene:
 * Sculptural titanium/gold portal ring, holographic crystal XR core,
 * dark reflective interactive GLSL water floor, instanced orbital data particles,
 * and smooth pointer parallax + scroll camera dolly.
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
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050608');
  scene.fog = new THREE.FogExp2('#050608', 0.026);

  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 140);
  const baseCam = new THREE.Vector3(-1.2, 2.75, 10.6);
  const baseTarget = new THREE.Vector3(2.4, 1.75, -2.5);
  camera.position.copy(baseCam);
  camera.lookAt(baseTarget);

  // Cinematic 3-point Web3 lighting (Ice key + Champagne rim + deep ambient)
  const hemi = new THREE.HemisphereLight('#8ECAE6', '#0B0F17', 0.75);
  scene.add(hemi);

  const keyLight = new THREE.PointLight('#7CE8FF', 38, 40, 1.4);
  keyLight.position.set(3.1, 3.0, -1.6);
  scene.add(keyLight);

  const rimGold = new THREE.DirectionalLight('#D4AF6A', 1.85);
  rimGold.position.set(-10, 7, 6);
  scene.add(rimGold);

  const fillIce = new THREE.DirectionalLight('#7CE8FF', 0.85);
  fillIce.position.set(10, 5, -6);
  scene.add(fillIce);

  // 1. Dark Reflective Interactive GLSL Water Floor (optimized 84x84 mesh for snappy frame times)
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
      uIceDir: { value: new THREE.Vector3(0.45, 0.32, -0.84) },
      uGoldDir: { value: new THREE.Vector3(-0.65, 0.28, -0.7) },
    },
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0;
  scene.add(water);

  // 2. Sculptural Portal Group (positioned right so headline owns the left negative space)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(3.1, 0, -2.5);

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: '#1C222D',
    roughness: 0.28,
    metalness: 0.92,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#D4AF6A',
    emissive: '#8E6D35',
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.95,
  });
  const iceLineMat = new THREE.MeshBasicMaterial({
    color: '#7CE8FF',
    transparent: true,
    opacity: 0.85,
  });

  // Stepped obsidian plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.65, 0.28, 64), titaniumMat);
  plinth.position.y = 0.08;
  portalGroup.add(plinth);

  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.024, 12, 96), goldMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = 0.23;
  portalGroup.add(plinthRing);

  // Main architectural portal ring
  const mainRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.22, 28, 96), titaniumMat);
  mainRing.position.set(0, 2.75, -0.35);
  portalGroup.add(mainRing);

  const goldInner = new THREE.Mesh(new THREE.TorusGeometry(3.01, 0.026, 14, 96), goldMat);
  goldInner.position.set(0, 2.75, -0.22);
  portalGroup.add(goldInner);

  const iceHalo = new THREE.Mesh(new THREE.TorusGeometry(3.48, 0.015, 10, 96), iceLineMat);
  iceHalo.position.set(0, 2.75, -0.45);
  portalGroup.add(iceHalo);

  // Holographic faceted diamond core
  const coreGeo = new THREE.OctahedronGeometry(1.06, 0);
  coreGeo.scale(0.84, 1.38, 0.84);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: '#7CE8FF',
    emissive: '#2289B5',
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(0, 2.7, -0.3);
  portalGroup.add(coreMesh);

  const coreWire = new THREE.Mesh(
    coreGeo.clone(),
    new THREE.MeshBasicMaterial({ color: '#E2F8FF', wireframe: true, transparent: true, opacity: 0.45 })
  );
  coreWire.position.copy(coreMesh.position);
  coreWire.scale.setScalar(1.08);
  portalGroup.add(coreWire);

  // Sweeping orbital telemetry rings
  const orbit1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.014, 8, 96), iceLineMat);
  orbit1.position.copy(coreMesh.position);
  orbit1.rotation.set(Math.PI * 0.44, 0.25, 0.1);
  portalGroup.add(orbit1);

  const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.012, 8, 96), goldMat);
  orbit2.position.copy(coreMesh.position);
  orbit2.rotation.set(Math.PI * 0.56, -0.22, -0.15);
  portalGroup.add(orbit2);

  scene.add(portalGroup);

  // 3. Instanced Orbital Data Particles
  const count = 160;
  const pGeo = new THREE.OctahedronGeometry(0.032, 0);
  const pMat = new THREE.MeshBasicMaterial({ color: '#DCEEFF', transparent: true, opacity: 0.72 });
  const particles = new THREE.InstancedMesh(pGeo, pMat, count);
  const dummy = new THREE.Object3D();
  const pData = [];
  for (let i = 0; i < count; i++) {
    const r = 3.5 + Math.random() * 14;
    const a = Math.random() * Math.PI * 2;
    const y = 0.4 + Math.random() * 6.5;
    const spd = 0.04 + Math.random() * 0.09;
    const s = 0.45 + Math.random() * 1.15;
    pData.push({ r, a, y, spd, s });
    dummy.position.set(3.1 + Math.cos(a) * r, y, -2.5 + Math.sin(a) * r);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    particles.setMatrixAt(i, dummy.matrix);
  }
  particles.instanceMatrix.needsUpdate = true;
  scene.add(particles);

  // Pointer & Scroll interaction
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
    scrollT = Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 0.9)));
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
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

    const driftX = reducedMotion ? 0 : Math.sin(t * 0.24) * 0.28;
    const driftY = reducedMotion ? 0 : Math.cos(t * 0.19) * 0.12;
    camera.position.set(
      baseCam.x + driftX + smX * 0.65,
      baseCam.y + driftY + smY * 0.28 + scrollT * 0.65,
      baseCam.z - scrollT * 3.6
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

    if (!reducedMotion) {
      coreMesh.position.y = 2.7 + Math.sin(t * 1.15) * 0.16;
      coreWire.position.y = coreMesh.position.y;
      coreMesh.rotation.y = t * 0.42 + smX * 0.45;
      coreMesh.rotation.x = t * 0.2 + smY * 0.25;
      coreWire.rotation.copy(coreMesh.rotation);
      orbit1.rotation.z = t * 0.28;
      orbit2.rotation.z = -t * 0.18;
      iceHalo.rotation.z = t * 0.12;
      keyLight.intensity = 34 + Math.sin(t * 2.0) * 6;

      for (let i = 0; i < count; i++) {
        const p = pData[i];
        const a = p.a + t * p.spd;
        dummy.position.set(
          3.1 + Math.cos(a) * p.r,
          p.y + Math.sin(t * 0.6 + i) * 0.22,
          -2.5 + Math.sin(a) * p.r
        );
        dummy.rotation.set(t * 0.5 + i, t * 0.3, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        particles.setMatrixAt(i, dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);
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
