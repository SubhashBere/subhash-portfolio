import * as THREE from 'three';

/**
 * Cinematic camera rig with slow ambient drift, pointer parallax, and scroll readiness.
 */
export class CameraController {
  constructor(camera, { reducedMotion = false } = {}) {
    this.camera = camera;
    this.reducedMotion = reducedMotion;

    // Offset slightly left-shifted target so architectural focal point sits right of hero copy
    this.basePos = new THREE.Vector3(-1.4, 3.35, 11.2);
    this.baseTarget = new THREE.Vector3(1.6, 2.05, -1.6);

    this.pointer = new THREE.Vector2(0, 0);
    this.smoothedPointer = new THREE.Vector2(0, 0);
    this.scrollProgress = 0;

    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseTarget);
  }

  setPointer(nx, ny) {
    this.pointer.set(nx, ny);
  }

  setScrollProgress(t) {
    this.scrollProgress = Math.max(0, Math.min(1, t));
  }

  update(elapsed, delta) {
    const damp = 1 - Math.exp(-3.2 * delta);
    this.smoothedPointer.lerp(this.pointer, damp);

    const driftX = this.reducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.35;
    const driftY = this.reducedMotion ? 0 : Math.cos(elapsed * 0.17) * 0.14;

    const parallaxX = this.reducedMotion ? 0 : this.smoothedPointer.x * 0.65;
    const parallaxY = this.reducedMotion ? 0 : this.smoothedPointer.y * 0.32;

    const scrollZ = this.scrollProgress * -4.2;
    const scrollY = this.scrollProgress * 0.9;

    this.camera.position.set(
      this.basePos.x + driftX + parallaxX,
      this.basePos.y + driftY + parallaxY + scrollY,
      this.basePos.z + scrollZ
    );

    this.camera.lookAt(
      this.baseTarget.x + parallaxX * 0.25,
      this.baseTarget.y + parallaxY * 0.18,
      this.baseTarget.z
    );
  }
}
