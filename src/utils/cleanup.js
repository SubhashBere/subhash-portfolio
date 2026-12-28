/**
 * Disposes Three.js geometries, materials, and textures cleanly to prevent GPU memory leaks.
 */
export function disposeMaterial(material) {
  if (!material) return;
  const materials = Array.isArray(material) ? material : [material];
  for (const mat of materials) {
    for (const key of Object.keys(mat)) {
      const value = mat[key];
      if (value && typeof value === 'object' && typeof value.dispose === 'function') {
        value.dispose();
      }
    }
    mat.dispose();
  }
}

export function disposeScene(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      disposeMaterial(obj.material);
    }
  });
}
