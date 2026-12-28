import * as THREE from 'three';

const MAX_RIPPLES = 8;

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveOctaves;
  uniform vec4 uRipples[${MAX_RIPPLES}]; // xy = world xz, z = age (seconds), w = strength

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vCrest;
  varying float vRippleEnergy;

  // Gerstner wave returning (dx, dy, dz) displacement and accumulating tangent/binormal
  vec3 gerstnerWave(
    vec2 pos,
    vec2 dir,
    float steepness,
    float wavelength,
    float speed,
    float time,
    inout vec3 tangent,
    inout vec3 binormal
  ) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * time);
    float a = steepness / k;

    float sinF = sin(f);
    float cosF = cos(f);

    tangent += vec3(
      -d.x * d.x * (steepness * sinF),
      d.x * (steepness * cosF),
      -d.x * d.y * (steepness * sinF)
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sinF),
      d.y * (steepness * cosF),
      -d.y * d.y * (steepness * sinF)
    );

    return vec3(
      d.x * (a * cosF),
      a * sinF,
      d.y * (a * cosF)
    );
  }

  void main() {
    vec4 worldBase = modelMatrix * vec4(position, 1.0);
    vec2 p = worldBase.xz;

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 disp = vec3(0.0);

    // Primary realistic ocean/pool Gerstner swells
    disp += gerstnerWave(p, vec2(0.86, 0.51), 0.11, 13.5, 0.55, uTime, tangent, binormal);
    disp += gerstnerWave(p, vec2(-0.63, 0.77), 0.09, 8.2, 0.62, uTime, tangent, binormal);

    if (uWaveOctaves >= 2.5) {
      disp += gerstnerWave(p, vec2(0.28, -0.96), 0.065, 4.9, 0.72, uTime, tangent, binormal);
      disp += gerstnerWave(p, vec2(-0.92, -0.39), 0.05, 3.1, 0.85, uTime, tangent, binormal);
    }
    if (uWaveOctaves >= 3.5) {
      disp += gerstnerWave(p, vec2(0.55, -0.83), 0.035, 1.9, 0.95, uTime, tangent, binormal);
    }

    // Interactive expanding concentric mouse-hover ripples
    float rippleH = 0.0;
    float rippleDx = 0.0;
    float rippleDz = 0.0;
    float rippleEnergy = 0.0;

    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRipples[i];
      if (r.w > 0.001) {
        vec2 diff = p - r.xy;
        float dist = length(diff);
        float age = r.z;
        float waveFront = age * 3.8; // expansion speed (units/sec)
        float distFromFront = dist - waveFront;
        float envelope = exp(-distFromFront * distFromFront * 1.15) * exp(-age * 0.95) * r.w;
        float freq = 5.4;
        float phase = distFromFront * freq;

        float h = sin(phase) * 0.14 * envelope;
        float dh = cos(phase) * freq * 0.14 * envelope;

        vec2 dir = dist > 0.001 ? diff / dist : vec2(0.0);
        rippleH += h;
        rippleDx += dh * dir.x;
        rippleDz += dh * dir.y;
        rippleEnergy += envelope;
      }
    }

    worldBase.x += disp.x;
    worldBase.y += disp.y + rippleH;
    worldBase.z += disp.z;

    vec3 baseNormal = normalize(cross(binormal, tangent));
    vec3 rippleNormal = normalize(vec3(-rippleDx, 1.0, -rippleDz));
    vNormal = normalize(vec3(baseNormal.x + rippleNormal.x * 1.35, baseNormal.y, baseNormal.z + rippleNormal.z * 1.35));

    vWorldPos = worldBase.xyz;
    vWaveHeight = disp.y + rippleH;
    vCrest = smoothstep(0.14, 0.42, disp.y + rippleH);
    vRippleEnergy = clamp(rippleEnergy, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldBase;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uChampagne;
  uniform float uWaveOctaves;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vCrest;
  varying float vRippleEnergy;

  // Hash & 2D value noise for organic micro-detail & caustics
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  // Animated capillary micro-ripple normal map
  vec3 capillaryNormal(vec2 p, float t) {
    float e = 0.06;
    float h0 = fbm(p * 1.15 + vec2(t * 0.28, -t * 0.21))
             + 0.45 * fbm(p * 2.6 - vec2(t * 0.42, t * 0.31));
    float hx = fbm((p + vec2(e, 0.0)) * 1.15 + vec2(t * 0.28, -t * 0.21))
             + 0.45 * fbm((p + vec2(e, 0.0)) * 2.6 - vec2(t * 0.42, t * 0.31));
    float hz = fbm((p + vec2(0.0, e)) * 1.15 + vec2(t * 0.28, -t * 0.21))
             + 0.45 * fbm((p + vec2(0.0, e)) * 2.6 - vec2(t * 0.42, t * 0.31));
    return normalize(vec3((h0 - hx) * 1.15, 1.0, (h0 - hz) * 1.15));
  }

  // Subtle GGX-inspired microfacet specular lobe
  float ggxSpec(vec3 N, vec3 V, vec3 L, float roughness) {
    vec3 H = normalize(V + L);
    float NoH = max(dot(N, H), 0.0);
    float a = roughness * roughness;
    float a2 = a * a;
    float denom = (NoH * NoH * (a2 - 1.0) + 1.0);
    return a2 / (3.14159265 * denom * denom + 0.0001);
  }

  void main() {
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 N = normalize(vNormal);

    // Layer crisp capillary waves over Gerstner macro normals
    if (uWaveOctaves >= 2.5) {
      vec3 cN = capillaryNormal(vWorldPos.xz, uTime);
      N = normalize(mix(N, cN, 0.48));
    }

    // Physically-based Schlick Fresnel (IOR 1.333 for water -> F0 = 0.02)
    float NoV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);

    // Rich sky, horizon & sun reflection
    vec3 R = reflect(-V, N);
    float skyY = clamp(R.y, 0.0, 1.0);
    vec3 envColor = mix(uSkyHorizon, uSkyZenith, pow(skyY, 0.55));
    float sunDisk = pow(max(dot(R, uSunDir), 0.0), 320.0);
    float sunHalo = pow(max(dot(R, uSunDir), 0.0), 10.0);
    envColor += vec3(1.0, 0.96, 0.88) * sunDisk * 2.2;
    envColor = mix(envColor, vec3(0.98, 0.92, 0.80), sunHalo * 0.32);

    // Fake subtle architectural silhouette reflection near the central plinth
    vec2 plinthCenter = vec2(1.8, -1.5);
    float distCenter = length(vWorldPos.xz - plinthCenter);

    // Beer-Lambert depth absorption (crystal shallows near plinth -> deep sapphire/teal)
    float opticalDepth = clamp((distCenter - 2.6) * 0.14 - vWaveHeight * 0.45, 0.0, 1.0);
    vec3 absorption = mix(uShallowColor, uDeepColor, smoothstep(0.0, 1.0, opticalDepth));

    // Subsurface scattering glow when sunlight passes through wave crests
    vec3 sssDir = normalize(uSunDir + N * 0.45);
    float sss = pow(clamp(dot(V, -sssDir), 0.0, 1.0), 3.0) * (0.4 + vCrest * 0.9);
    vec3 sssColor = vec3(0.45, 0.86, 0.95) * sss * 0.42;

    // Animated caustic web in shallow water around plinth
    float caustics = 0.0;
    if (uWaveOctaves >= 2.5) {
      float n1 = fbm(vWorldPos.xz * 1.4 + vec2(uTime * 0.22, -uTime * 0.18));
      float n2 = fbm(vWorldPos.xz * 1.9 - vec2(uTime * 0.19, uTime * 0.25));
      float web = pow(clamp(1.0 - abs(n1 - n2) * 3.8, 0.0, 1.0), 4.0);
      float shallowMask = exp(-max(distCenter - 3.0, 0.0) * 0.28);
      caustics = web * shallowMask * 0.38;
    }

    vec3 waterBody = absorption + sssColor + vec3(0.92, 0.98, 1.0) * caustics;

    // Blend refraction body & Fresnel reflection
    vec3 color = mix(waterBody, envColor, clamp(fresnel * 0.92 + 0.06, 0.06, 0.95));

    // Dual-roughness GGX sun glitter
    float specSharp = ggxSpec(N, V, uSunDir, 0.045);
    float specBroad = ggxSpec(N, V, uSunDir, 0.22);
    color += vec3(1.0, 0.97, 0.9) * specSharp * 0.85;
    color += uChampagne * specBroad * 0.14;

    // Crisp micro-foam at plinth shoreline & interactive ripple peaks
    float shoreDist = abs(distCenter - 3.55);
    float shoreFoam = smoothstep(0.42, 0.0, shoreDist) * (0.55 + 0.45 * fbm(vWorldPos.xz * 4.5 + uTime * 0.4));
    float rippleFoam = smoothstep(0.28, 0.85, vRippleEnergy) * 0.28;
    float crestFoam = smoothstep(0.48, 0.95, vCrest) * fbm(vWorldPos.xz * 3.2 - uTime * 0.3) * 0.22;
    color = mix(color, vec3(0.98, 0.99, 1.0), clamp(shoreFoam + rippleFoam + crestFoam, 0.0, 0.72));

    // Exponential atmospheric horizon fog seamlessly into Porcelain #F6F4EF
    float dist = length(uCameraPos - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createWaterSurface({ segments = 160, waveOctaves = 4 } = {}) {
  const geometry = new THREE.PlaneGeometry(140, 140, segments, segments);
  geometry.rotateX(-Math.PI / 2);

  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, 10, 0));

  const material = new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uWaveOctaves: { value: waveOctaves },
      uRipples: { value: ripples },
      uCameraPos: { value: new THREE.Vector3() },
      uSunDir: { value: new THREE.Vector3(0.52, 0.42, -0.74).normalize() },
      uFogColor: { value: new THREE.Color('#F6F4EF') },
      uFogDensity: { value: 0.0165 },
      uShallowColor: { value: new THREE.Color('#8ED0E6') },
      uDeepColor: { value: new THREE.Color('#275A73') },
      uSkyZenith: { value: new THREE.Color('#E8F1F6') },
      uSkyHorizon: { value: new THREE.Color('#F6F4EF') },
      uChampagne: { value: new THREE.Color('#B99A65') },
    },
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0;
  mesh.receiveShadow = false;

  return {
    mesh,
    material,
    maxRipples: MAX_RIPPLES,
    ripples,
    rebuildGeometry(newSegments) {
      mesh.geometry.dispose();
      const nextGeo = new THREE.PlaneGeometry(140, 140, newSegments, newSegments);
      nextGeo.rotateX(-Math.PI / 2);
      mesh.geometry = nextGeo;
    },
  };
}
