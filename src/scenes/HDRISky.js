import * as THREE from 'three';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uWarmGlowColor;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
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
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = clamp(dir.y, -0.15, 1.0);
    float h = clamp(dir.y, 0.0, 1.0);

    // Bright luxury warm-ivory horizon transitioning smoothly into soft sky blue
    vec3 sky = mix(uHorizonColor, uMidSkyColor, pow(h, 0.48));
    sky = mix(sky, uZenithColor, smoothstep(0.32, 0.95, h));

    // Gentle golden-hour scattering
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float horizonBand = exp(-abs(y) * 4.5);
    sky = mix(sky, uWarmGlowColor, horizonBand * (0.26 + 0.34 * pow(sunDot, 2.0)));

    // Restrained sun glow (no blinding HDR blowout)
    float sunHalo = pow(sunDot, 14.0) * 0.32 + pow(sunDot, 64.0) * 0.38;
    sky += vec3(1.0, 0.95, 0.86) * sunHalo;

    // Soft bright wispy clouds
    if (dir.y > 0.04) {
      vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.05;
      float c = fbm(cloudUv + vec2(uTime * 0.006, -uTime * 0.003));
      float cloudMask = smoothstep(0.44, 0.80, c) * smoothstep(0.04, 0.24, dir.y);
      vec3 cloudColor = mix(vec3(0.99, 0.98, 0.96), vec3(1.0, 0.96, 0.90), pow(sunDot, 2.0));
      sky = mix(sky, cloudColor, cloudMask * 0.62);
    }

    if (dir.y < 0.0) {
      sky = mix(uHorizonColor, vec3(0.84, 0.87, 0.90), clamp(-dir.y * 3.5, 0.0, 1.0));
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createHDRISky(renderer, scene, sunDir = new THREE.Vector3(-0.62, 0.26, -0.74)) {
  const skyUniforms = {
    uSunDir: { value: sunDir.clone().normalize() },
    uZenithColor: { value: new THREE.Color('#B4CEE3') },
    uMidSkyColor: { value: new THREE.Color('#E3ECF2') },
    uHorizonColor: { value: new THREE.Color('#FAF6EE') },
    uWarmGlowColor: { value: new THREE.Color('#F7E7CE') },
    uTime: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(140, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), skyMat.clone());
  envScene.add(envSky);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;

  envSky.geometry.dispose();
  envSky.material.dispose();
  pmrem.dispose();

  return {
    mesh: skyMesh,
    uniforms: skyUniforms,
    envRT,
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      envRT.dispose();
    },
  };
}
