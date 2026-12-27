// Small bridge so the YAYA GO city code runs on this game's three.js build (r149).
import * as THREE from 'three';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const T = (he) => he;
export const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(c), roughness: .55 }, o));
export const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const ctex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
