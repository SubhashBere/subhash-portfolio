import * as THREE from 'three';
import { createSmokeTexture } from './ProceduralTextures.js';

const SHAFT_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHAFT_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float edgeFade = pow(abs(dot(vNormal, vViewDir)), 1.8);
    float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float shimmer = 0.85 + 0.15 * sin(vUv.y * 8.0 - uTime * 0.9);
    float alpha = edgeFade * verticalFade * shimmer * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Adds volumetric light shafts, drifting volumetric mist/smoke layers,
 * and GPU-friendly InstancedMesh particles.
 */
export function createVolumetricsAndParticles(scene, { particleCount = 180 } = {}) {
  const group = new THREE.Group();

  // 1. Volumetric Light Shafts streaming around the holographic crystal
  const shaftUniforms = {
    uColor: { value: new THREE.Color('#BFE6F7') },
    uOpacity: { value: 0.18 },
    uTime: { value: 0 },
  };
  const shaftMat = new THREE.ShaderMaterial({
    vertexShader: SHAFT_VERTEX_SHADER,
    fragmentShader: SHAFT_FRAGMENT_SHADER,
    uniforms: shaftUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shaft1 = new THREE.Mesh(new THREE.ConeGeometry(2.8, 11.5, 24, 1, true), shaftMat);
  shaft1.position.set(1.8, 4.4, -1.5);
  shaft1.rotation.z = 0.24;
  group.add(shaft1);

  const shaftMatWarm = shaftMat.clone();
  shaftMatWarm.uniforms = {
    uColor: { value: new THREE.Color('#F5DAB2') },
    uOpacity: { value: 0.11 },
    uTime: { value: 0 },
  };
  const shaft2 = new THREE.Mesh(new THREE.ConeGeometry(3.6, 13.0, 24, 1, true), shaftMatWarm);
  shaft2.position.set(-1.5, 5.2, -3.8);
  shaft2.rotation.z = -0.35;
  group.add(shaft2);

  // 2. Volumetric Smoke / Mist Drifting Clouds near the Waterline
  const smokeTex = createSmokeTexture(128);
  const smokeMat = new THREE.MeshBasicMaterial({
    map: smokeTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const smokeClouds = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const radius = 3.2 + (i % 3) * 2.2;
    const s = 4.2 + (i % 4) * 1.4;
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.55), smokeMat);
    puff.position.set(
      1.8 + Math.cos(angle) * radius,
      0.55 + (i % 2) * 0.35,
      -1.5 + Math.sin(angle) * radius
    );
    puff.userData = { angle, radius, speed: 0.04 + (i % 3) * 0.015, baseY: puff.position.y };
    smokeClouds.push(puff);
    group.add(puff);
  }

  // 3. Instanced Particles (subtle fine champagne dust motes — no bright snowballs!)
  const instGeo = new THREE.OctahedronGeometry(0.022, 0);
  const instMat = new THREE.MeshStandardMaterial({
    color: '#F5EAD6',
    emissive: '#B99A65',
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.5,
  });

  const instanced = new THREE.InstancedMesh(instGeo, instMat, particleCount);
  const dummy = new THREE.Object3D();
  const particleData = [];

  for (let i = 0; i < particleCount; i++) {
    const x = (Math.random() - 0.5) * 24 + 1.8;
    const y = Math.random() * 6.5 + 0.4;
    const z = (Math.random() - 0.5) * 18 - 1.5;
    const scale = 0.45 + Math.random() * 1.15;
    const speed = 0.12 + Math.random() * 0.22;
    const phase = Math.random() * Math.PI * 2;
    particleData.push({ x, y, z, scale, speed, phase });

    dummy.position.set(x, y, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
  }
  instanced.instanceMatrix.needsUpdate = true;
  group.add(instanced);

  scene.add(group);

  return {
    group,
    update(elapsed, camera) {
      shaftUniforms.uTime.value = elapsed;
      shaftMatWarm.uniforms.uTime.value = elapsed;

      for (const puff of smokeClouds) {
        const d = puff.userData;
        const a = d.angle + elapsed * d.speed;
        puff.position.x = 1.8 + Math.cos(a) * d.radius;
        puff.position.z = -1.5 + Math.sin(a) * d.radius;
        puff.position.y = d.baseY + Math.sin(elapsed * 0.5 + d.angle) * 0.12;
        puff.lookAt(camera.position);
      }

      for (let i = 0; i < particleData.length; i++) {
        const p = particleData[i];
        const y = ((p.y + elapsed * p.speed) % 6.8) + 0.35;
        dummy.position.set(p.x + Math.sin(elapsed * 0.5 + p.phase) * 0.2, y, p.z);
        dummy.rotation.set(elapsed * 0.6 + p.phase, elapsed * 0.4, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;
    },
  };
}
