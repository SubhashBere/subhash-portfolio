import * as THREE from 'three';

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aPortraitPos;
  attribute vec3 aColor;
  attribute float aRandom;

  uniform float uMorph;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Smooth eased morph per-particle with subtle stagger
    float stagger = aRandom * 0.24;
    float localM = clamp((uMorph - stagger * 0.65) / (1.0 - stagger * 0.65), 0.0, 1.0);
    float easeM = localM * localM * (3.0 - 2.0 * localM);

    // Subtle organic swirl turbulence mid-morph so particles fly around the globe gracefully
    float swirlArc = sin(easeM * 3.14159265);
    vec3 swirl = vec3(
      sin(aRandom * 42.0 + uTime * 1.4) * 1.45,
      cos(aRandom * 31.0 - uTime * 1.1) * 1.15,
      sin(aRandom * 19.0 + uTime * 0.9) * 1.65
    ) * swirlArc;

    vec3 pos = mix(position, aPortraitPos, easeM) + swirl;

    // Gentle living breathing motion
    pos.z += sin(uTime * 1.6 + aRandom * 12.0) * (0.06 + (1.0 - easeM) * 0.08);

    // Interactive cursor repulsion
    vec2 diff = pos.xy - uPointer;
    float d = length(diff);
    if (d < 1.25 && d > 0.001) {
      float push = (1.0 - d / 1.25) * 0.55;
      pos.xy += (diff / d) * push;
      pos.z += push * 0.65;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = 22.0 / max(1.0, -mvPos.z);
    gl_PointSize = clamp(uPointSize * depthScale * (0.72 + aRandom * 0.65), 1.4, 8.5);

    // Blend cool Ice-Blue/Champagne holographic tint on globe -> crisp portrait color
    vec3 globeTint = mix(vec3(0.49, 0.91, 1.0), vec3(0.83, 0.69, 0.42), aRandom);
    vColor = mix(globeTint, aColor, smoothstep(0.25, 0.92, easeM));
    vAlpha = 0.65 + easeM * 0.35;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - vec2(0.5));
    if (r > 0.5) discard;
    float glow = smoothstep(0.5, 0.08, r);
    gl_FragColor = vec4(vColor, glow * vAlpha * uOpacity);
  }
