// 小工具：把很多基本形狀合成一個有頂點顏色的網格（畫面統一、又省效能）
import * as THREE from "three";
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
export const sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
// part = [形狀, 顏色, [位置], [旋轉], [縮放]]
export function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(M.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)));
    const a = g.attributes.position.array, n = g.attributes.normal.array; C.set(color);
    for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(C.r, C.g, C.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
