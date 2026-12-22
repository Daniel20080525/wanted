// 城市：街道、房子、車子、總統府、天空與每一關的天色
import * as THREE from "three";
import { merge, box, sph, cyl, canvasTex, rnd } from "./shape.js?v=3";

export const solids = [];            // 擋路的方塊 {x0,z0,x1,z1,h}
const walks = [];                    // 人行道（比馬路高 12 公分）
const solid = (x, z, w, d, h = 5) => { const s = { x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, h }; solids.push(s); return s; };
export const groundY = (x, z) => { for (const w of walks) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return .12; return 0; };
export function pushOut(p, r) {      // 把人推出牆外
  for (const s of solids) {
    const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const a = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], m = Math.min(...a); if (m === a[0]) p.x = s.x0 - r; else if (m === a[1]) p.x = s.x1 + r; else if (m === a[2]) p.z = s.z0 - r; else p.z = s.z1 + r; }
  }
}
// 線段碰到第一面牆的比例（1 = 沒碰到）
export function clip(ax, az, bx, bz, pad = 0, minH = 0) {
  let best = 1; const dx = bx - ax, dz = bz - az;
  for (const s of solids) {
    if (s.h < minH) continue;
    let t0 = 0, t1 = 1, ok = true;
    for (const [o, d, lo, hi] of [[ax, dx, s.x0 - pad, s.x1 + pad], [az, dz, s.z0 - pad, s.z1 + pad]]) {
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { ok = false; break; } continue; }
      let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}
// 路口節點：讓敵人會繞過街角追你
export const nodes = [[0, 58], [0, 30], [0, 4], [0, -20], [0, -44], [0, -57], [0, -72], [32, 30], [-32, 30], [32, -20], [-32, -20], [22, -88], [-22, -88], [0, -101]];
let D = null;
export function buildNav() {
  const n = nodes.length; D = nodes.map((a, i) => nodes.map((b, j) => i === j ? 0 : clip(a[0], a[1], b[0], b[1], .5) >= 1 ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 1e6));
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]);
}
export function wayTo(ax, az, bx, bz) {
  if (clip(ax, az, bx, bz, .35) >= 1) return [bx, bz];
  const va = [], vb = [];
  nodes.forEach((q, i) => { const da = Math.hypot(q[0] - ax, q[1] - az), db = Math.hypot(q[0] - bx, q[1] - bz); if (da > .8 && clip(ax, az, q[0], q[1], .35) >= 1) va.push([i, da]); if (clip(bx, bz, q[0], q[1], .35) >= 1) vb.push([i, db]); });
  let best = 1e9, r = [bx, bz]; for (const [i, da] of va) for (const [j, db] of vb) { const c = da + D[i][j] + db; if (c < best) { best = c; r = nodes[i]; } }
  return r;
}

const lam = new THREE.MeshLambertMaterial({ vertexColors: true });
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

