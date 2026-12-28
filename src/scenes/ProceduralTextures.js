import * as THREE from 'three';

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function configureTexture(canvas, { repeat = 2, isSRGB = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural PBR maps: albedo (with subtle edge wear), normal map,
 * roughness map, ambient occlusion map, and depth/bump map.
 */
export function createArchitecturalPBRMaps(size = 256) {
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 8;
      const v = (y / size) * 8;
      const macro = fbm(u, v, 4);
      const fine = valueNoise(u * 6, v * 6) * 0.18;
      // Subtle stone seam / travertine striations
      const strata = Math.sin(v * 3.14 + macro * 2.5) * 0.06;
      heights[y * size + x] = Math.min(1, Math.max(0, macro * 0.8 + fine + strata));
    }
  }

  // 1. Albedo + Edge Wear
  const albedoCanvas = makeCanvas(size);
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(size, size);

  // 2. Roughness Map
  const roughCanvas = makeCanvas(size);
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  // 3. Ambient Occlusion Map
  const aoCanvas = makeCanvas(size);
  const aoCtx = aoCanvas.getContext('2d');
  const aoImg = aoCtx.createImageData(size, size);

  // 4. Depth / Bump Map
  const depthCanvas = makeCanvas(size);
  const dCtx = depthCanvas.getContext('2d');
  const dImg = dCtx.createImageData(size, size);

  // 5. Normal Map (Sobel filter over heightfield)
  const normalCanvas = makeCanvas(size);
  const nCtx = normalCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);

  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const h = heights[y * size + x];

      // Local curvature proxy for edge wear
      const hL = sampleH(x - 1, y);
      const hR = sampleH(x + 1, y);
      const hU = sampleH(x, y - 1);
      const hD = sampleH(x, y + 1);
      const avg = (hL + hR + hU + hD) * 0.25;
      const edgeWear = Math.max(0, Math.min(1, (h - avg) * 6.5));

      // Warm porcelain stone with subtle weathered highlights on ridges
      const baseR = 232 + h * 18 + edgeWear * 14;
      const baseG = 226 + h * 18 + edgeWear * 12;
      const baseB = 216 + h * 16 + edgeWear * 10;
      aImg.data[idx] = Math.min(255, baseR);
      aImg.data[idx + 1] = Math.min(255, baseG);
      aImg.data[idx + 2] = Math.min(255, baseB);
      aImg.data[idx + 3] = 255;

      // Roughness: smoother on worn edges, rougher in pores
      const roughVal = Math.floor(Math.min(255, Math.max(55, (0.58 - edgeWear * 0.22 + (1 - h) * 0.2) * 255)));
      rImg.data[idx] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;

      // AO: darker in recessed crevices
      const aoVal = Math.floor(Math.min(255, Math.max(120, (0.72 + h * 0.28 - Math.max(0, avg - h) * 1.4) * 255)));
      aoImg.data[idx] = aoVal;
      aoImg.data[idx + 1] = aoVal;
      aoImg.data[idx + 2] = aoVal;
      aoImg.data[idx + 3] = 255;

      // Depth / Bump
      const dVal = Math.floor(h * 255);
      dImg.data[idx] = dVal;
      dImg.data[idx + 1] = dVal;
      dImg.data[idx + 2] = dVal;
      dImg.data[idx + 3] = 255;

      // Tangent-space Normal
      const strength = 2.4;
      const nx = (hL - hR) * strength;
      const ny = (hU - hD) * strength;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nImg.data[idx] = Math.floor(((nx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((ny / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((nz / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);
  dCtx.putImageData(dImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  return {
    map: configureTexture(albedoCanvas, { repeat: 2, isSRGB: true }),
    normalMap: configureTexture(normalCanvas, { repeat: 2 }),
    roughnessMap: configureTexture(roughCanvas, { repeat: 2 }),
    aoMap: configureTexture(aoCanvas, { repeat: 2 }),
    bumpMap: configureTexture(depthCanvas, { repeat: 2 }),
  };
}

/**
 * Generates a soft procedural volumetric smoke / mist puff texture.
 */
export function createSmokeTexture(size = 128) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, size * 0.04, cx, cx, size * 0.48);
  grad.addColorStop(0, 'rgba(255, 250, 242, 0.52)');
  grad.addColorStop(0.45, 'rgba(235, 242, 247, 0.24)');
  grad.addColorStop(1, 'rgba(246, 244, 239, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a subtle radial mineral/waterline wear decal texture for the plinth.
 */
export function createSurfaceDecalTexture(size = 256) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const cx = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle concentric scuff / water-ring markings
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(cx, cx, size * (0.28 + i * 0.085), 0, Math.PI * 2);
    ctx.strokeStyle = i === 1 ? 'rgba(185, 154, 101, 0.34)' : 'rgba(120, 114, 102, 0.16)';
    ctx.lineWidth = i === 1 ? 2.5 : 4;
    ctx.stroke();
  }

  // Fine radial brushed wear marks
  for (let a = 0; a < 90; a++) {
    const angle = (a / 90) * Math.PI * 2;
    const r0 = size * (0.22 + (a % 5) * 0.03);
    const r1 = r0 + size * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cx + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cx + Math.sin(angle) * r1);
    ctx.strokeStyle = 'rgba(140, 134, 120, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
