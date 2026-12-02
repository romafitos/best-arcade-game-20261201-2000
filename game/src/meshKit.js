// POLLEN PANIC — Bee Rush. Mesh helpers shared by every model: bright
// toon materials and a thick dark rim around each sprite, so bees, wasps
// and flowers read as bold cartoon shapes even in a small thumbnail.
import * as THREE from 'three';
import { COLORS } from './config.js';

const toonRamp = (() => {
  const data = new Uint8Array([90, 170, 255]);
  const texture = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
})();

const materialCache = new Map();

export function toon(color, emissive = 0x000000) {
  const key = `${color}:${emissive}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshToonMaterial({ color, emissive, gradientMap: toonRamp }));
  }
  return materialCache.get(key);
}

const outlineMaterial = new THREE.MeshBasicMaterial({ color: COLORS.outline, side: THREE.BackSide });

export function withOutline(mesh, thickness = 0.12) {
  const rim = new THREE.Mesh(mesh.geometry, outlineMaterial);
  const scale = 1 + thickness / Math.max(0.2, mesh.geometry.boundingSphere?.radius ?? 1);
  rim.scale.setScalar(scale);
  mesh.add(rim);
  mesh.castShadow = true;
  return mesh;
}

export function part(geometry, color, options = {}) {
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, toon(color, options.emissive));
  if (options.outline !== false) withOutline(mesh, options.rim ?? 0.12);
  mesh.castShadow = true;
  return mesh;
}
