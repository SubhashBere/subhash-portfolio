import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type PortalMaterial = {
  material: THREE.Material;
  opacity: number;
};

export function PortfolioScene3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch (error) {
      console.error('Unable to initialize the portfolio WebGL scene.', error);
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080b13, 0.017);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    camera.position.z = 10;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.className = 'portfolio-scene-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    mount.appendChild(renderer.domElement);
    document.documentElement.classList.add('webgl-active');

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const portalMaterials: PortalMaterial[] = [];
    const trackGeometry = <T extends THREE.BufferGeometry>(geometry: T) => {
      geometries.push(geometry);
      return geometry;
    };
    const trackMaterial = <T extends THREE.Material>(material: T) => {
      materials.push(material);
      return material;
    };
    const trackPortalMaterial = <T extends THREE.Material & { opacity: number }>(material: T) => {
      trackMaterial(material);
      portalMaterials.push({ material, opacity: material.opacity });
      return material;
    };
    const createGlowTexture = (ground = false) => {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to create the portal glow texture.');

      const center = size / 2;
      const gradient = context.createRadialGradient(center, center, size * 0.02, center, center, size * 0.5);
      if (ground) {
        gradient.addColorStop(0, 'rgba(255, 193, 103, 0.18)');
        gradient.addColorStop(0.45, 'rgba(255, 162, 65, 0.11)');
        gradient.addColorStop(1, 'rgba(255, 149, 49, 0)');
      } else {
        gradient.addColorStop(0, 'rgba(255, 205, 132, 0)');
        gradient.addColorStop(0.58, 'rgba(255, 180, 83, 0.025)');
        gradient.addColorStop(0.76, 'rgba(255, 174, 63, 0.2)');
        gradient.addColorStop(0.9, 'rgba(255, 177, 68, 0.34)');
        gradient.addColorStop(1, 'rgba(255, 157, 41, 0)');
      }
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);

      if (!ground) {
        context.globalCompositeOperation = 'lighter';
        for (let index = 0; index < 36; index += 1) {
          context.save();
          context.translate(center, center);
          context.rotate((Math.PI * 2 * index) / 36);
          const length = size * (0.26 + (index % 3) * 0.045);
          const ray = context.createLinearGradient(0, 0, 0, -length);
          ray.addColorStop(0, 'rgba(255, 196, 101, 0.01)');
          ray.addColorStop(0.72, 'rgba(255, 181, 75, 0.065)');
          ray.addColorStop(1, 'rgba(255, 181, 75, 0)');
          context.fillStyle = ray;
          context.fillRect(-1, -length, 2, length);
          context.restore();
        }
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      return texture;
    };

    scene.add(new THREE.AmbientLight(0xffdfae, 0.72));

    const portalLight = new THREE.PointLight(0xffb64d, 62, 20, 2);
    portalLight.position.set(0, 0.2, 1.2);
    scene.add(portalLight);

    const coolFill = new THREE.PointLight(0x6888a2, 18, 30, 2);
    coolFill.position.set(-5, 2, 1);
    scene.add(coolFill);

    const portal = new THREE.Group();
    portal.position.z = -1.6;
    scene.add(portal);

    const aura = new THREE.Mesh(
      trackGeometry(new THREE.CircleGeometry(2.86, 128)),
      trackPortalMaterial(new THREE.MeshBasicMaterial({
        map: createGlowTexture(),
        color: 0xffd18a,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })),
    );
    aura.position.z = -0.3;
    portal.add(aura);

    const disc = new THREE.Mesh(
      trackGeometry(new THREE.CircleGeometry(2.12, 96)),
      trackPortalMaterial(new THREE.MeshBasicMaterial({
        color: 0x9a591b,
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
        side: THREE.DoubleSide,
      })),
    );
    disc.position.z = -0.18;
    portal.add(disc);

    const glow = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.25, 0.14, 8, 144)),
      trackPortalMaterial(new THREE.MeshBasicMaterial({
        color: 0xffb93f,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    );
    portal.add(glow);

    const ringMaterial = trackPortalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffc45d,
      emissive: 0xff9d24,
      emissiveIntensity: 1.75,
      metalness: 0.55,
      roughness: 0.24,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
    }));
    const fineRingMaterial = trackPortalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffdf9a,
      emissive: 0xe79328,
      emissiveIntensity: 1.1,
      metalness: 0.72,
      roughness: 0.3,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }));

    const mainRing = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.21, 0.045, 16, 160)),
      ringMaterial,
    );
    portal.add(mainRing);

    const innerRing = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.06, 0.022, 10, 144)),
      fineRingMaterial,
    );
    innerRing.position.z = 0.025;
    portal.add(innerRing);

    const outerRing = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.42, 0.018, 10, 160)),
      fineRingMaterial,
    );
    outerRing.rotation.x = 0.1;
    outerRing.rotation.y = -0.08;
    portal.add(outerRing);

    const arcMaterial = trackPortalMaterial(new THREE.MeshStandardMaterial({
      color: 0xffd184,
      emissive: 0xffa52f,
      emissiveIntensity: 1.25,
      metalness: 0.68,
      roughness: 0.28,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }));

    const arcTop = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.49, 0.026, 10, 100, Math.PI * 0.62)),
      arcMaterial,
    );
    arcTop.rotation.z = Math.PI * 0.16;
    arcTop.rotation.x = 0.12;
    portal.add(arcTop);

    const arcBottom = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.49, 0.022, 10, 100, Math.PI * 0.48)),
      fineRingMaterial,
    );
    arcBottom.rotation.z = Math.PI * 1.15;
    arcBottom.rotation.y = 0.16;
    portal.add(arcBottom);

    const energyOrbit = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.56, 0.018, 8, 160)),
      fineRingMaterial,
    );
    energyOrbit.scale.y = 0.72;
    energyOrbit.rotation.x = 0.18;
    energyOrbit.rotation.z = -0.28;
    energyOrbit.position.z = 0.07;
    portal.add(energyOrbit);

    const outerTrailMaterial = trackPortalMaterial(new THREE.MeshBasicMaterial({
      color: 0xffc777,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const outerTrail = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.73, 0.012, 8, 160)),
      outerTrailMaterial,
    );
    outerTrail.scale.y = 0.72;
    outerTrail.rotation.x = -0.16;
    outerTrail.rotation.z = 0.52;
    outerTrail.position.z = 0.04;
    portal.add(outerTrail);

    let portalSeed = 193;
    const portalRandom = () => {
      portalSeed = (portalSeed * 16807) % 2147483647;
      return (portalSeed - 1) / 2147483646;
    };
    const particleCount = 104;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let index = 0; index < particleCount; index += 1) {
      const angle = portalRandom() * Math.PI * 2;
      const radius = 2.2 + portalRandom() * 0.47;
      particlePositions[index * 3] = Math.cos(angle) * radius;
      particlePositions[index * 3 + 1] = Math.sin(angle) * radius;
      particlePositions[index * 3 + 2] = (portalRandom() - 0.5) * 0.18;
    }
    const ringParticleGeometry = trackGeometry(new THREE.BufferGeometry());
    ringParticleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const ringParticles = new THREE.Points(
      ringParticleGeometry,
      trackPortalMaterial(new THREE.PointsMaterial({
        color: 0xffd18a,
        size: 0.034,
        transparent: true,
        opacity: 0.72,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    );
    ringParticles.position.z = 0.045;
    portal.add(ringParticles);

    const sparkPositions = new Float32Array(24 * 3);
    for (let index = 0; index < 24; index += 1) {
      const angle = portalRandom() * Math.PI * 2;
      const radius = 2.25 + portalRandom() * 0.35;
      sparkPositions[index * 3] = Math.cos(angle) * radius;
      sparkPositions[index * 3 + 1] = Math.sin(angle) * radius;
      sparkPositions[index * 3 + 2] = 0.08 + portalRandom() * 0.12;
    }
    const sparkGeometry = trackGeometry(new THREE.BufferGeometry());
    sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparks = new THREE.Points(
      sparkGeometry,
      trackPortalMaterial(new THREE.PointsMaterial({
        color: 0xffedc3,
        size: 0.055,
        transparent: true,
        opacity: 0.88,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    );
    portal.add(sparks);

    const stage = new THREE.Group();
    portal.add(stage);

    const stageMaterial = trackPortalMaterial(new THREE.MeshStandardMaterial({
      color: 0x202534,
      emissive: 0x8a4813,
      emissiveIntensity: 0.32,
      metalness: 0.76,
      roughness: 0.34,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }));
    const stageTop = new THREE.Mesh(
      trackGeometry(new THREE.CylinderGeometry(2.48, 2.64, 0.16, 96, 1)),
      stageMaterial,
    );
    stageTop.position.y = -2.44;
    stage.add(stageTop);

    const stageEdge = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.4, 0.034, 12, 144)),
      fineRingMaterial,
    );
    stageEdge.rotation.x = Math.PI / 2;
    stageEdge.position.y = -2.4;
    stage.add(stageEdge);

    const lowerStage = new THREE.Mesh(
      trackGeometry(new THREE.CylinderGeometry(2.04, 2.28, 0.19, 96, 1)),
      stageMaterial,
    );
    lowerStage.position.y = -2.6;
    stage.add(lowerStage);

    const lowerEdge = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(2.12, 0.022, 10, 128)),
      arcMaterial,
    );
    lowerEdge.rotation.x = Math.PI / 2;
    lowerEdge.position.y = -2.5;
    stage.add(lowerEdge);

    const groundGlow = new THREE.Mesh(
      trackGeometry(new THREE.PlaneGeometry(6.8, 3.1)),
      trackPortalMaterial(new THREE.MeshBasicMaterial({
        map: createGlowTexture(true),
        color: 0xffc777,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })),
    );
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.set(0, -2.67, -0.65);
    stage.add(groundGlow);

    const castleMaterial = trackMaterial(new THREE.MeshStandardMaterial({
      color: 0x111a2b,
      emissive: 0x101a2b,
      emissiveIntensity: 0.52,
      metalness: 0.28,
      roughness: 0.86,
    }));
    const roofMaterial = trackMaterial(new THREE.MeshStandardMaterial({
      color: 0x192237,
      emissive: 0x101728,
      emissiveIntensity: 0.42,
      metalness: 0.24,
      roughness: 0.82,
    }));
    const windowMaterial = trackMaterial(new THREE.MeshBasicMaterial({
      color: 0xe9aa4a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }));
    const windowGeometry = trackGeometry(new THREE.BoxGeometry(0.095, 0.2, 0.035));

    const buildTower = (parent: THREE.Group, x: number, height: number, width: number) => {
      const body = new THREE.Mesh(
        trackGeometry(new THREE.BoxGeometry(width, height, width * 0.82)),
        castleMaterial,
      );
      body.position.set(x, height / 2, 0);
      parent.add(body);

      const roof = new THREE.Mesh(
        trackGeometry(new THREE.ConeGeometry(width * 0.78, height * 0.28, 4)),
        roofMaterial,
      );
      roof.position.set(x, height + height * 0.13, 0);
      roof.rotation.y = Math.PI / 4;
      parent.add(roof);

      const windowCount = Math.max(2, Math.floor(height / 0.75));
      for (let index = 0; index < windowCount; index += 1) {
        const window = new THREE.Mesh(windowGeometry, windowMaterial);
        window.position.set(x, 0.48 + index * 0.67, width * 0.42 + 0.018);
        parent.add(window);
      }
    };

    const createCastle = (x: number, scale: number, mirrored: boolean) => {
      const castle = new THREE.Group();
      const direction = mirrored ? -1 : 1;
      buildTower(castle, 0, 4.8, 1.05);
      buildTower(castle, direction * 1.15, 2.8, 0.82);
      buildTower(castle, direction * -1.2, 3.45, 0.92);
      castle.position.set(x, -2.4, -7.8);
      castle.scale.setScalar(scale);
      scene.add(castle);
    };

    createCastle(-6.25, 0.94, false);
    createCastle(6.25, 0.88, true);

    const mountainMaterial = trackMaterial(new THREE.MeshStandardMaterial({
      color: 0x0d1524,
      emissive: 0x101d2c,
      emissiveIntensity: 0.35,
      roughness: 1,
      metalness: 0.05,
    }));

    for (let index = 0; index < 6; index += 1) {
      const direction = index < 3 ? -1 : 1;
      const localIndex = index % 3;
      const mountain = new THREE.Mesh(
        trackGeometry(new THREE.ConeGeometry(1.7 + localIndex * 0.32, 3.6 + localIndex * 0.75, 5)),
        mountainMaterial,
      );
      mountain.position.set(
        direction * (5.5 + localIndex * 1.8),
        -1.5 + localIndex * 0.16,
        -10.2,
      );
      mountain.rotation.y = localIndex * 0.55;
      scene.add(mountain);
    }

    const horizon = new THREE.Mesh(
      trackGeometry(new THREE.PlaneGeometry(44, 24, 48, 32)),
      trackMaterial(new THREE.MeshBasicMaterial({
        color: 0x7d714f,
        wireframe: true,
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
      })),
    );
    horizon.rotation.x = -Math.PI * 0.42;
    horizon.position.set(0, -4.5, -8.8);
    scene.add(horizon);

    let seed = 517;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const starPositions = new Float32Array(96 * 3);
    for (let index = 0; index < 96; index += 1) {
      starPositions[index * 3] = (random() - 0.5) * 28;
      starPositions[index * 3 + 1] = (random() - 0.5) * 15;
      starPositions[index * 3 + 2] = -4 - random() * 12;
    }
    const starGeometry = trackGeometry(new THREE.BufferGeometry());
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      trackMaterial(new THREE.PointsMaterial({
        color: 0xd8bd89,
        size: 0.026,
        transparent: true,
        opacity: 0.48,
        sizeAttenuation: true,
        depthWrite: false,
      })),
    );
    scene.add(stars);

    const dustCount = 180;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustDrift = new Float32Array(dustCount);
    for (let index = 0; index < dustCount; index += 1) {
      dustPositions[index * 3] = (random() - 0.5) * 25;
      dustPositions[index * 3 + 1] = (random() - 0.5) * 14;
      dustPositions[index * 3 + 2] = -2.5 - random() * 8;
      dustDrift[index] = 0.0007 + random() * 0.0011;
    }
    const dustGeometry = trackGeometry(new THREE.BufferGeometry());
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const ambientDust = new THREE.Points(
      dustGeometry,
      trackMaterial(new THREE.PointsMaterial({
        color: 0xffc77a,
        size: 0.032,
        transparent: true,
        opacity: 0.46,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    );
    scene.add(ambientDust);

    const hero = document.querySelector<HTMLElement>('.hero-section');
    const portrait = document.querySelector<HTMLElement>('.hero-portrait-wrap');
    let pointerX = 0;
    let pointerY = 0;
    let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastFrame = 0;
    let frameId = 0;
    const frameInterval = window.matchMedia('(max-width: 700px)').matches ? 1000 / 24 : 1000 / 30;

    const syncPortalToPortrait = () => {
      const heroRect = hero?.getBoundingClientRect();
      const portraitRect = portrait?.getBoundingClientRect();

      if (!heroRect || !portraitRect || portraitRect.width === 0 || portraitRect.height === 0) {
        portal.visible = false;
        return;
      }

      const distance = Math.abs(camera.position.z - portal.position.z);
      const viewHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const unitsPerPixel = viewHeight / window.innerHeight;
      const centerX = portraitRect.left + portraitRect.width / 2;
      const centerY = portraitRect.top + portraitRect.height / 2;

      portal.position.x = camera.position.x + (centerX - window.innerWidth / 2) * unitsPerPixel;
      portal.position.y = camera.position.y + (window.innerHeight / 2 - centerY) * unitsPerPixel;
      portal.position.z = -1.6;
      portal.scale.setScalar(
        Math.max(portraitRect.width, portraitRect.height) * 1.12 * unitsPerPixel / 5.7,
      );

      const enter = THREE.MathUtils.clamp(
        (window.innerHeight - heroRect.top) / (window.innerHeight * 0.55),
        0,
        1,
      );
      const leave = THREE.MathUtils.clamp(
        (heroRect.bottom + window.innerHeight * 0.15) / (window.innerHeight * 0.35),
        0,
        1,
      );
      const opacity = Math.min(enter, leave);
      portal.visible = opacity > 0.005;
      portalMaterials.forEach(({ material, opacity: baseOpacity }) => {
        material.opacity = baseOpacity * opacity;
      });
    };

    const render = () => renderer.render(scene, camera);

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      syncPortalToPortrait();
      render();
    };

    const animate = (time: number) => {
      if (document.hidden) {
        frameId = 0;
        return;
      }

      if (time - lastFrame >= frameInterval) {
        lastFrame = time;
        portal.rotation.y = Math.sin(time * 0.00017) * 0.035;
        portal.rotation.z = Math.sin(time * 0.00012) * 0.012;
        mainRing.rotation.z = time * 0.000055;
        innerRing.rotation.z = -time * 0.000075;
        outerRing.rotation.z = -time * 0.000038;
        energyOrbit.rotation.z = -0.28 + time * 0.00011;
        outerTrail.rotation.z = 0.52 - time * 0.000045;
        ringParticles.rotation.z = -time * 0.00016;
        sparks.rotation.z = time * 0.0002;
        aura.scale.setScalar(1 + Math.sin(time * 0.00042) * 0.012);
        portalLight.intensity = 62 + Math.sin(time * 0.00063) * 4;
        stars.rotation.y = Math.sin(time * 0.000025) * 0.025;
        ambientDust.rotation.y = Math.sin(time * 0.00007) * 0.025;
        for (let index = 0; index < dustCount; index += 1) {
          const vertical = index * 3 + 1;
          dustPositions[vertical] += dustDrift[index];
          if (dustPositions[vertical] > 7.5) dustPositions[vertical] = -7.5;
        }
        dustGeometry.attributes.position.needsUpdate = true;
        camera.position.x = pointerX * 0.16;
        camera.position.y = -pointerY * 0.1;
        syncPortalToPortrait();
        render();
      }

      frameId = window.requestAnimationFrame(animate);
    };

    const startAnimation = () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      lastFrame = 0;
      if (!reducedMotion && !document.hidden) {
        frameId = window.requestAnimationFrame(animate);
      } else {
        syncPortalToPortrait();
        render();
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
      } else {
        startAnimation();
      }
    };

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      startAnimation();
    };

    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(() => {
          syncPortalToPortrait();
          render();
        });
    if (hero) resizeObserver?.observe(hero);
    if (portrait) resizeObserver?.observe(portrait);

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', syncPortalToPortrait, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    motionPreference.addEventListener('change', handleMotionChange);

    resize();
    startAnimation();

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', syncPortalToPortrait);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      motionPreference.removeEventListener('change', handleMotionChange);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      document.documentElement.classList.remove('webgl-active');
    };
  }, []);

  return <div ref={mountRef} className="portfolio-scene" />;
}