`;

/**
 * Samples the user's real portrait image into ~9,000+ GPU particles that
 * live on an immersive rotating 3D globe and smoothly morph into the user's
 * portrait as scroll progress moves from 0 -> 1.
 */
export function mountParticleGlobeMorph(container, { imageUrl = './images/subhash-bere.png' } = {}) {
  if (!container) return { setProgress() {}, dispose() {} };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'id-morph-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.remove();
    return { setProgress() {}, dispose() {} };
  }

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 100);
  camera.position.set(0, 0.15, 7.6);

  // Subtle holographic orbital wireframe rings framing the globe
  const globeGroup = new THREE.Group();
  const ringMatIce = new THREE.MeshBasicMaterial({ color: 0x7ce8ff, transparent: true, opacity: 0.24 });
  const ringMatGold = new THREE.MeshBasicMaterial({ color: 0xd4af6a, transparent: true, opacity: 0.34 });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.01, 8, 96), ringMatGold);
  outerRing.rotation.x = Math.PI * 0.42;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.008, 8, 96), ringMatIce);
  innerRing.rotation.y = Math.PI * 0.32;
  const wireSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.02, 22, 16),
    new THREE.MeshBasicMaterial({ color: 0x7ce8ff, wireframe: true, transparent: true, opacity: 0.06 })
  );
  globeGroup.add(outerRing, innerRing, wireSphere);
  scene.add(globeGroup);

  let points = null;
  let pointsGeo = null;
  let pointsMat = null;
  let morphTarget = reducedMotion ? 1 : 0;
  let morphCurrent = reducedMotion ? 1 : 0;
  const pointerWorld = new THREE.Vector2(99, 99);
  const smoothPointer = new THREE.Vector2(99, 99);

  const cleanPhotoCanvas = container.querySelector('.id-clean-photo');

  function renderCleanCutout(img) {
    if (!cleanPhotoCanvas) return;
    // Use full native resolution (capped at 1200px wide for fast processing & razor-sharp HiDPI rendering)
    const targetW = Math.min(1200, img.naturalWidth || 960);
    const targetH = Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * targetW);
    cleanPhotoCanvas.width = targetW;
    cleanPhotoCanvas.height = targetH;
    const ctx = cleanPhotoCanvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Flood-fill-style soft chroma/luminance removal of the outer white studio backdrop
    // while keeping bright shirt/collar highlights inside the silhouette clean!
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const d = imgData.data;
    const visited = new Uint8Array(targetW * targetH);
    const stack = [];

    const isBg = (i) => {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      return r > 224 && g > 224 && b > 224 && max - min < 22;
    };

    for (let x = 0; x < targetW; x++) {
      stack.push(x, (targetH - 1) * targetW + x);
    }
    for (let y = 0; y < targetH; y++) {
      stack.push(y * targetW, y * targetW + targetW - 1);
    }

    while (stack.length) {
      const p = stack.pop();
      if (visited[p]) continue;
      visited[p] = 1;
      const i = p * 4;
      if (!isBg(i)) continue;
      d[i + 3] = 0;

      const x = p % targetW;
      const y = (p - x) / targetW;
      if (x > 0 && !visited[p - 1]) stack.push(p - 1);
      if (x < targetW - 1 && !visited[p + 1]) stack.push(p + 1);
      if (y > 0 && !visited[p - targetW]) stack.push(p - targetW);
      if (y < targetH - 1 && !visited[p + targetW]) stack.push(p + targetW);
    }

    // Soft 1px feather around transparent boundary pixels for zero jagged edges
    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const p = y * targetW + x;
        const i = p * 4;
        if (d[i + 3] === 0) continue;
        const hasTransparentNeighbor =
          d[(p - 1) * 4 + 3] === 0 ||
          d[(p + 1) * 4 + 3] === 0 ||
          d[(p - targetW) * 4 + 3] === 0 ||
          d[(p + targetW) * 4 + 3] === 0;
        if (hasTransparentNeighbor) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum > 185) d[i + 3] = 75;
          else d[i + 3] = 185;
        }
      }
    }

    // Smooth bottom vignette fade so torso blends seamlessly into the dark Void stage
    const fadeStart = targetH * 0.82;
    for (let y = Math.floor(fadeStart); y < targetH; y++) {
      const aMul = Math.max(0, 1 - (y - fadeStart) / (targetH - fadeStart));
      for (let x = 0; x < targetW; x++) {
        const i = (y * targetW + x) * 4;
        d[i + 3] = Math.round(d[i + 3] * aMul);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  function buildParticlesFromImage(img) {
    renderCleanCutout(img);
    const sampleW = 104;
    const sampleH = 124;
    const off = document.createElement('canvas');
    off.width = sampleW;
    off.height = sampleH;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

    const spherePositions = [];
    const portraitPositions = [];
    const colors = [];
    const randoms = [];

    const validPixels = [];
    for (let y = 0; y < sampleH; y++) {
      for (let x = 0; x < sampleW; x++) {
        const i = (y * sampleW + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 80) continue;
        // Skip bright white studio background pixels so only the portrait subject reshapes!
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        if (luma > 236) continue;
        validPixels.push({ x, y, r: r / 255, g: g / 255, b: b / 255, luma: luma / 255 });
      }
    }

    const total = validPixels.length;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const globeRadius = 2.08;

    for (let idx = 0; idx < total; idx++) {
      const px = validPixels[idx];

      // Target: Portrait coordinates centered in 3D space
      const pX = (px.x / sampleW - 0.5) * 3.75;
      const pY = (0.5 - px.y / sampleH) * 4.55 + 0.1;
      const pZ = (px.luma - 0.35) * 0.62;
      portraitPositions.push(pX, pY, pZ);

      // Origin: Fibonacci Sphere (uniform holographic 3D globe)
      const t = (idx + 0.5) / Math.max(1, total);
      const yNorm = 1 - t * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * idx;
      const rJitter = globeRadius * (0.97 + Math.random() * 0.06);
      spherePositions.push(
        Math.cos(theta) * radiusAtY * rJitter,
        yNorm * rJitter,
        Math.sin(theta) * radiusAtY * rJitter
      );

      // Slight luxury contrast boost for bright crisp portrait particles
      colors.push(
        Math.min(1, px.r * 1.15 + 0.06),
        Math.min(1, px.g * 1.15 + 0.08),
        Math.min(1, px.b * 1.18 + 0.12)
      );
      randoms.push(Math.random());
    }

    pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(spherePositions, 3));
    pointsGeo.setAttribute('aPortraitPos', new THREE.Float32BufferAttribute(portraitPositions, 3));
    pointsGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    pointsGeo.setAttribute('aRandom', new THREE.Float32BufferAttribute(randoms, 1));

    pointsMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMorph: { value: morphCurrent },
        uTime: { value: 0 },
        uPointer: { value: smoothPointer },
        uPointSize: { value: window.innerWidth < 768 ? 1.8 : 2.35 },
        uOpacity: { value: 1.0 },
      },
    });

    points = new THREE.Points(pointsGeo, pointsMat);
    scene.add(points);
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => buildParticlesFromImage(img);
  img.src = imageUrl;

  function onPointerMove(e) {
    const r = container.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    pointerWorld.set(nx * 4.2, ny * 2.8);
  }
  function onPointerLeave() {
    pointerWorld.set(99, 99);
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
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const clock = new THREE.Clock();
  let rafId = null;
  let disposed = false;

  function tick() {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    morphCurrent += (morphTarget - morphCurrent) * Math.min(1, delta * 5.2);
    smoothPointer.lerp(pointerWorld, Math.min(1, delta * 8.0));

    // Rotate the globe smoothly when morphed to 0; straighten forward to face viewer as portrait forms!
    const spinWeight = 1 - morphCurrent;
    globeGroup.rotation.y = t * 0.28;
    globeGroup.scale.setScalar(1.0 + morphCurrent * 0.22);
    outerRing.rotation.z = t * 0.2;
    innerRing.rotation.x = -t * 0.16;
    // Smoothly wipe in the crisp native <img> portrait while dissolving particles & wireframe completely
    const cleanImgWrap = container.querySelector('.id-photo-reveal-wrap');
    const cleanT = Math.max(0, Math.min(1, (morphCurrent - 0.42) / 0.34));
    const smoothClean = cleanT * cleanT * (3 - 2 * cleanT);

    wireSphere.material.opacity = 0.065 * Math.max(0, 1 - morphCurrent * 1.8);
    ringMatIce.opacity = 0.22 * (1 - smoothClean * 0.45);
    ringMatGold.opacity = 0.34 * (1 - smoothClean * 0.35);

    if (cleanImgWrap) {
      cleanImgWrap.style.opacity = String(smoothClean);
      cleanImgWrap.style.clipPath = `circle(${(smoothClean * 58).toFixed(1)}% at 50% 48%)`;
    }

    if (points && pointsMat) {
      points.rotation.y = spinWeight * Math.sin(t * 0.45) * 0.65;
      pointsMat.uniforms.uMorph.value = morphCurrent;
      pointsMat.uniforms.uTime.value = t;
      pointsMat.uniforms.uOpacity.value = Math.max(0, 1 - smoothClean * 1.15);
    }

    renderer.render(scene, camera);
  }
  tick();

  return {
    setProgress(p) {
      // Morph completes nicely by ~72% scroll so user can admire the reshaped living portrait
      morphTarget = Math.max(0, Math.min(1, p * 1.38));
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      if (pointsGeo) pointsGeo.dispose();
      if (pointsMat) pointsMat.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