export function car(kind) {
  const g = new THREE.Group(), c = { cop: 0xf2f4f8, taxi: 0xf0b020, red: 0xc83a2a, blue: 0x3a6ab8, white: 0xe8e4da, limo: 0x14151a }[kind] || kind, L = kind === "limo" ? 1.35 : 1, p = [];
  p.push([box(1.8, .5, 4.2 * L), c, [0, .58, 0]], [box(1.74, .3, 4 * L), c, [0, .92, 0]], [box(1.5, .52, 2.2 * L), 0x1c2836, [0, 1.3, -.2]], [box(1.44, .08, 1.9 * L), c, [0, 1.6, -.2]], [box(1.86, .16, .22), 0x2a2d33, [0, .42, 2.1 * L]], [box(1.86, .16, .22), 0x2a2d33, [0, .42, -2.1 * L]]);
  for (const s of [-1, 1]) { p.push([box(.06, .5, .1), c, [s * .73, 1.32, -.2]]); for (const z of [1.3 * L, -1.3 * L]) p.push([cyl(.36, .36, .26, 16), 0x15161a, [s * .84, .36, z], [0, 0, Math.PI / 2]], [cyl(.19, .19, .28, 10), 0xb8bcc4, [s * .84, .36, z], [0, 0, Math.PI / 2]]); }
  if (kind === "cop") p.push([box(1.82, .3, 2), 0x1d2f5c, [0, .72, -.1]]);
  const m = new THREE.Mesh(merge(p), lam); m.castShadow = m.receiveShadow = true; g.add(m);
  const q = []; for (const s of [-1, 1]) q.push([box(.36, .15, .05), 0xfff4d0, [s * .62, .8, 2.1 * L]], [box(.36, .13, .05), 0xe02a20, [s * .62, .8, -2.1 * L]]); g.add(new THREE.Mesh(merge(q), glow));
  if (kind === "cop") { g.userData.lights = [0xff2a2a, 0x2a6aff].map((h, i) => { const l = new THREE.Mesh(box(.55, .16, .3), new THREE.MeshBasicMaterial({ color: h })); l.position.set(i ? .36 : -.36, 1.73, -.2); g.add(l); return l; }); }
  return g;
}
export function tank() {
  const a = 0x5b6b3a, b = 0x46532c, p = [[box(2.6, .8, 5), a, [0, 1, 0]], [box(2.4, .4, 4), b, [0, 1.5, -.2]], [cyl(1, 1.15, .75, 10), a, [0, 2, -.3]], [cyl(.13, .13, 3.4, 10), b, [0, 2.05, 2.1], [Math.PI / 2, 0, 0]], [cyl(.19, .19, .4, 10), 0x2a3020, [0, 2.05, 3.7], [Math.PI / 2, 0, 0]], [cyl(.35, .35, .15, 10), b, [.3, 2.42, -.5]]];
  for (const s of [-1, 1]) { p.push([box(.62, .8, 5.3), 0x24271c, [s * 1.45, .55, 0]]); for (let i = -2; i < 3; i++) p.push([cyl(.32, .32, .66, 12), 0x4a5038, [s * 1.45, .42, i], [0, 0, Math.PI / 2]]); }
  const m = new THREE.Mesh(merge(p), lam); m.castShadow = m.receiveShadow = true; return m;
}
export function heli() {
  const g = new THREE.Group(), c = 0x20242b; g.add(new THREE.Mesh(merge([[sph(1, 14, 10), c, [0, 0, .4], [0, 0, 0], [.95, .9, 1.8]], [sph(.8, 12, 8), 0x3a5a78, [0, .15, 1.4], [0, 0, 0], [.9, .8, .9]], [box(.35, .4, 4), c, [0, .25, -3]], [box(.1, 1.2, .7), c, [0, .8, -4.8]], [box(.1, .1, 3), 0x111111, [.7, -1.1, .3]], [box(.1, .1, 3), 0x111111, [-.7, -1.1, .3]]]), lam));
  const r = new THREE.Mesh(merge([[box(9, .05, .28), 0x111111], [box(.28, .05, 9), 0x111111]]), lam); r.position.y = 1.15; g.add(r); g.userData.rotor = r;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(0, -8.4, 1); g.add(beam); g.userData.beam = beam; return g;
}

// 每一關的天色：上空, 地平線, 霧的遠近, 太陽顏色/強度/高度, 環境光, 窗燈, 下雨
export const SKY = [
  { top: 0x3f8fd8, low: 0xcfe8f2, sun: 0xfff0d0, si: 2.6, dir: [.5, 1, .35], hemi: 1.5, win: 0, rain: 0, far: 150 },
  { top: 0x4a7fc0, low: 0xffdca0, sun: 0xffc878, si: 2.8, dir: [.9, .62, .3], hemi: 1.5, win: .15, rain: 0, far: 150 },
  { top: 0x3a3a78, low: 0xff8a5a, sun: 0xff8f58, si: 2.4, dir: [.9, .4, -.2], hemi: 1.45, win: .7, rain: 0, far: 130 },
  { top: 0x0b1226, low: 0x24375a, sun: 0x9cc0ff, si: 1.5, dir: [-.5, .9, .4], hemi: 1.3, win: 1.1, rain: 1, far: 95 },
  { top: 0x1c1230, low: 0x7a3048, sun: 0xffa890, si: 1.8, dir: [-.6, .7, .5], hemi: 1.1, win: 1.1, rain: 0, far: 120 },
  { top: 0x2a0f1c, low: 0xe8502a, sun: 0xffb070, si: 2.4, dir: [.4, .6, .8], hemi: 1.1, win: 1.2, rain: .4, far: 130 },
];

