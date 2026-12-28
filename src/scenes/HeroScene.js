import * as THREE from 'three';
import { createWaterSurface } from './WaterShader.js';
import { createHDRISky } from './HDRISky.js';
import { createArchitecturalPBRMaps, createSurfaceDecalTexture } from './ProceduralTextures.js';
import { createTerrainAndSkyline } from './TerrainAndSkyline.js';
import { createVolumetricsAndParticles } from './Volumetrics.js';
import { createPostPipeline } from './PostProcessing.js';
import { setupLighting } from './Lighting.js';
import { CameraController } from './CameraController.js';
import { QUALITY_PRESETS } from '../utils/deviceDetection.js';
import { disposeScene } from '../utils/cleanup.js';

export class HeroScene {
  constructor(canvas, { initialTier = 'high', reducedMotion = false } = {}) {
    this.canvas = canvas;
    this.tier = initialTier;
    this.reducedMotion = reducedMotion;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    this.sunDir = new THREE.Vector3(-0.62, 0.26, -0.74).normalize();
    this.lighting = setupLighting(this.scene);
    this.hdri = createHDRISky(this.renderer, this.scene, this.sunDir);
    this.pbrMaps = createArchitecturalPBRMaps(256);

    this.cameraController = new CameraController(this.camera, { reducedMotion });

    this.pointerNdc = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointerHit = new THREE.Vector3(2.8, 0, -1.8);
    this.lastRipplePos = new THREE.Vector2(999, 999);
    this.rippleCursor = 0;

    this._buildEnvironment();
    this.post = createPostPipeline(this.renderer, this.scene, this.camera);
    this.setQualityTier(this.tier);
    this.resize();
  }

