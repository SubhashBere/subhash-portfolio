import * as THREE from 'three';

const MAX_RIPPLES = 8;

const WATER_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec4 uRipples[${MAX_RIPPLES}]; // xy = world xz, z = age, w = strength

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vRippleEnergy;

  vec3 evalWave(vec2 p, vec2 dir, float amp, float len, float spd, float t) {
    float k = 6.2831853 / len;
    float f = k * (dot(normalize(dir), p) - spd * t);
    float h = amp * sin(f);
    float dh = amp * k * cos(f);
    vec2 d = normalize(dir);
    return vec3(h, dh * d.x, dh * d.y);
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec2 p = wp.xz;

    vec3 sum = vec3(0.0);
    sum += evalWave(p, vec2(0.85, 0.52), 0.055, 8.5, 0.9, uTime);
    sum += evalWave(p, vec2(-0.62, 0.78), 0.038, 5.4, 1.15, uTime);
    sum += evalWave(p, vec2(0.28, -0.96), 0.024, 3.3, 1.45, uTime);

    float rippleH = 0.0;
    float rippleDx = 0.0;
    float rippleDz = 0.0;
    float energy = 0.0;

    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRipples[i];
      if (r.w > 0.001) {
        vec2 diff = p - r.xy;
        float dist = length(diff);
        float front = r.z * 3.6;
        float df = dist - front;
        float env = exp(-df * df * 1.1) * exp(-r.z * 0.92) * r.w;
        float phase = df * 5.6;
        rippleH += sin(phase) * 0.11 * env;
        float dh = cos(phase) * 5.6 * 0.11 * env;
        vec2 dir = dist > 0.001 ? diff / dist : vec2(0.0);
        rippleDx += dh * dir.x;
        rippleDz += dh * dir.y;
        energy += env;
      }
    }

    wp.y += sum.x + rippleH;
    vNormal = normalize(vec3(-(sum.y + rippleDx * 1.6), 1.0, -(sum.z + rippleDz * 1.6)));
    vWorldPos = wp.xyz;
    vRippleEnergy = clamp(energy, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vRippleEnergy;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(V + L);

    // Subtle animated micro-shimmer along the surface
    float shimmer = sin(vWorldPos.x * 2.8 + uTime * 1.3) * cos(vWorldPos.z * 3.4 - uTime * 1.1) * 0.03;
    N = normalize(N + vec3(shimmer, 0.0, shimmer));

    float NoV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.06 + 0.94 * pow(1.0 - NoV, 3.6);

    // Champagne gold & cool ice-blue specular reflections
    float specSharp = pow(max(dot(N, H), 0.0), 140.0);
    float specSoft = pow(max(dot(N, H), 0.0), 22.0);

    vec3 iceTint = vec3(0.55, 0.81, 0.91);
    vec3 goldTint = vec3(0.96, 0.84, 0.62);

    vec3 col = mix(iceTint * 0.82, goldTint, clamp(specSoft * 1.15, 0.0, 0.85));
    col += vec3(1.0, 0.98, 0.92) * specSharp * 1.35;
    col += vec3(0.82, 0.94, 1.0) * vRippleEnergy * 0.52;

    // Fade smoothly toward the upper shoreline horizon & lower viewport edge
    float depthFade = smoothstep(-28.0, -4.0, vWorldPos.z) * smoothstep(10.5, 2.0, vWorldPos.z);
    float alpha = clamp((fresnel * 0.24 + specSharp * 0.62 + specSoft * 0.14 + vRippleEnergy * 0.42) * depthFade, 0.0, 0.72);

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Mounts a lightweight, transparent Three.js interactive GLSL water shader +
 * floating 3D crystalline particles right over the Home hero waterfront.
 * Cleanly disposed when navigating away from #/.
 */
export function mountHeroWaterOverlay(container) {
  if (!container) return () => {};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'home-3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 100);
  camera.position.set(0, 3.2, 11.2);
  camera.lookAt(1.2, 0.2, -8);

  // 1. Transparent interactive GLSL water surface aligned to the waterfront horizon
  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, 10, 0));
  const waterGeo = new THREE.PlaneGeometry(48, 36, 112, 84);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRipples: { value: ripples },
      uCameraPos: { value: camera.position.clone() },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.28, -0.89).normalize() },
    },
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -0.35, -7.5);
  scene.add(waterMesh);

  // 2. Subtle floating 3D crystalline motes near the portal (right half only)
  const moteCount = 36;
  const moteGeo = new THREE.OctahedronGeometry(0.065, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
  });
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const dummy = new THREE.Object3D();
  const moteData = [];
  for (let i = 0; i < moteCount; i++) {
    const x = 1.2 + Math.random() * 8.5;
    const y = 0.6 + Math.random() * 4.8;
    const z = -2 - Math.random() * 14;
    const s = 0.45 + Math.random() * 1.1;
    const spd = 0.25 + Math.random() * 0.45;
    const phase = Math.random() * Math.PI * 2;
    moteData.push({ x, y, z, s, spd, phase });
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    motes.setMatrixAt(i, dummy.matrix);
  }
  motes.instanceMatrix.needsUpdate = true;
  scene.add(motes);

  // 3. Subtle floating glowing 3D orbital halo accent around the portal area
  const ringGeo = new THREE.TorusGeometry(2.85, 0.014, 8, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x9be2fa,
    transparent: true,
    opacity: 0.42,
  });
  const portalOrbit = new THREE.Mesh(ringGeo, ringMat);
  portalOrbit.position.set(3.45, 1.9, -9.5);
  portalOrbit.rotation.set(Math.PI * 0.44, 0.22, 0.08);
  scene.add(portalOrbit);

  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.35);
  const pointerHit = new THREE.Vector3();
  const lastRipple = new THREE.Vector2(999, 999);
  let rippleCursor = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let smoothX = 0;
  let smoothY = 0;

  function spawnRipple(x, z, strength = 0.9) {
    if (reducedMotion) return;
    ripples[rippleCursor].set(x, z, 0, strength);
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
  }

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    parallaxX = nx * 0.45;
    parallaxY = ny * 0.16;

    // Gentle background parallax
    container.style.setProperty('--bg-shift-x', `${(-nx * 8).toFixed(1)}px`);
    container.style.setProperty('--bg-shift-y', `${(ny * 5).toFixed(1)}px`);

    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(waterPlane, pointerHit)) {
      if (Math.hypot(pointerHit.x - lastRipple.x, pointerHit.z - lastRipple.y) > 0.65) {
        spawnRipple(pointerHit.x, pointerHit.z, 0.85);
        lastRipple.set(pointerHit.x, pointerHit.z);
      }
    }
  }

  function onPointerDown(e) {
    if (e.target.closest('a, button')) return;
    const rect = container.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
    if (raycaster.ray.intersectPlane(waterPlane, pointerHit)) {
      spawnRipple(pointerHit.x, pointerHit.z, 1.45);
    }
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

  const clock = new THREE.Clock();
  let rafId = null;
  let disposed = false;

  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    smoothX += (parallaxX - smoothX) * Math.min(1, delta * 3.5);
    smoothY += (parallaxY - smoothY) * Math.min(1, delta * 3.5);
    camera.position.x = smoothX;
    camera.position.y = 3.2 + smoothY;
    camera.lookAt(1.2 + smoothX * 0.2, 0.2, -8);

    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (ripples[i].w > 0.001) {
        ripples[i].z += delta;
        if (ripples[i].z > 4.0) ripples[i].w = 0;
      }
    }

    waterMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    waterMat.uniforms.uCameraPos.value.copy(camera.position);

    if (!reducedMotion) {
      portalOrbit.rotation.z = t * 0.22;
      for (let i = 0; i < moteCount; i++) {
        const m = moteData[i];
        const y = ((m.y + t * m.spd) % 5.4) + 0.5;
        dummy.position.set(m.x + Math.sin(t * 0.7 + m.phase) * 0.18, y, m.z);
        dummy.rotation.set(t * 0.6 + m.phase, t * 0.4, 0);
        dummy.scale.setScalar(m.s);
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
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
    waterGeo.dispose();
    waterMat.dispose();
    moteGeo.dispose();
    moteMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
