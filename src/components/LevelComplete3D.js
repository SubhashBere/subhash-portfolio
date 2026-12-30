import * as THREE from 'three';

/**
 * 3D Smooth Motion-Blurred "Level Accomplished" Arcade Mini-Game Popup.
 * Triggered immediately when a visitor sends a message via the Contact form.
 * Steer the glowing crystal ship with mouse/touch or A/D / Left/Right keys
 * to collect golden star packets flying through a high-speed perspective tunnel.
 */
export function openLevelCompleteGame({ senderName = '' } = {}) {
  const existing = document.getElementById('level-complete-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'level-complete-modal';
  overlay.className = 'lc-modal';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Message Sent — Level Accomplished');

  const safeName = String(senderName || '').replace(/[<>&"]/g, '').trim();
  overlay.innerHTML = `
    <div class="lc-card">
      <canvas class="lc-canvas" id="lc-canvas"></canvas>
      <div class="lc-hud-top">
        <div>
          <span class="lc-badge">LEVEL ACCOMPLISHED</span>
          <h2 class="lc-title">Message Sent${safeName ? `, ${safeName}` : ''}!</h2>
          <p class="lc-sub">Move mouse or use &larr; / &rarr; keys to catch golden packets while you celebrate.</p>
        </div>
        <div class="lc-score-box">
          <span class="lc-score-lbl">SCORE</span>
          <strong id="lc-score">0</strong>
        </div>
      </div>
      <div class="lc-hud-bottom">
        <span class="lc-hint" id="lc-combo">3D HYPERDRIVE &middot; ACTIVE</span>
        <div class="lc-actions">
          <button type="button" class="lc-btn-ghost" id="lc-replay">Play Again</button>
          <button type="button" class="lc-btn-primary" id="lc-close">Return to Portfolio</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-visible'));

  const canvas = overlay.querySelector('#lc-canvas');
  const scoreEl = overlay.querySelector('#lc-score');
  const comboEl = overlay.querySelector('#lc-combo');
  const closeBtn = overlay.querySelector('#lc-close');
  const replayBtn = overlay.querySelector('#lc-replay');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Three.js Setup (alpha fade gives buttery smooth motion-blur trails!) ---
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.autoClearColor = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 140);
  camera.position.set(0, 2.1, 7.6);
  camera.lookAt(0, 0.8, -10);

  // Subtle motion-blur fade quad drawn in screen-space every frame
  const fadeScene = new THREE.Scene();
  const fadeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fadeMat = new THREE.MeshBasicMaterial({
    color: 0x0b101b,
    transparent: true,
    opacity: reducedMotion ? 1.0 : 0.24,
  });
  const fadeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat);
  fadeScene.add(fadeQuad);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xc8ecff, 0x201812, 1.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe9c2, 2.0);
  key.position.set(5, 8, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x8ccfe8, 4.5, 25);
  rim.position.set(-4, 2.5, 2);
  scene.add(rim);

  // 1. Speeding perspective tunnel grid
  const gridGroup = new THREE.Group();
  const grid1 = new THREE.GridHelper(34, 30, 0xb99a65, 0x1e3550);
  grid1.position.y = -1.2;
  grid1.position.z = -12;
  const grid2 = new THREE.GridHelper(34, 30, 0x8ccfe8, 0x152840);
  grid2.position.y = -1.2;
  grid2.position.z = -46;
  gridGroup.add(grid1, grid2);
  scene.add(gridGroup);

  // 2. Player 3D Crystal Runner Ship
  const player = new THREE.Group();
  const shipGeo = new THREE.ConeGeometry(0.46, 1.45, 4);
  shipGeo.rotateX(-Math.PI / 2);
  shipGeo.rotateZ(Math.PI / 4);
  const shipMat = new THREE.MeshStandardMaterial({
    color: 0x9be2fa,
    emissive: 0x2f98c7,
    emissiveIntensity: 0.75,
    roughness: 0.16,
    metalness: 0.72,
    flatShading: true,
  });
  const shipMesh = new THREE.Mesh(shipGeo, shipMat);
  player.add(shipMesh);

  const ringGeo = new THREE.TorusGeometry(0.62, 0.032, 10, 48);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xd8ba7e,
    emissive: 0xb99a65,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.9,
  });
  const haloRing = new THREE.Mesh(ringGeo, ringMat);
  haloRing.position.z = 0.22;
  player.add(haloRing);

  player.position.set(0, 0.25, 2.2);
  scene.add(player);

  // 3. Motion-blur hyperdrive speed lines
  const streakCount = 85;
  const streakGeo = new THREE.BoxGeometry(0.035, 0.035, 2.4);
  const streakMatGold = new THREE.MeshBasicMaterial({ color: 0xdfc286, transparent: true, opacity: 0.7 });
  const streakMatIce = new THREE.MeshBasicMaterial({ color: 0x8ccfe8, transparent: true, opacity: 0.65 });
  const streaks = [];
  for (let i = 0; i < streakCount; i++) {
    const m = new THREE.Mesh(streakGeo, i % 3 === 0 ? streakMatGold : streakMatIce);
    m.position.set(
      (Math.random() - 0.5) * 20,
      Math.random() * 8 - 0.6,
      -Math.random() * 64 + 6
    );
    m.userData.speed = 24 + Math.random() * 28;
    scene.add(m);
    streaks.push(m);
  }

  // 4. Collectible Golden Message Packets (rotating octahedrons)
  const packetGeo = new THREE.OctahedronGeometry(0.42, 0);
  const packetMat = new THREE.MeshStandardMaterial({
    color: 0xf7e0a8,
    emissive: 0xb99a65,
    emissiveIntensity: 1.05,
    roughness: 0.14,
    metalness: 0.85,
  });
  const packets = [];
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(packetGeo, packetMat);
    resetPacket(p, -8 - i * 8);
    scene.add(p);
    packets.push(p);
  }

  function resetPacket(mesh, zPos = -58 - Math.random() * 14) {
    mesh.position.set((Math.random() - 0.5) * 8.2, 0.35 + Math.random() * 0.35, zPos);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    mesh.visible = true;
  }

  // 5. Celebratory Burst Particles (pooled for zero GC stutter)
  const burstCount = 64;
  const burstGeo = new THREE.OctahedronGeometry(0.11, 0);
  const burstMat = new THREE.MeshBasicMaterial({ color: 0xf6d88b, transparent: true, opacity: 1 });
  const bursts = [];
  for (let i = 0; i < burstCount; i++) {
    const b = new THREE.Mesh(burstGeo, burstMat.clone());
    b.visible = false;
    b.userData = { vx: 0, vy: 0, vz: 0, life: 0 };
    scene.add(b);
    bursts.push(b);
  }
  let burstCursor = 0;

  function spawnBurst(origin, colorHex = 0xf6d88b, count = 14) {
    for (let i = 0; i < count; i++) {
      const b = bursts[burstCursor];
      burstCursor = (burstCursor + 1) % burstCount;
      b.position.copy(origin);
      b.material.color.setHex(colorHex);
      b.material.opacity = 1;
      b.scale.setScalar(1);
      b.visible = true;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 6.5;
      b.userData.vx = Math.cos(angle) * spd;
      b.userData.vy = (Math.random() - 0.25) * spd;
      b.userData.vz = (Math.random() - 0.5) * spd * 0.6;
      b.userData.life = 0.65 + Math.random() * 0.3;
    }
  }

  // Initial celebratory burst right when the message sends!
  spawnBurst(new THREE.Vector3(0, 0.8, 0), 0x8ccfe8, 22);
  spawnBurst(new THREE.Vector3(0, 1.1, -1), 0xf6d88b, 22);

  // Input state
  let targetX = 0;
  let score = 0;
  let combo = 0;
  const keys = { left: false, right: false };

  const onPointerMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetX = Math.max(-4.5, Math.min(4.5, nx * 5.0));
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    if (e.key === 'Escape') cleanup();
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  replayBtn.addEventListener('click', () => {
    score = 0;
    combo = 0;
    scoreEl.textContent = '0';
    comboEl.textContent = '3D HYPERDRIVE · ACTIVE';
    packets.forEach((p, idx) => resetPacket(p, -8 - idx * 8));
    spawnBurst(new THREE.Vector3(0, 0.8, 0), 0x8ccfe8, 18);
  });

  // Clean GPU clear for initial frame
  renderer.setClearColor(0x0b101b, 1);
  renderer.clear();

  let rafId = null;
  let disposed = false;
  const clock = new THREE.Clock();

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const speedMult = reducedMotion ? 0.35 : 1 + Math.min(0.65, score / 4000);

    // Keyboard steering
    if (keys.left) targetX = Math.max(-4.5, targetX - 9.5 * delta);
    if (keys.right) targetX = Math.min(4.5, targetX + 9.5 * delta);

    // Smooth bank & hover physics for player ship
    const dx = targetX - player.position.x;
    player.position.x += dx * Math.min(1, delta * 9.5);
    player.position.y = 0.25 + Math.sin(t * 4.2) * 0.1;
    player.rotation.z = -dx * 0.26;
    haloRing.rotation.z = t * 2.4;

    // Camera subtle dynamic roll + FOV motion warp
    camera.position.x = player.position.x * 0.24;
    camera.lookAt(player.position.x * 0.35, 0.55, -12);
    camera.fov = 62 + Math.min(10, Math.abs(dx) * 2.4 + (speedMult - 1) * 8);
    camera.updateProjectionMatrix();

    // Infinite tunnel scroll
    grid1.position.z += 22 * speedMult * delta;
    grid2.position.z += 22 * speedMult * delta;
    if (grid1.position.z > 20) grid1.position.z -= 68;
    if (grid2.position.z > 20) grid2.position.z -= 68;

    // Hyperdrive streaks
    for (const s of streaks) {
      s.position.z += s.userData.speed * speedMult * delta;
      if (s.position.z > 10) {
        s.position.z = -58 - Math.random() * 12;
        s.position.x = (Math.random() - 0.5) * 20;
        s.position.y = Math.random() * 8 - 0.6;
      }
    }

    // Collectible packets
    for (const p of packets) {
      p.position.z += 19 * speedMult * delta;
      p.rotation.y += delta * 2.8;
      p.rotation.x += delta * 1.4;

      if (p.visible) {
        const dist = p.position.distanceTo(player.position);
        if (dist < 1.15) {
          combo += 1;
          score += 100 + Math.min(5, combo) * 25;
          scoreEl.textContent = String(score);
          comboEl.textContent = `PACKET CAPTURED · ${combo}x COMBO`;
          spawnBurst(p.position, combo % 2 === 0 ? 0x8ccfe8 : 0xf6d88b, 14);
          resetPacket(p);
        }
      }

      if (p.position.z > 8) {
        if (p.visible) combo = 0;
        resetPacket(p);
      }
    }

    // Update burst confetti
    for (const b of bursts) {
      if (!b.visible) continue;
      b.userData.life -= delta;
      if (b.userData.life <= 0) {
        b.visible = false;
        continue;
      }
      b.position.x += b.userData.vx * delta;
      b.position.y += b.userData.vy * delta;
      b.position.z += b.userData.vz * delta;
      b.rotation.x += delta * 6;
      b.rotation.y += delta * 6;
      const ratio = Math.max(0, b.userData.life / 0.9);
      b.material.opacity = ratio;
      b.scale.setScalar(0.4 + ratio * 0.8);
    }

    // Motion-blur frame blend pass + main 3D render
    renderer.render(fadeScene, fadeCamera);
    renderer.clearDepth();
    renderer.render(scene, camera);
  }

  animate();

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    fadeQuad.geometry.dispose();
    fadeMat.dispose();
    renderer.dispose();

    overlay.classList.remove('is-visible');
    setTimeout(() => overlay.remove(), 220);
  }

  closeBtn.addEventListener('click', cleanup);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) cleanup();
  });
}