  _buildEnvironment() {
    const preset = QUALITY_PRESETS[this.tier] || QUALITY_PRESETS.high;

    // 1. Calm, glassy reflective warm-luxury water (retains interactive ripples!)
    this.water = createWaterSurface({
      segments: preset.waterSegments,
      waveOctaves: preset.waveOctaves,
    });
    const wu = this.water.material.uniforms;
    wu.uSunDir.value.copy(this.sunDir);
    wu.uShallowColor.value.set('#BED6E2');
    wu.uDeepColor.value.set('#6E8FA3');
    wu.uSkyZenith.value.set('#DCE8F2');
    wu.uSkyHorizon.value.set('#FAF6EE');
    wu.uFogColor.value.set('#F7F2E9');
    wu.uFogDensity.value = 0.0155;
    this.scene.add(this.water.mesh);

    // 2. Soft distant mountains + right-side skyline
    this.skyline = createTerrainAndSkyline(this.pbrMaps, this.sunDir);
    this.scene.add(this.skyline.group);

    // Refined luxury PBR materials (restrained emissive so bloom NEVER overflows!)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#EAE5DC',
      map: this.pbrMaps.map,
      normalMap: this.pbrMaps.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: this.pbrMaps.roughnessMap,
      aoMap: this.pbrMaps.aoMap,
      aoMapIntensity: 0.55,
      roughness: 0.46,
      metalness: 0.08,
    });

    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: '#6C737B',
      roughnessMap: this.pbrMaps.roughnessMap,
      normalMap: this.pbrMaps.normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.34,
      metalness: 0.82,
    });

    const champagneMat = new THREE.MeshStandardMaterial({
      color: '#B99A65',
      roughness: 0.26,
      metalness: 0.88,
    });

    // Restrained cyan accent (NO red/yellow clipping!)
    const cyanAccentMat = new THREE.MeshStandardMaterial({
      color: '#8CCFE8',
      emissive: '#6FC6E8',
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.15,
    });

    const diamondMat = new THREE.MeshPhysicalMaterial({
      color: '#A8DAF0',
      emissive: '#3891C2',
      emissiveIntensity: 0.32,
      roughness: 0.08,
      metalness: 0.18,
      transparent: true,
      opacity: 0.84,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      flatShading: true,
    });

    const diamondWireMat = new THREE.MeshBasicMaterial({
      color: '#E8F7FD',
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });

    // 3. Monumental Portal Ring shifted right (x = 2.85) so left headline is 100% clean
    this.archGroup = new THREE.Group();
    this.archGroup.position.set(2.85, 0, -1.8);

    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.8, 0.34, 64), stoneMat);
    basePlinth.position.y = 0.06;
    basePlinth.receiveShadow = true;
    this.archGroup.add(basePlinth);

    const upperPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.45, 0.2, 64), stoneMat);
    upperPlinth.position.y = 0.32;
    upperPlinth.receiveShadow = true;
    this.archGroup.add(upperPlinth);

    const decalTex = createSurfaceDecalTexture(256);
    const decalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.22, 64),
      new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    decalDisc.rotation.x = -Math.PI / 2;
    decalDisc.position.y = 0.43;
    this.archGroup.add(decalDisc);

    // Subtle delicate cyan ring inlaid on plinth
    const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.02, 16, 80), cyanAccentMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.43;
    this.archGroup.add(plinthRing);

    // Sleek full circular brushed gunmetal portal ring
    const portalRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.24, 28, 96), gunmetalMat);
    portalRing.position.set(0, 2.95, -0.45);
    portalRing.castShadow = true;
    portalRing.receiveShadow = true;
    this.archGroup.add(portalRing);

    const portalGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.028, 16, 96), champagneMat);
    portalGoldTrim.position.set(0, 2.95, -0.32);
    this.archGroup.add(portalGoldTrim);

    const portalCyanTrim = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.016, 14, 96), cyanAccentMat);
    portalCyanTrim.position.set(0, 2.95, -0.26);
    this.archGroup.add(portalCyanTrim);

    this.scene.add(this.archGroup);

    // 4. Crisp Faceted Ice-Blue Diamond Core
    this.holoGroup = new THREE.Group();
    this.holoGroup.position.set(2.85, 2.65, -1.8);

    const diamondGeo = new THREE.OctahedronGeometry(1.08, 0);
    diamondGeo.scale(0.84, 1.38, 0.84);

    this.holoCore = new THREE.Mesh(diamondGeo, diamondMat);
    this.holoGroup.add(this.holoCore);

    this.holoWire = new THREE.Mesh(diamondGeo.clone(), diamondWireMat);
    this.holoWire.scale.setScalar(1.05);
    this.holoGroup.add(this.holoWire);

    // Delicate orbital rings sweeping around the portal
    const orbitMat = new THREE.MeshBasicMaterial({
      color: '#7AC8E8',
      transparent: true,
      opacity: 0.58,
    });
    this.orbit1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.014, 10, 96), orbitMat);
    this.orbit1.rotation.set(Math.PI * 0.44, 0.25, 0.1);
    this.holoGroup.add(this.orbit1);

    this.orbit2 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.012, 10, 96), orbitMat);
    this.orbit2.rotation.set(Math.PI * 0.55, -0.28, -0.14);
    this.holoGroup.add(this.orbit2);

    this.ringGold = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.016, 12, 84), champagneMat);
    this.ringGold.rotation.x = Math.PI * 0.38;
    this.holoGroup.add(this.ringGold);

    this.scene.add(this.holoGroup);

    // 5. Subtle Volumetric Light Shafts, Mist & Fine Dust Motes (toned way down!)
    this.volumetrics = createVolumetricsAndParticles(this.scene, {
      particleCount: Math.min(72, preset.particleCount),
    });
  }

  _spawnRipple(x, z, strength = 0.85) {
    if (this.reducedMotion || !this.water) return;
    const slot = this.water.ripples[this.rippleCursor];
    slot.set(x, z, 0, strength);
    this.rippleCursor = (this.rippleCursor + 1) % this.water.maxRipples;
  }

  setQualityTier(tier) {
    const preset = QUALITY_PRESETS[tier] || QUALITY_PRESETS.high;
    this.tier = tier;

    const dpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.lighting.sunLight.castShadow = preset.shadows;

    if (this.water) {
      this.water.material.uniforms.uWaveOctaves.value = preset.waveOctaves;
      this.water.rebuildGeometry(preset.waterSegments);
    }

    if (this.post) {
      this.post.enabled = tier !== 'performance';
      this.post.bloomPass.enabled = tier === 'high';
      this.post.resize(window.innerWidth, window.innerHeight, dpr);
    }
  }

  setPointer(clientX, clientY) {
    const nx = (clientX / window.innerWidth) * 2 - 1;
    const ny = -(clientY / window.innerHeight) * 2 + 1;
    this.pointerNdc.set(nx, ny);
    this.cameraController.setPointer(nx, ny);

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.waterPlane, this.pointerHit)) {
      const dist = Math.hypot(
        this.pointerHit.x - this.lastRipplePos.x,
        this.pointerHit.z - this.lastRipplePos.y
      );
      if (dist > 0.72) {
        this._spawnRipple(this.pointerHit.x, this.pointerHit.z, 0.78);
        this.lastRipplePos.set(this.pointerHit.x, this.pointerHit.z);
      }
    }
  }

  triggerSplash(clientX, clientY) {
    const nx = (clientX / window.innerWidth) * 2 - 1;
    const ny = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    if (this.raycaster.ray.intersectPlane(this.waterPlane, this.pointerHit)) {
      this._spawnRipple(this.pointerHit.x, this.pointerHit.z, 1.35);
    }
  }

  setScrollProgress(t) {
    this.cameraController.setScrollProgress(t);
  }

  setMotionBlur(amount) {
    if (this.post && !this.reducedMotion) {
      this.post.setMotionBlur(amount);
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const preset = QUALITY_PRESETS[this.tier] || QUALITY_PRESETS.high;
    const dpr = Math.min(window.devicePixelRatio || 1, preset.maxDpr);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.post) {
      this.post.resize(width, height, dpr);
    }
  }

  update(elapsed, delta) {
    this.cameraController.update(elapsed, delta);

    for (let i = 0; i < this.water.maxRipples; i++) {
      const r = this.water.ripples[i];
      if (r.w > 0.001) {
        r.z += delta;
        if (r.z > 4.2) r.w = 0;
      }
    }

    const u = this.water.material.uniforms;
    u.uTime.value = this.reducedMotion ? 0 : elapsed;
    u.uCameraPos.value.copy(this.camera.position);

    if (this.hdri) {
      this.hdri.uniforms.uTime.value = this.reducedMotion ? 0 : elapsed;
    }
    if (this.skyline) {
      this.skyline.terrainUniforms.uCameraPos.value.copy(this.camera.position);
    }

    if (!this.reducedMotion) {
      this.holoGroup.position.y = 2.65 + Math.sin(elapsed * 1.1) * 0.12;
      this.holoCore.rotation.y = elapsed * 0.3 + this.pointerNdc.x * 0.38;
      this.holoWire.rotation.y = elapsed * 0.3 + this.pointerNdc.x * 0.38;
      this.orbit1.rotation.z = elapsed * 0.22;
      this.orbit2.rotation.z = -elapsed * 0.16;
      this.ringGold.rotation.z = elapsed * 0.12;
      this.volumetrics.update(elapsed, this.camera);
    }

    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.hdri) this.hdri.dispose();
    if (this.post) this.post.dispose();
    disposeScene(this.scene);
    this.renderer.dispose();
  }
}
