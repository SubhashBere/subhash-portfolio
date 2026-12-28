import * as THREE from 'three';

export function setupLighting(scene) {
  scene.background = new THREE.Color('#F6F4EF');
  scene.fog = new THREE.FogExp2('#F6F4EF', 0.0175);

  // Warm luxury daylight hemisphere
  const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#E2D8C7', 1.15);
  hemiLight.position.set(0, 24, 0);
  scene.add(hemiLight);

  // Key sun light with warm ivory-champagne tint
  const sunLight = new THREE.DirectionalLight('#FFF7EA', 1.75);
  sunLight.position.set(14, 16, -18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 55;
  sunLight.shadow.camera.left = -14;
  sunLight.shadow.camera.right = 14;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -14;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Cool Ice-Blue XR rim light
  const rimLight = new THREE.DirectionalLight('#8CCFE8', 0.85);
  rimLight.position.set(-12, 8, 10);
  scene.add(rimLight);

  return { hemiLight, sunLight, rimLight };
}
