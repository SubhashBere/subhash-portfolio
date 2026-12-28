import * as THREE from 'three';

const TERRAIN_VERTEX_SHADER = /* glsl */ `
  varying float vElevation;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float ridgedFbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      float n = 1.0 - abs(noise(p * freq) * 2.0 - 1.0);
      sum += n * n * amp;
      p = rot * p;
      freq *= 2.08;
      amp *= 0.48;
    }
    return sum;
  }

  void main() {
    vec3 pos = position;
    vec4 wp = modelMatrix * vec4(pos, 1.0);

    float dist = length(wp.xz);
    float ringMask = smoothstep(32.0, 68.0, dist);
    float ridge = ridgedFbm(wp.xz * 0.042);
    float h = pow(ridge, 1.4) * 14.5 * ringMask - 1.0;

    // Keep foreground/left horizon low and serene for clean headline readability
    float rightBack = smoothstep(-6.0, 18.0, wp.x);
    h *= mix(0.28, 1.0, rightBack);

    pos.y += h;
    vElevation = h;

    vec4 displaced = modelMatrix * vec4(pos, 1.0);
    vWorldPos = displaced.xyz;
    vNormal = normalize(vec3(
      (ridgedFbm((wp.xz + vec2(-0.6, 0.0)) * 0.042) - ridgedFbm((wp.xz + vec2(0.6, 0.0)) * 0.042)) * 9.0,
      1.0,
      (ridgedFbm((wp.xz + vec2(0.0, -0.6)) * 0.042) - ridgedFbm((wp.xz + vec2(0.0, 0.6)) * 0.042)) * 9.0
    ));

    gl_Position = projectionMatrix * viewMatrix * displaced;
  }
`;

const TERRAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform vec3 uCameraPos;

  varying float vElevation;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDir);
    float diff = clamp(dot(N, L), 0.0, 1.0);

    vec3 rockLow = vec3(0.72, 0.75, 0.79);
    vec3 rockMid = vec3(0.84, 0.81, 0.76);
    vec3 peak = vec3(0.95, 0.93, 0.90);

    float elevT = clamp(vElevation / 11.0, 0.0, 1.0);
    vec3 albedo = mix(rockLow, rockMid, smoothstep(0.05, 0.55, elevT));
    albedo = mix(albedo, peak, smoothstep(0.65, 0.95, elevT));

    vec3 color = albedo * (0.68 + 0.36 * diff);

    // Soft atmospheric aerial perspective fading into warm ivory sky
    float dist = length(uCameraPos - vWorldPos);
    float fog = smoothstep(26.0, 96.0, dist);
    color = mix(color, uFogColor, fog * 0.92);

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Refined distant ridged-noise mountain range & sleek architectural skyline strictly on the RIGHT
 * behind the monumental portal ring so the left headline remains completely clean.
 */
export function createTerrainAndSkyline(pbrMaps, sunDir) {
  const group = new THREE.Group();

  // 1. Soft atmospheric ridged-noise mountain range
  const terrainGeo = new THREE.RingGeometry(28, 102, 96, 20);
  terrainGeo.rotateX(-Math.PI / 2);

  const terrainUniforms = {
    uSunDir: { value: sunDir.clone().normalize() },
    uFogColor: { value: new THREE.Color('#F7F2E9') },
    uCameraPos: { value: new THREE.Vector3() },
  };

  const terrainMat = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VERTEX_SHADER,
    fragmentShader: TERRAIN_FRAGMENT_SHADER,
    uniforms: terrainUniforms,
  });

  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.y = -0.3;
  group.add(terrain);

  // 2. Refined Architectural Skyline (right/background ONLY — zero left-side clutter behind text!)
  const spireMat = new THREE.MeshStandardMaterial({
    color: '#A9A6A0',
    map: pbrMaps.map,
    normalMap: pbrMaps.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: pbrMaps.roughnessMap,
    roughness: 0.42,
    metalness: 0.38,
  });

  const goldCapMat = new THREE.MeshStandardMaterial({
    color: '#B99A65',
    roughness: 0.28,
    metalness: 0.85,
  });

  const spireSpecs = [
    // Distant cluster tucked gracefully beside the right portal ring
    [7.8, -15.5, 0.65, 5.2],
    [8.8, -16.8, 0.72, 8.6],
    [9.9, -15.2, 0.58, 6.2],
    [11.2, -16.5, 0.82, 10.4],
    [12.5, -17.2, 0.64, 7.0],
    [13.8, -16.0, 0.7, 4.8],
    [1.8, -19.5, 0.55, 4.2],
    [0.6, -20.5, 0.6, 6.4],
  ];

  for (const [x, z, w, h] of spireSpecs) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.78), spireMat);
    tower.position.set(x, h * 0.5 - 0.5, z);
    tower.receiveShadow = true;
    group.add(tower);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, w * 0.78 + 0.04), goldCapMat);
    cap.position.set(x, h - 0.47, z);
    group.add(cap);
  }

  return { group, terrainUniforms };
}
