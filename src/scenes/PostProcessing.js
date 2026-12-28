import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const COLOR_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uBlurAmount: { value: 0.0 },
    uVignette: { value: 0.14 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uBlurAmount;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 center = vUv - 0.5;
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // Subtle scroll/velocity radial motion blur (zero cost when idle)
      if (uBlurAmount > 0.0005) {
        vec3 accum = col;
        for (int i = 1; i <= 4; i++) {
          float s = float(i) * uBlurAmount;
          accum += texture2D(tDiffuse, vUv - center * s).rgb;
        }
        col = accum / 5.0;
      }

      // Soft ACES-safe clamp to prevent negative/inverted channel artifacts
      col = max(col, vec3(0.0));
      col = col / (col + vec3(1.0)) * 1.18;
      col = clamp(col, 0.0, 1.0);

      // Luxury warm-ivory highlight & delicate cool-silver shadow grading
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shadowTint = vec3(0.97, 0.985, 1.01);
      vec3 highlightTint = vec3(1.02, 1.00, 0.96);
      col *= mix(shadowTint, highlightTint, smoothstep(0.15, 0.85, luma));

      // Gentle clamped S-curve (safe because col is strictly in [0, 1])
      vec3 curved = col * col * (3.0 - 2.0 * col);
      col = mix(col, curved, 0.08);

      // Very soft vignette keeping edges bright and airy
      float dist = length(center);
      col *= smoothstep(1.15, 0.35, dist * (1.0 + uVignette));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

/**
 * Lightweight post-processing pipeline: restrained Bloom + safe Color Grade + subtle Motion Blur.
 */
export function createPostPipeline(renderer, scene, camera) {
  const size = new THREE.Vector2(window.innerWidth, window.innerHeight);
  const composer = new EffectComposer(renderer);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Restrained bloom so emissive trims softly glow without blowing out to white
  const bloomPass = new UnrealBloomPass(size, 0.14, 0.45, 0.94);
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(COLOR_GRADE_SHADER);
  composer.addPass(gradePass);

  return {
    composer,
    bloomPass,
    gradePass,
    enabled: true,
    setMotionBlur(amount) {
      gradePass.uniforms.uBlurAmount.value = Math.min(0.018, Math.max(0, amount));
    },
    resize(width, height, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
      bloomPass.resolution.set(width, height);
    },
    render() {
      if (this.enabled) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
    dispose() {
      bloomPass.dispose();
      composer.dispose();
    },
  };
}