export function buildWorld(scene, mobile) {
  const W = { time: 0, lampAt: [], breaks: [], cops: [] };
  // 馬路
  const road = canvasTex(256, 256, (g) => { g.fillStyle = "#4a4d55"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = 60 + Math.random() * 45 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 8},.5)`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } g.strokeStyle = "rgba(52,54,62,.55)"; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); let x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += Math.random() * 30 - 15, y += Math.random() * 30 - 15); g.stroke(); } });
  road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(28, 44);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(170, 260), new THREE.MeshLambertMaterial({ map: road })); gm.rotation.x = -Math.PI / 2; gm.position.z = -25; gm.receiveShadow = true; scene.add(gm);
  // 標線（貼在路面上方一點點）
  const marks = []; const mark = (x, z, w, d, c = 0xe8e6da) => marks.push([box(w, .012, d), c, [x, .008, z]]);
  for (let z = 58; z > -58; z -= 5) if (Math.abs(z - 30) > 9 && Math.abs(z + 20) > 9) mark(0, z, .22, 2.6, 0xf0c040);
  for (const z of [30, -20]) for (let x = -44; x <= 44; x += 5) if (Math.abs(x) > 14) mark(x, z, 2.6, .22, 0xf0c040);
  for (const z of [39.2, 20.8, -10.8, -29.2]) for (let x = -10; x <= 10; x += 1.45) mark(x, z, .75, 2.4);
  // 街區：人行道 + 房子
  const facade = [["#c8674a", "#a84f36"], ["#e6d3a8", "#cdb684"], ["#7f9bb0", "#64808f"], ["#d9a05a", "#b8803e"], ["#b9b6ae", "#98958c"], ["#8f5a63", "#74454e"]].map(([a, b], i) => {
    const draw = (em) => (g) => { g.fillStyle = em ? "#000" : a; g.fillRect(0, 0, 256, 256); if (!em) { g.fillStyle = b; if (i % 2 === 0) for (let y = 0; y < 256; y += 12) for (let x = (y / 12 % 2) * 14; x < 256; x += 28) g.fillRect(x, y, 26, 1.5), g.fillRect(x, y, 1.5, 12); g.fillRect(0, 248, 256, 8); g.fillRect(0, 120, 256, 8); }
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = 28 + c * 128, y = 26 + r * 128, on = (r * 2 + c + i) % 3 !== 0; if (em) { if (on) { g.fillStyle = ["#ffcf80", "#ffe0a8", "#ffb860"][(r + c + i) % 3]; g.fillRect(x + 4, y + 4, 64, 70); g.fillStyle = "#000"; g.fillRect(x + 34, y, 5, 80); } } else { g.fillStyle = "#efe8d8"; g.fillRect(x - 3, y - 3, 78, 86); g.fillStyle = "#33485c"; g.fillRect(x + 4, y + 4, 64, 70); g.fillStyle = "rgba(190,220,240,.35)"; g.beginPath(); g.moveTo(x + 8, y + 70); g.lineTo(x + 44, y + 6); g.lineTo(x + 62, y + 6); g.lineTo(x + 26, y + 70); g.fill(); g.fillStyle = "#efe8d8"; g.fillRect(x + 34, y, 5, 80); g.fillRect(x, y + 34, 72, 5); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(x - 3, y + 83, 78, 6); } } };
    const m = canvasTex(256, 256, draw(false)), e = canvasTex(256, 256, draw(true)); for (const t of [m, e]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshLambertMaterial({ map: m, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 0 });
  });
  W.facade = facade;
  const names = ["麵店", "書局", "咖啡", "五金行", "理髮廳", "當鋪", "牛肉麵", "花店"], sc = ["#c8321f", "#1f6f6a", "#6a4a2a", "#2f56a0", "#d9702a", "#5a3a7a", "#a8301f", "#3f7a3a"];
  const shopT = names.map((n, i) => { const f = (em) => (g) => { g.fillStyle = em ? "#000" : "#3a3430"; g.fillRect(0, 0, 512, 256); g.fillStyle = sc[i]; g.fillRect(12, 10, 488, 70); g.fillStyle = "#fff4dc"; g.font = "bold 52px 'Noto Sans TC','PingFang TC',sans-serif"; g.textAlign = "center"; g.fillText(n, 256, 64); g.fillStyle = em ? "#e8b060" : "#8fb4c4"; g.fillRect(24, 96, 290, 130); g.fillStyle = em ? "#805820" : "#5a7c8c"; g.fillRect(40, 170, 258, 56); if (!em) { g.fillStyle = "#e8d8b8"; for (let k = 0; k < 6; k++) g.fillRect(52 + k * 42, 140 + (k % 3) * 8, 26, 44); } g.fillStyle = em ? "#604018" : "#5a3a26"; g.fillRect(342, 96, 136, 160); g.fillStyle = em ? "#d09a50" : "#a8c4cc"; g.fillRect(360, 112, 100, 90); }; return new THREE.MeshLambertMaterial({ map: canvasTex(512, 256, f(false)), emissiveMap: canvasTex(512, 256, f(true)), emissive: 0xffffff, emissiveIntensity: 0 }); });
  W.shopM = shopT;
  const detail = [], byF = facade.map(() => []), byS = shopT.map(() => []);
  const quads = (list, mat) => { if (!list.length) return; const pos = [], nor = [], uv = []; for (const q of list) { const [a, b, c, d] = q.p; for (const [v, t] of [[a, [0, 0]], [b, [q.u, 0]], [c, [q.u, q.v]], [a, [0, 0]], [c, [q.u, q.v]], [d, [0, q.v]]]) { pos.push(...v); nor.push(...q.n); uv.push(...t); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); };
  const sides = (x, z, w, d) => [[[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [0, 0, 1], w], [[x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [1, 0, 0], d], [[x + w / 2, z - d / 2], [x - w / 2, z - d / 2], [0, 0, -1], w], [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [-1, 0, 0], d]];
  let bi = 0;
  const building = (x, z, w, d, h, shop = true) => {
    const f = bi % 6, y0 = shop ? 3.4 : 0; bi++;
    for (const [a, b, n, L] of sides(x, z, w, d)) {
      byF[f].push({ p: [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]], n, u: Math.max(1, Math.round(L / 6)), v: Math.round((h - y0) / 6.4 * 2) / 2 });
      if (shop) { const k = Math.max(1, Math.round(L / 6.5)); for (let i = 0; i < k; i++) { const l = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = l(i / k), q = l((i + 1) / k), o = .02, sidx = (bi * 3 + i + (n[0] ? 2 : 0)) % 8; byS[sidx].push({ p: [[p[0] + n[0] * o, .1, p[1] + n[2] * o], [q[0] + n[0] * o, .1, q[1] + n[2] * o], [q[0] + n[0] * o, 3.4, q[1] + n[2] * o], [p[0] + n[0] * o, 3.4, p[1] + n[2] * o]], n, u: 1, v: 1 });
        const cx = (p[0] + q[0]) / 2 + n[0] * .55, cz = (p[1] + q[1]) / 2 + n[2] * .55, len = L / k - .5; detail.push([box(n[0] ? 1.1 : len, .09, n[0] ? len : 1.1), sc[sidx], [cx, 2.32, cz], [n[2] * .28, 0, -n[0] * .28]]); } }
    }
    detail.push([box(w + .5, .4, d + .5), 0xd8d0c0, [x, h + .1, z]], [box(w - .4, .5, d - .4), 0x5a5650, [x, h + .3, z]]); if (shop) detail.push([box(w + .24, .22, d + .24), 0xd8d0c0, [x, 3.45, z]]);
    if (bi % 3 === 0) detail.push([cyl(1.1, 1.1, 1.8, 12), 0x8a5a34, [x, h + 2.2, z]], [new THREE.ConeGeometry(1.25, .9, 12), 0x6a4024, [x, h + 3.5, z]], [box(1.6, .9, 1.6), 0x3a3632, [x, h + .9, z]]); else detail.push([box(2, 1.1, 1.4), 0xa8acb0, [x + w * .2, h + 1, z - d * .15]], [cyl(.05, .05, 3, 5), 0x333333, [x - w * .25, h + 2, z]]);
  };
  const blocks = [[-29.5, 48.5, 31, 19], [29.5, 48.5, 31, 19], [-29.5, 5, 31, 32], [29.5, 5, 31, 32], [-29.5, -44, 31, 30], [29.5, -44, 31, 30]];
  const walkParts = [];
  for (const [x, z, w, d] of blocks) {
    const ww = w + 6, wd = d + 5; walks.push({ x0: x - ww / 2, x1: x + ww / 2, z0: z - wd / 2, z1: z + wd / 2 });
    walkParts.push([box(ww, .12, wd), 0xb8b2a6, [x, .06, z]], [box(ww + .3, .1, wd + .3), 0x8e897f, [x, .05, z]]);
    solid(x, z, w, d, 20); const n = d > 25 ? 3 : 2, L = d / n; for (let i = 0; i < n; i++) for (const s of [0, 1]) building(x - w / 4 + s * w / 2, z - d / 2 + L * (i + .5), w / 2, L, 9.8 + ((i * 7 + s * 4 + bi * 5) % 4) * 3.2);
  }
  // 邊界：路障與遠處樓群
  for (const z of [30, -20]) for (const s of [-1, 1]) { solid(s * 47.5, z, 3, 20, 2); for (let i = -1; i <= 1; i++) detail.push([box(.5, 1, 4.4), i % 2 ? 0xe8e4da : 0xe07a2a, [s * 46.2, .5, z + i * 5]]); building(s * 57, z, 14, 26, 22, false); }
  solid(0, 64, 60, 4, 2); for (let i = -2; i <= 2; i++) detail.push([box(4.2, 1, .5), i % 2 ? 0xe8e4da : 0xe07a2a, [i * 4.6, .5, 62.4]]); building(0, 74, 30, 12, 24, false);
  for (const s of [-1, 1]) { solid(s * 50, -10, 6, 160, 20); for (let i = 0; i < 6; i++) building(s * (62 + (i % 2) * 8), 58 - i * 24, 14, 18, 20 + (i * 37 % 5) * 5, false); }
  // 總統府廣場
  const pl = [[box(84, .03, 47), 0xcbbfa6, [0, .015, -84.5]]]; for (let i = -8; i <= 8; i++) for (let k = 0; k < 9; k++) if ((i + k) % 2 === 0) pl.push([box(4.8, .02, 4.8), 0xb7a98c, [i * 4.8, .028, -65 - k * 4.8]]);
  pl.push([box(7, .02, 44), 0xa82a24, [0, .042, -84]], [box(.25, .02, 44), 0xe8b840, [3.3, .046, -84]], [box(.25, .02, 44), 0xe8b840, [-3.3, .046, -84]]);
  const fence = []; for (const s of [-1, 1]) { solid(s * 25, -61.5, 37, 1.2, 3); fence.push([box(37, .7, .9), 0xe8e0d0, [s * 25, .35, -61.5]]); for (let i = 0; i < 36; i++) fence.push([cyl(.05, .05, 2.6, 5), 0x20222a, [s * (7.2 + i * 1.02), 1.9, -61.5]], [new THREE.ConeGeometry(.09, .25, 5), 0xe8b840, [s * (7.2 + i * 1.02), 3.3, -61.5]]); fence.push([box(37, .1, .1), 0x20222a, [s * 25, 2.9, -61.5]], [box(1.7, 5, 1.7), 0xe8e0d0, [s * 7, 2.5, -61.5]], [box(2, .4, 2), 0xe8b840, [s * 7, 5.1, -61.5]], [sph(.55), 0xe8b840, [s * 7, 5.8, -61.5]]); solid(s * 7, -61.5, 1.9, 1.9, 5); solid(s * 43, -85, 4, 50, 3); fence.push([box(1, 3, 47), 0xe8e0d0, [s * 41.5, 1.5, -85]]); for (let i = 0; i < 5; i++) fence.push([sph(1.5, 9, 7), 0x3f7a3a, [s * 38.6, 1.4, -68 - i * 8.5]], [cyl(.9, 1, .7, 9), 0xd8cfbc, [s * 38.6, .35, -68 - i * 8.5]]); }
  const P = [], pc = 0xf2ead8, pz = -118; solid(0, pz + 1.5, 86, 21, 20); P.push([box(74, 12, 16), pc, [0, 7, pz]], [box(76, 1, 18), 0xd8ccb0, [0, 13.3, pz]], [box(28, 4, 14), pc, [0, 15.6, pz]], [cyl(7, 7.4, 4, 24), pc, [0, 19.4, pz]], [new THREE.SphereGeometry(7, 24, 12, 0, 6.29, 0, 1.57), 0x3f8f7a, [0, 21.4, pz]], [cyl(.9, 1.1, 2.4, 12), pc, [0, 29, pz]], [new THREE.ConeGeometry(1, 2.4, 12), 0xe8b840, [0, 31.2, pz]], [box(30, 1, 5), 0xd8ccb0, [0, 12.6, pz + 9.5]], [new THREE.CylinderGeometry(9.6, 9.6, 4.5, 3, 1), pc, [0, 13.6, pz + 9.6], [Math.PI / 2, Math.PI, 0], [1.6, 1, .42]]);
  for (let i = 0; i < 4; i++) P.push([box(30 - i * 1.4, .28, 7.4 - i * 1.1), 0xe0d6c0, [0, .14 + i * .28, pz + 10 - i * .3]]);
  for (let i = 0; i < 6; i++) P.push([cyl(.75, .85, 11, 14), 0xfffaf0, [-12.5 + i * 5, 6.8, pz + 10.6]], [box(2, .5, 2), 0xe8b840, [-12.5 + i * 5, 12, pz + 10.6]]);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const y of [4, 9]) if (i > 2) P.push([box(1.9, 3.2, .3), 0x38506a, [s * (3 + i * 3.8), y, pz + 8.1]], [box(2.5, .35, .6), 0xd8ccb0, [s * (3 + i * 3.8), y + 1.9, pz + 8.2]]);
  P.push([box(5, 7, .4), 0x5a3018, [0, 4.6, pz + 8.1]], [box(.2, 7, .5), 0xe8b840, [0, 4.6, pz + 8.15]]); W.palaceDoor = [0, pz + 13];
  for (const [parts, mt, sh] of [[marks, lam, 0], [walkParts, lam, 0], [detail, lam, 1], [pl, lam, 0], [fence, lam, 1], [P, lam, 1]]) { const m = new THREE.Mesh(merge(parts), mt); m.receiveShadow = true; m.castShadow = !!sh; scene.add(m); }
  byF.forEach((l, i) => quads(l, facade[i])); byS.forEach((l, i) => quads(l, shopT[i]));
  // 噴水池與雕像
  { const m = new THREE.Mesh(merge([[cyl(3.3, 3.5, .8, 24), 0xe0d6c0, [0, .4, 0]], [cyl(2.9, 2.9, .06, 24), 0x4aa8c8, [0, .79, 0]], [cyl(.8, 1.1, 2.2, 12), 0xe0d6c0, [0, 1.5, 0]], [box(.5, .9, .4), 0xe8b840, [0, 3.4, 0]], [sph(.28), 0xe8b840, [0, 4.1, 0]], [box(.18, .8, .2), 0xe8b840, [.45, 4, 0], [0, 0, -.5]], [box(.18, .8, .2), 0xe8b840, [-.35, 3.3, 0]], [box(.2, .8, .2), 0xe8b840, [.13, 2.8, 0]], [box(.2, .8, .2), 0xe8b840, [-.13, 2.8, 0]]]), lam); for (const x of [-20, 20]) { const c = m.clone(); c.position.set(x, .03, -78); c.castShadow = c.receiveShadow = true; scene.add(c); solid(x, -78, 6.2, 6.2, .8); } }
  // 大門
  const gate = W.gate = new THREE.Group(); for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 6.1, 0, -61.5); const parts = []; for (let i = 0; i < 12; i++) parts.push([cyl(.06, .06, 3.6, 6), 0x20222a, [-s * (.3 + i * .5), 1.9, 0]], [new THREE.ConeGeometry(.1, .3, 5), 0xe8b840, [-s * (.3 + i * .5), 3.8, 0]]); parts.push([box(6, .14, .14), 0x20222a, [-s * 3, 3.2, 0]], [box(6, .14, .14), 0x20222a, [-s * 3, .5, 0]]); const m = new THREE.Mesh(merge(parts), lam); m.castShadow = true; h.add(m); gate.add(h); } scene.add(gate); W.gateSolid = solid(0, -61.5, 12.4, .8, 3);
  W.openGate = (now) => { const i = solids.indexOf(W.gateSolid); if (i >= 0) solids.splice(i, 1); W.gateOpen = true; if (now) W.gateK = 1; };
  W.closeGate = () => { if (!solids.includes(W.gateSolid)) solids.push(W.gateSolid); W.gateOpen = false; W.gateK = 0; gate.children.forEach((c) => c.rotation.y = 0); }; W.gateK = 0;
  // 路燈與樹
  const lamp = [], bulbs = [], tree = []; const lampPos = []; for (const z of [54, 44, 16, 5, -6, -34, -44, -54]) for (const s of [-1, 1]) lampPos.push([s * 11.9, z, -s]); for (const s of [-1, 1]) for (const z of [21.8, 38.2, -11.8, -28.2]) for (const x of [20, 32]) lampPos.push([s * x, z, 0]); for (const z of [-68, -80, -92]) for (const s of [-1, 1]) lampPos.push([s * 9, z, 0]);
  for (const [x, z, a] of lampPos) { lamp.push([cyl(.07, .11, 4.6, 8), 0x2a3038, [x, 2.4, z]], [cyl(.2, .24, .3, 8), 0x2a3038, [x, .25, z]], [box(a ? 1.3 : .1, .1, .1), 0x2a3038, [x + a * .6, 4.6, z]]); bulbs.push([sph(.2, 10, 8), 0xffe2a0, [x + a * 1.15, 4.45, z]]); W.lampAt.push([x + a * 1.15, z]); solid(x, z, .3, .3, .5); }
  for (const [x, z] of [[-12, 49], [12, 49], [-12, 10.5], [12, 10.5], [-12, -.5], [12, -.5], [-12, -39], [12, -39], [-12, -49], [12, -49]]) { tree.push([box(1.1, .35, 1.1), 0x7a4a30, [x, .28, z]], [cyl(.11, .16, 2.2, 7), 0x6a4a30, [x, 1.4, z]]); for (const [a, b, c, r] of [[0, 3, 0, 1.05], [.6, 2.7, .3, .75], [-.55, 2.8, -.3, .8], [.1, 3.7, -.1, .7]]) tree.push([sph(r, 9, 7), [0x4f8a3c, 0x5e9a44, 0x437a34][(a * 10 & 3) % 3], [x + a, b, z + c]]); solid(x, z, 1.1, 1.1, .5); }
  const lm = new THREE.Mesh(merge([...lamp, ...tree]), lam); lm.castShadow = lm.receiveShadow = true; scene.add(lm); W.bulb = new THREE.MeshBasicMaterial({ vertexColors: true }); scene.add(new THREE.Mesh(merge(bulbs), W.bulb));
  // 停在路邊的車
  for (const [k, x, z, r] of [["taxi", -9.6, 47, 0], ["blue", 9.6, 52, 3.14], ["red", 9.6, 8, 3.14], ["white", -9.6, 13, 0], ["taxi", 9.6, -41, 3.14], ["blue", -9.6, -36, 0], ["red", 26, 38, 1.57], ["white", -28, 22, 1.57], ["limo", -14, -100, 1.57], ["limo", 14, -100, 1.57]]) { const c = car(k); c.position.set(x, 0, z); c.rotation.y = r; scene.add(c); const h = Math.abs(Math.sin(r)) > .5, l = k === "limo" ? 5.8 : 4.4; solid(x, z, h ? l : 1.95, h ? 1.95 : l, 1.6); }
  // 每關出現的車隊（先藏起來）
  const convoy = (list) => { const g = new THREE.Group(); g.visible = false; const so = []; for (const [make, x, z, r, w, d] of list) { const m = make(); m.position.set(x, 0, z); m.rotation.y = r; g.add(m); if (m.userData.lights) W.cops.push(m.userData.lights); so.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: 1.6 }); } scene.add(g); return { g, so }; };
  W.convoys = [null, convoy([[() => car("cop"), 38, 27, 1.2, 4.4, 2.8], [() => car("cop"), 38, 33.4, 1.9, 4.4, 2.8], [() => car("cop"), -38, 27, -1.2, 4.4, 2.8], [() => car("cop"), -38, 33, -1.9, 4.4, 2.8]]), convoy([[tank, 37, -17, -1.57, 5.4, 3.6], [tank, -37, -23, 1.57, 5.4, 3.6]])];
  W.showConvoy = (n) => W.convoys.forEach((c, i) => { if (!c) return; const on = i <= n; if (on === c.g.visible) return; c.g.visible = on; for (const s of c.so) { const k = solids.indexOf(s); if (on && k < 0) solids.push(s); if (!on && k >= 0) solids.splice(k, 1); } });
  // 可以打爛的東西
  const kinds = { crate: [[box(.8, .8, .8), 0xb07a40, [0, .4, 0]], [box(.86, .1, .86), 0x7a5028, [0, .75, 0]], [box(.86, .1, .86), 0x7a5028, [0, .06, 0]]], bin: [[cyl(.32, .27, .85, 12), 0x3a7a5a, [0, .43, 0]], [cyl(.36, .36, .08, 12), 0x2a5a42, [0, .88, 0]]], cone: [[new THREE.ConeGeometry(.24, .7, 10), 0xe8702a, [0, .38, 0]], [box(.5, .06, .5), 0xe8702a, [0, .03, 0]], [cyl(.12, .16, .14, 10), 0xffffff, [0, .4, 0]]] }, kg = {};
  for (const [k, x, z] of [["crate", 13, 45], ["crate", 13.2, 44], ["bin", -11.6, 41.5], ["bin", 11.6, 18], ["crate", -13, 3], ["crate", -12.6, 2], ["cone", 4, 24], ["cone", -4, 24], ["bin", -11.6, -8], ["crate", 24, 21.4], ["crate", -24, 38.6], ["bin", 24, -28], ["crate", -22, -12], ["crate", 12.8, -34], ["bin", 11.6, -51], ["cone", 5, -27], ["cone", -5, -27], ["crate", -30, -72], ["crate", 30, -72], ["crate", -31, -88], ["crate", 31, -88], ["bin", -10, -96], ["bin", 10, -96]]) { const m = new THREE.Mesh(kg[k] ||= merge(kinds[k]), lam); m.position.set(x, groundY(x, z), z); m.rotation.y = rnd() * 3; m.castShadow = m.receiveShadow = true; scene.add(m); W.breaks.push({ m, x, z, k, up: true }); }
  // 天空
  const U = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: new THREE.Vector3(0, 1, 0) }, c: { value: new THREE.Color() }, t: { value: 0 }, n: { value: 0 } };
  const sky = W.sky = new THREE.Mesh(new THREE.SphereGeometry(230, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 d;uniform vec3 a,b,s,c;uniform float t,n;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 k=mix(b,a,pow(y,.55));float u=max(dot(e,normalize(s)),0.);k+=c*(pow(u,220.)*1.2+pow(u,9.)*.22);if(e.y>.03){vec2 p=e.xz/(e.y+.18)*1.6+t*.01;float f=v(p)*.55+v(p*2.1)*.3+v(p*4.3)*.15;k=mix(k,mix(b,vec3(1.),.35*(1.-n)),smoothstep(.5,.78,f)*.65*smoothstep(.03,.2,e.y));if(n>.5)k+=step(.9975,h(floor(e.xz/(e.y+.3)*90.)))*.7*(1.-smoothstep(.45,.6,f));}gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 40, 150);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1), sun = W.sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; const ms = mobile ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target);
  W.pts = [0, 1].map(() => { const l = new THREE.PointLight(0xffc070, 0, 13, 1.6); scene.add(l); return l; });
  // 雨
  const R = 420, rp = new Float32Array(R * 6), rg = new THREE.BufferGeometry(); for (let i = 0; i < R; i++) { const x = Math.random() * 26 - 13, y = Math.random() * 12, z = Math.random() * 26 - 13; rp.set([x, y, z, x + .05, y + .55, z], i * 6); } rg.setAttribute("position", new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xa8c8f0, transparent: true, opacity: 0 })); rain.frustumCulled = false; scene.add(rain);
  const he = W.heli = heli(); he.visible = false; scene.add(he);
  const cur = {}, col = (h) => new THREE.Color(h); let to = null;
  W.setSky = (i, now) => { const s = SKY[i]; to = { top: col(s.top), low: col(s.low), sun: col(s.sun), si: s.si, dir: new THREE.Vector3(...s.dir).normalize(), hemi: s.hemi, win: s.win, rain: s.rain, far: s.far }; if (now || !cur.top) { for (const k in to) cur[k] = to[k].clone ? to[k].clone() : to[k]; } };
  W.setSky(0, true);
  W.update = (dt, p, cam) => {
    W.time += dt; const k = Math.min(1, dt * .8); for (const q in to) if (to[q].isColor || to[q].isVector3) cur[q].lerp(to[q], k); else cur[q] += (to[q] - cur[q]) * k;
    U.a.value.copy(cur.top); U.b.value.copy(cur.low); U.c.value.copy(cur.sun); U.s.value.copy(cur.dir); U.t.value = W.time; U.n.value = cur.win > .9 ? 1 : 0; sky.position.copy(cam.position); scene.fog.color.copy(cur.low); scene.fog.far = cur.far; scene.fog.near = cur.far * .28;
    hemi.intensity = cur.hemi; hemi.color.copy(cur.low).lerp(col(0xffffff), .55); sun.color.copy(cur.sun); sun.intensity = cur.si; const tx = Math.round(p.x * 2) / 2, tz = Math.round(p.z * 2) / 2; sun.target.position.set(tx, 0, tz); sun.position.set(tx, 0, tz).addScaledVector(cur.dir, 34);
    for (const m of facade) m.emissiveIntensity = cur.win; for (const m of shopT) m.emissiveIntensity = cur.win * .9; W.bulb.color.setScalar(.55 + cur.win * .9);
    const near = W.lampAt.map((l) => [(l[0] - p.x) ** 2 + (l[1] - p.z) ** 2, l]).sort((a, b) => a[0] - b[0]); W.pts.forEach((l, i) => { l.position.set(near[i][1][0], 4, near[i][1][1]); l.intensity = cur.win * 26 * Math.max(0, 1 - near[i][0] / 260); });
    const on = Math.floor(W.time * 5) % 2; for (const l of W.cops) { l[0].material.color.setHex(on ? 0xff3030 : 0x401010); l[1].material.color.setHex(on ? 0x102050 : 0x3a80ff); }
    rain.material.opacity = cur.rain * .5; rain.visible = cur.rain > .03; if (rain.visible) { rain.position.set(p.x, 0, p.z); for (let i = 0; i < R; i++) { let y = rp[i * 6 + 1] - dt * 17; if (y < 0) y += 12; rp[i * 6 + 1] = y; rp[i * 6 + 4] = y + .55; } rg.attributes.position.needsUpdate = true; }
    if (he.visible) { const a = W.time * .35; he.position.set(p.x + Math.cos(a) * 9, 16, p.z + Math.sin(a) * 9); he.rotation.y = -a; he.userData.rotor.rotation.y += dt * 25; }
    if (W.gateOpen && W.gateK < 1) W.gateK = Math.min(1, W.gateK + dt * .6); if (W.gateOpen) gate.children.forEach((c, i) => c.rotation.y = (i ? 1 : -1) * -1.75 * W.gateK);
  };
  buildNav(); return W;
}
