// 人物：關節骨架、外型、表情、動作
import * as THREE from "three";
import { merge, box, cap, sph, cyl, canvasTex } from "./shape.js?v=4";

const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); ramp.needsUpdate = true;
const bodyMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const redMat = new THREE.MeshBasicMaterial({ color: 0xff5040 });

// 外型表：skin 皮膚, top 上衣, leg 褲子, arm 袖子, shoe 鞋, hair 頭髮, hat 帽子, gear 裝備, s 體型大小, w 壯碩程度
const SK = [0xf0c39c, 0xd9a273, 0xa8714a, 0xffd6b5];
export const LOOK = {
  hero: { skin: 0xe8b48a, top: 0xc8321f, arm: 0xc8321f, leg: 0x2b3548, shoe: 0xf2f2f2, hair: 0x1c1512, hat: "spike", gear: "hoodie", w: 1.06 },
  hero1: { skin: 0xd9a273, top: 0x2468c8, arm: 0x2468c8, leg: 0x3a3128, shoe: 0xf2f2f2, hair: 0x3a2010, hat: "cap", gear: "hoodie", w: 1.06 },
  hero2: { skin: 0xa8714a, top: 0x2f9a4a, arm: 0x2f9a4a, leg: 0x24262e, shoe: 0xf2c53a, hair: 0x100c0a, hat: "bun", gear: "hoodie", w: 1 },
  hero3: { skin: 0xffd6b5, top: 0x8a3ac0, arm: 0x8a3ac0, leg: 0x1d2030, shoe: 0xf2f2f2, hair: 0xd8b060, hat: "long", gear: "hoodie", w: 1 },
  cop: { skin: SK[0], top: 0x2f56a0, arm: 0x2f56a0, leg: 0x1d2b4a, shoe: 0x14161c, hair: 0x3a2a1c, hat: "cop", gear: "belt", weapon: "baton" },
  riot: { skin: SK[1], top: 0x20283a, arm: 0x20283a, leg: 0x181e2c, shoe: 0x101218, hair: 0x222222, hat: "visor", gear: "armor", weapon: "baton", shield: true, w: 1.12, s: 1.04 },
  chief: { skin: SK[0], top: 0x1c2f63, arm: 0x1c2f63, leg: 0x141f3d, shoe: 0x0e0e12, hair: 0x8a8a8a, hat: "chief", gear: "medals", weapon: "bigbaton", stache: 1, w: 1.35, s: 1.18 },
  soldier: { skin: SK[1], top: 0x5b6b3a, arm: 0x5b6b3a, leg: 0x4b5832, shoe: 0x2a2018, hair: 0x2a1d12, hat: "helmet", gear: "vest", weapon: "rifle" },
  grenadier: { skin: SK[2], top: 0x6b5f36, arm: 0x6b5f36, leg: 0x4f4a2c, shoe: 0x2a2018, hair: 0x1a1410, hat: "helmet", gear: "bombs", w: 1.15 },
  colonel: { skin: SK[1], top: 0x46552c, arm: 0x46552c, leg: 0x3a4526, shoe: 0x15110c, hair: 0x2a2a2a, hat: "beret", gear: "medals", weapon: "rifle", w: 1.32, s: 1.2, scar: 1 },
  spec: { skin: SK[3], top: 0x23272e, arm: 0x23272e, leg: 0x1b1e24, shoe: 0x0c0d10, hair: 0x111111, hat: "mask", gear: "vest2", weapon: "knife" },
  specgun: { skin: SK[1], top: 0x2a2e36, arm: 0x2a2e36, leg: 0x1b1e24, shoe: 0x0c0d10, hair: 0x111111, hat: "mask", gear: "vest2", weapon: "rifle" },
  commander: { skin: SK[0], top: 0x15181e, arm: 0x15181e, leg: 0x101216, shoe: 0x08090b, hair: 0x111111, hat: "hawk", gear: "vest2", weapon: "knife", w: 1.15, s: 1.15 },
  guard: { skin: SK[2], top: 0x16171c, arm: 0x16171c, leg: 0x16171c, shoe: 0x08080a, hair: 0x120e0c, hat: "slick", gear: "suit", shades: 1, w: 1.15, s: 1.05 },
  general: { skin: SK[0], top: 0x3f4a30, arm: 0x3f4a30, leg: 0x2f3826, shoe: 0x100d0a, hair: 0xd8d8d8, hat: "general", gear: "medals", stache: 1, w: 1.5, s: 1.3 },
  president: { skin: SK[1], top: 0x6a1834, arm: 0x6a1834, leg: 0x1c1a22, shoe: 0x0a0a0c, hair: 0x15131a, stache: 1, hat: "slick", gear: "sash", weapon: "cane", w: 1.2, s: 1.15 },
  president2: { skin: SK[1], top: 0xd9a520, arm: 0xc08a12, leg: 0x8a6410, shoe: 0x5a4008, hair: 0x15131a, stache: 1, hat: "slick", gear: "mech", w: 1.7, s: 1.55 },
};
const PT = [0xe8a33d, 0x4fa3a5, 0xd96c8a, 0x7a9e4a, 0xf2efe6, 0x8f6fb8, 0xcc5a3a, 0x5c7fbf], PL = [0x2f3a52, 0x5a4a3a, 0x3d3d44, 0x7b6a52], PH = [0x2a1a10, 0x6a3f1e, 0xc99a4a, 0x151515];
for (let i = 0; i < 8; i++) LOOK["ped" + i] = { skin: SK[i % 4], top: PT[i], arm: i % 3 ? PT[i] : SK[i % 4], leg: PL[i % 4], shoe: i % 2 ? 0xeeeeee : 0x3a2a20, hair: PH[(i * 3) % 4], hat: ["short", "long", "bun", "cap"][i % 4], gear: ["", "bag", "", "tie"][i % 4], w: .92 + (i % 3) * .09, s: .94 + (i % 4) * .03 };

function face(k, look) { // k: 平常 生氣 痛 昏
  return canvasTex(128, 128, (g) => {
    const cover = look.hat === "mask" || look.hat === "hawk";
    g.lineCap = "round"; const eye = "#1b1412";
    const line = (a, w = 6, c = eye) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.stroke(); };
    for (const s of [-1, 1]) {
      const x = 64 + s * 24, y = 52;
      if (look.shades) continue;
      if (k === "ko") { line([x - 8, y - 8, x + 8, y + 8]); line([x + 8, y - 8, x - 8, y + 8]); }
      else if (k === "hurt") line([x - s * 9, y - 7, x + s * 8, y, x - s * 9, y + 7]);
      else {
        g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, 11, k === "angry" ? 8 : 11, 0, 0, 7); g.fill();
        g.fillStyle = eye; g.beginPath(); g.arc(x - s * 1, y + 1, 5.5, 0, 7); g.fill();
      }
      if (!cover) line(k === "angry" ? [x - s * 14, y - 8, x + s * 13, y - 19] : k === "scared" ? [x - s * 11, y - 23, x + s * 12, y - 17] : [x - s * 12, y - 18, x + s * 12, y - 19], 6, "#" + new THREE.Color(look.hair).getHexString());
    }
    if (look.shades) { g.fillStyle = "#0b0b10"; g.beginPath(); g.roundRect(24, 42, 36, 20, 6); g.roundRect(68, 42, 36, 20, 6); g.fill(); line([58, 47, 70, 47], 5, "#0b0b10"); line([30, 48, 40, 48], 3, "#8fa0b8"); }
    if (look.scar) line([84, 34, 92, 76], 4, "#a04a3a");
    if (!cover) {
      if (k === "angry") { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(46, 88, 36, 11, 4); g.fill(); g.strokeStyle = "#5a2018"; g.lineWidth = 3; g.stroke(); line([64, 88, 64, 99], 2, "#5a2018"); }
      else if (k === "hurt" || k === "ko" || k === "scared") { g.fillStyle = "#5a1a18"; g.beginPath(); g.ellipse(64, 95, 11, k === "hurt" ? 12 : 8, 0, 0, 7); g.fill(); }
      else line([52, 92, 64, 96, 77, 91], 5, "#6a2a20");
      if (look.stache) { g.fillStyle = "#" + new THREE.Color(look.hair).getHexString(); g.beginPath(); g.ellipse(52, 82, 15, 6, -.25, 0, 7); g.ellipse(76, 82, 15, 6, .25, 0, 7); g.fill(); }
    }
  });
}
const faceCache = {};
function faceMat(id, k) { const key = id + k; return faceCache[key] ||= new THREE.MeshToonMaterial({ map: face(k, LOOK[id]), transparent: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -2 }); }
const faceGeo = new THREE.SphereGeometry(.163, 14, 12, Math.PI / 2 - .95, 1.9, .75, 1.65);

const WEAPON = {
  baton: () => [[cyl(.022, .026, .62, 8), 0x15161a, [0, -.3, 0]], [cyl(.018, .018, .16, 6), 0x15161a, [0, -.12, .08], [Math.PI / 2, 0, 0]]],
  bigbaton: () => [[cyl(.05, .035, .85, 10), 0x1a1a20, [0, -.4, 0]], [cyl(.055, .055, .05, 10), 0xe0b030, [0, -.8, 0]], [cyl(.045, .045, .04, 10), 0xe0b030, [0, -.1, 0]]],
  knife: () => [[box(.03, .16, .04), 0x111111, [0, -.04, 0]], [box(.012, .3, .05), 0xd8e4ee, [0, -.26, .005]]],
  rifle: () => [[box(.06, .5, .1), 0x1d2024, [0, -.22, 0]], [cyl(.016, .016, .42, 6), 0x0e1012, [0, -.62, .015]], [box(.05, .1, .2), 0x2a2d32, [0, -.24, -.13], [.25, 0, 0]], [box(.055, .28, .12), 0x3b2a1c, [0, .12, -.03]], [cyl(.02, .02, .16, 6), 0x0a0a0a, [0, -.25, .08]]],
  cane: () => [[cyl(.018, .015, .95, 8), 0x2a1710, [0, -.38, 0]], [sph(.05, 10, 8), 0xf0c040, [0, .1, 0]]],
  pipe: () => [[cyl(.034, .034, .95, 10), 0x9fb0bc, [0, -.42, 0]], [cyl(.055, .055, .12, 10), 0xc05a2a, [0, -.86, 0]], [cyl(.04, .04, .2, 8), 0x1c1c22, [0, 0, 0]]],
  katana: () => [[box(.014, .95, .05), 0xeaf4ff, [0, -.62, 0]], [box(.006, .95, .012), 0x7fe8ff, [0, -.62, .03]], [cyl(.07, .07, .02, 12), 0xf0c040, [0, -.13, 0]], [cyl(.024, .024, .3, 8), 0x8a1a2a, [0, .02, 0]]],
  pistol: () => [[box(.05, .3, .07), 0x2a2e36, [0, -.18, .02]], [box(.045, .08, .16), 0x15171b, [0, -.03, -.05], [.2, 0, 0]]],
  smg: () => [[box(.06, .4, .09), 0x23262d, [0, -.2, .01]], [cyl(.016, .016, .16, 6), 0x0e1012, [0, -.46, .02]], [box(.045, .07, .28), 0x15171b, [0, -.2, -.15]]],
  shotgun: () => [[cyl(.03, .03, .75, 8), 0x23262d, [0, -.42, .03]], [cyl(.026, .026, .5, 8), 0x3a3e46, [0, -.4, -.03]], [box(.065, .2, .08), 0x8a5028, [0, -.42, -.02]], [box(.05, .34, .1), 0x8a5028, [0, .12, -.03]]],
  rocket: () => [[cyl(.09, .09, 1.05, 12), 0x5b6b3a, [0, -.2, .08]], [cyl(.13, .09, .16, 12), 0x3f4a28, [0, .36, .08]], [new THREE.ConeGeometry(.085, .26, 12), 0xe23a24, [0, -.82, .08], [Math.PI, 0, 0]], [box(.05, .08, .16), 0x15171b, [0, -.05, -.05]]],
  bat: () => [[cyl(.052, .024, .85, 10), 0xc98f4a, [0, -.42, 0]], [cyl(.032, .032, .04, 8), 0x7a4a1e, [0, .02, 0]]],
};
const geoCache = {};
function geos(id) {
  if (geoCache[id]) return geoCache[id];
  const L = LOOK[id], w = L.w || 1, sk = L.skin, G = {}, g = L.gear, gold = 0xf0c040;
  const torso = [[cap(.185, .2), L.top, [0, .27, 0], [0, 0, 0], [1.12 * w, 1, .74 * w]], [sph(.12), L.top, [.2 * w, .43, 0]], [sph(.12), L.top, [-.2 * w, .43, 0]], [cyl(.06, .07, .12), sk, [0, .52, 0]]];
  const f = .135 * w; // 胸口前緣
  if (g === "hoodie") torso.push([sph(.14), 0x9c2415, [0, .47, -.1], [0, 0, 0], [1.15, .7, .8]], [box(.06, .32, .02), 0xf4f0e6, [0, .28, f + .005]], [cyl(.205 * w, .205 * w, .06), 0x1e2636, [0, .06, 0], [0, 0, 0], [1, 1, .75]]);
  if (g === "belt" || g === "armor") torso.push([cyl(.215 * w, .215 * w, .07), 0x101216, [0, .05, 0], [0, 0, 0], [1, 1, .76]], [box(.07, .06, .03), gold, [0, .05, .165 * w]], [box(.06, .07, .02), gold, [.09, .36, f + .005]]);
  if (g === "belt") torso.push([box(.045, .2, .02), 0x101828, [0, .33, f + .005]], [box(.08, .1, .07), 0x14161c, [.2 * w, .02, .03]]);
  if (g === "armor") torso.push([box(.36 * w, .34, .3 * w), 0x2f3a4e, [0, .3, 0]], [box(.26, .09, .02), 0xe8eef8, [0, .36, .155 * w]], [sph(.13), 0x3a465c, [.23 * w, .45, 0]], [sph(.13), 0x3a465c, [-.23 * w, .45, 0]]);
  if (g === "vest" || g === "bombs" || g === "vest2") { const c = g === "vest2" ? 0x343a44 : 0x3f4a28; torso.push([box(.35 * w, .33, .29 * w), c, [0, .29, 0]]); for (const x of [-.1, 0, .1]) torso.push([box(.075, .11, .05), g === "vest2" ? 0x14171c : 0x2e371c, [x * w, .2, .155 * w]]); torso.push([box(.28 * w, .34, .13), g === "vest2" ? 0x1a1d23 : 0x4d5730, [0, .3, -.19 * w]]); }
  if (g === "bombs") for (const x of [-.12, .12]) torso.push([sph(.045, 8, 6), 0x2c6a34, [x, .36, .17 * w]]);
  if (g === "medals") { torso.push([box(.05, .24, .02), 0x10131c, [0, .34, f + .005]], [cyl(.21 * w, .21 * w, .06), 0x151515, [0, .06, 0], [0, 0, 0], [1, 1, .76]], [box(.06, .06, .03), gold, [0, .06, .162 * w]]); for (let i = 0; i < 6; i++) torso.push([box(.035, .04, .02), [0xd83a2a, gold, 0x3a70d8][i % 3], [.06 + (i % 3) * .045, .38 - (i > 2) * .055, f + .004]]); for (const s of [-1, 1]) torso.push([box(.16, .035, .16), gold, [s * .22 * w, .54, 0]]); }
  if (g === "suit" || g === "sash" || g === "tie") { torso.push([box(.11, .27, .02), 0xf4f4f4, [0, .36, f - .004]], [box(.045, .26, .02), g === "sash" ? 0xe8b840 : 0x1a1a24, [0, .35, f + .008]]); if (g === "sash") torso.push([box(.075, .5, .02), 0x2f9a6a, [.02, .3, f + .014], [0, 0, .7]], [cyl(.04, .04, .03, 10), gold, [-.12, .16, f + .02], [Math.PI / 2, 0, 0]]); }
  if (g === "bag") torso.push([box(.3, .3, .14), 0x7a4a2a, [0, .3, -.2]]);
  if (g === "mech") torso.push([box(.44 * w, .36, .36 * w), 0xe8b52a, [0, .32, 0]], [cyl(.09, .09, .05, 16), 0x66f0ff, [0, .34, .19 * w], [Math.PI / 2, 0, 0]], [cyl(.12, .12, .04, 16), 0x3a2c08, [0, .34, .182 * w], [Math.PI / 2, 0, 0]], [box(.16, .3, .2), 0x5a4410, [.14, .36, -.26 * w]], [box(.16, .3, .2), 0x5a4410, [-.14, .36, -.26 * w]], [sph(.17), 0xe8b52a, [.29 * w, .48, 0]], [sph(.17), 0xe8b52a, [-.29 * w, .48, 0]]);
  G.torso = merge(torso);
  G.hips = merge([[cap(.15, .1), L.leg, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1 * w, .8 * w]]]);
  const H = L.hat, hr = L.hair, hc = [0, .16, 0];
  const head = [[sph(.155, 18, 14), H === "mask" || H === "hawk" ? 0x191c22 : sk, hc, [0, 0, 0], [1, 1.14, 1.02]], [sph(.03, 8, 6), H === "mask" || H === "hawk" ? 0x191c22 : sk, [0, .145, .16]]];
  if (H !== "mask" && H !== "hawk" && H !== "helmet" && H !== "visor") for (const s of [-1, 1]) head.push([sph(.035, 8, 6), sk, [s * .152, .16, 0]]);
  if (H === "mask" || H === "hawk") head.push([box(.24, .075, .02), sk, [0, .19, .137]]);
  const hairCap = [sph(.166, 16, 10), hr, [0, .2, -.022], [-.35, 0, 0], [1.02, 1, 1]];
  if (["cop", "chief", "general", "beret", "short", "cap", "slick", "bun", "long", "spike"].includes(H)) head.push([new THREE.SphereGeometry(.168, 16, 10, 0, Math.PI * 2, 0, 1.65), hr, [0, .185, -.02], [-.42, 0, 0], [1.02, 1.08, 1.04]]);
  if (H === "spike") for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; head.push([new THREE.ConeGeometry(.055, .15, 6), hr, [Math.sin(a) * .085, .345, Math.cos(a) * .085 - .02], [Math.cos(a) * .7, 0, -Math.sin(a) * .7]]); }
  if (H === "long") head.push([cap(.1, .22), hr, [0, .08, -.12], [.1, 0, 0], [1.4, 1, .6]]);
  if (H === "bun") head.push([sph(.075), hr, [0, .36, -.08]]);
  if (H === "slick") head.push([sph(.12), hr, [0, .3, .02], [0, 0, 0], [1.15, .5, 1.25]]);
  if (H === "cap") head.push([sph(.172, 14, 8), 0x2a6fb0, [0, .23, 0], [0, 0, 0], [1, .85, 1]], [box(.2, .02, .16), 0x2a6fb0, [0, .235, .2]]);
  if (H === "cop" || H === "chief" || H === "general") { const c = { cop: 0x1d2f5c, chief: 0x101c40, general: 0x2f3826 }[H]; head.push([cyl(.17, .165, .09, 18), c, [0, .3, 0]], [cyl(.22, .175, .06, 18), c, [0, .365, 0]], [cyl(.222, .222, .015, 18), H === "cop" ? c : gold, [0, .34, 0]], [cyl(.12, .12, .02, 16), 0x0c0c10, [0, .262, .1], [.22, 0, 0], [1.25, 1, 1]], [sph(.035, 8, 6), gold, [0, .335, .175]]); }
  if (H === "helmet") head.push([new THREE.SphereGeometry(.195, 16, 10, 0, 6.29, 0, 1.6), 0x4b5832, [0, .19, -.005], [-.12, 0, 0], [1, 1, 1.05]], [cyl(.2, .2, .025, 18), 0x3a4526, [0, .195, 0], [-.12, 0, 0]], [box(.02, .17, .02), 0x2a2018, [.155, .09, .03]], [box(.02, .17, .02), 0x2a2018, [-.155, .09, .03]]);
  if (H === "visor") head.push([new THREE.SphereGeometry(.2, 16, 10, 0, 6.29, 0, 1.75), 0x1a2030, [0, .18, -.015], [-.15, 0, 0]], [box(.27, .05, .04), 0xbfe0ff, [0, .29, .17], [-.4, 0, 0]]);
  if (H === "beret") head.push([cyl(.185, .165, .06, 18), 0x9c1f1f, [.02, .32, 0], [0, 0, -.18]], [sph(.03, 8, 6), gold, [-.1, .32, .14]]);
  if (H === "hawk") head.push([box(.045, .1, .26), 0xc8321f, [0, .35, -.02]], [box(.26, .02, .03), 0xc8321f, [0, .235, .14]]);
  G.head = merge(head);
  const aw = L.gear === "mech" ? 1.5 : .85 + (w - 1) * .8, gl = ["armor", "vest2", "mech"].includes(g) ? 0x15171c : sk;
  G.ua = merge([[cap(.062, .2), L.arm, [0, -.14, 0], [0, 0, 0], [aw, 1, aw]]]);
  G.fa = merge([[sph(.06), g === "tie" || L.arm === sk ? sk : L.arm, [0, 0, 0], [0, 0, 0], [aw, 1, aw]], [cap(.052, .16), g === "tie" || L.arm === sk ? sk : L.arm, [0, -.1, 0], [0, 0, 0], [aw, 1, aw]], [sph(.066), id === "hero" ? 0xf4f0e6 : gl, [0, -.26, .01], [0, 0, 0], [aw, 1.1, aw * 1.1]], ...(g === "mech" ? [[box(.17, .2, .17), 0xe8b52a, [0, -.12, 0]]] : [])]);
  const lw = .92 + (w - 1) * .6;
  G.ul = merge([[cap(.085, .24), L.leg, [0, -.2, 0], [0, 0, 0], [lw, 1, lw]]]);
  G.ll = merge([[sph(.08), L.leg, [0, 0, 0], [0, 0, 0], [lw, 1, lw]], [cap(.066, .24), L.leg, [0, -.18, 0], [0, 0, 0], [lw, 1, lw]], [cap(.058, .12), L.shoe, [0, -.385, .045], [Math.PI / 2, 0, 0], [1.1, 1, .85]], ...(["vest", "bombs", "armor", "vest2"].includes(g) ? [[cyl(.078, .072, .16), L.shoe, [0, -.3, 0]], [sph(.07), 0x15171c, [0, .0, .035]]] : [])]);
  return geoCache[id] = G;
}
for (const k in WEAPON) geoCache["w_" + k] = null;
export const weaponGeo = (k) => geoCache["w_" + k] ||= merge(WEAPON[k]());
let shieldGeo;

// ---- 姿勢：每個數字是一個關節角度 ----
const KEYS = ["hy", "lean", "tw", "sx", "hx", "ax", "ao", "ae", "bx", "bo", "be", "lx", "lo", "lk", "rx", "ro", "rk", "fall", "yaw"];
const N = KEYS.length, D = { ax: .05, ao: .12, ae: -.2, bx: .05, bo: .12, be: -.2, lo: .04, ro: .04 };
const mk = (o, b = D) => { const v = { ...b, ...o }; return Float32Array.from(KEYS, (k) => v[k] || 0); };
const G0 = { hy: -.05, tw: -.35, sx: .1, ax: -.95, ao: .22, ae: -1.65, bx: -.75, bo: .28, be: -2, lx: -.35, lo: .08, lk: .35, rx: .28, ro: .12, rk: .4 };
const g = (o) => mk(o, G0);
export const POSE = {
  stand: mk({}), guard: g({}), armed: g({ bx: -.5, bo: .3, be: -1.2 }), aim: mk({ tw: -.25, bx: -1.35, bo: -.1, be: -.18, ax: -1.3, ao: -.5, ae: -.5, lx: -.3, lk: .3, rx: .25, rk: .25, hy: -.04, hx: .05 }),
  jab: g({ ax: -1.6, ao: .02, ae: -.03, tw: -.85, sx: .2, lx: -.6, rx: .5 }), cross0: g({ tw: -.7, bx: -.2 }), cross: g({ bx: -1.6, bo: .02, be: -.03, tw: .75, sx: .22, lx: -.6, rx: .55 }),
  hook0: g({ tw: -1, ax: -1.2, ao: .9 }), hook: g({ ax: -1.5, ao: .35, ae: -1, tw: .95, sx: .1 }),
  upper0: g({ hy: -.3, tw: -.6, bx: .4, be: -1.6, lx: -.8, lk: 1.1, rx: -.2, rk: 1.1, sx: .35 }), upper: g({ hy: .1, bx: -2.7, bo: .05, be: -.5, tw: .8, sx: -.2, lx: 0, lk: 0, rx: .35, rk: .2 }),
  kick0: g({ hy: -.12, tw: .5, rx: -.7, rk: 1.7, ro: .5, lk: .4, lx: -.2 }), kick: g({ rx: -1.65, ro: .1, rk: .03, sx: -.45, tw: -.5, ax: .3, ao: .8, ae: -.6, bx: .4, bo: .8, lk: .1, lx: .1, hy: .03 }),
  club0: g({ bx: -2.9, bo: .1, be: -.8, tw: -.5, sx: -.2, hy: 0 }), club: g({ bx: -.75, bo: 0, be: -.15, tw: .6, sx: .5, lx: -.7, rx: .5 }),
  slash0: g({ bx: -1.4, bo: 1.2, be: -.9, tw: -.8 }), slash: g({ bx: -1.4, bo: -.5, be: -.3, tw: .9, sx: .2, lx: -.6 }),
  slam0: g({ ax: -2.9, ao: .15, ae: -.4, bx: -2.9, bo: .15, be: -.4, sx: -.35, hy: .05 }), slam: g({ ax: -.8, ao: 0, ae: -.1, bx: -.8, bo: 0, be: -.1, sx: 1, hy: -.35, lx: -1, lk: 1.4, rx: -.2, rk: 1.3 }),
  charge: g({ sx: .75, ax: -.8, ae: -2, bx: -.8, be: -2, lx: -.7, rx: .6, tw: .4 }), call: mk({ bx: -2.6, bo: .1, be: -.1, ax: -.2, sx: -.1, hx: -.2 }), throw0: g({ bx: -2.8, be: -1.2, tw: -.8, sx: -.2 }), throw: g({ bx: -1, be: -.1, tw: .8, sx: .4 }),
  laser: mk({ ax: -1.5, ao: .0, ae: -.05, bx: -1.5, bo: .0, be: -.05, sx: .1, lx: -.4, lk: .4, rx: .4, rk: .3, hy: -.08 }),
  dash: g({ hy: -.35, sx: .7, lx: -1.1, lk: 1.5, rx: .5, rk: 1.2, ax: .5, bx: .5, ae: -.7, be: -.7 }),
  tuck: mk({ sx: 1.25, hx: .7, ax: -1.5, ao: .1, ae: -1.6, bx: -1.5, bo: .1, be: -1.6, lx: -2.15, lk: 2.35, rx: -2, rk: 2.3 }), shoot: g({ tw: .15, bx: -1.5, bo: -.12, be: -.06, ax: -1.25, ao: -.45, ae: -.7, sx: .05, hx: 0, lx: -.35, rx: .35 }),
  hurtA: mk({ sx: -.4, hx: -.5, tw: .6, ax: -.4, ao: .7, bx: -.2, bo: .6, lx: -.2, lk: .3, rx: .3, rk: .4 }), hurtB: mk({ sx: .7, hx: .4, tw: -.4, ax: -.7, ao: .2, ae: -1.2, bx: -.7, be: -1.2, lx: -.3, lk: .5, hy: -.12 }),
  dizzy: mk({ sx: .45, hx: .3, ax: 0, bx: 0, lk: .4, lx: -.2, rk: .4, rx: -.2, hy: -.08 }),
  air: mk({ sx: -.3, ax: -1.4, ao: .8, bx: -1.4, bo: .8, lx: -.8, lk: .4, rx: -.5, rk: .7, fall: -1.1 }), lie: mk({ fall: -Math.PI / 2, ax: -.2, ao: 1, bx: .1, bo: .9, lx: -.05, lo: .2, ro: .25, lk: .1, hx: -.1 }),
  rage0: mk({ hy: -.3, sx: .6, ax: -.6, ao: .4, ae: -2, bx: -.6, bo: .4, be: -2, lx: -.8, lk: 1.2, rx: -.6, rk: 1.2 }), rage: mk({ hy: .1, sx: -.45, hx: -.4, ax: -.4, ao: 1.9, ae: -.1, bx: -.4, bo: 1.9, be: -.1, lo: .4, ro: .4 }),
  flee: mk({ ax: -2.6, ao: .5, ae: -.6, bx: -2.6, bo: .5, be: -.6 }), win: mk({ bx: -2.9, bo: .2, be: -.1, ax: .1, ao: .5, ae: -1.4 }),
};
const tmp = new Float32Array(N);

export class Fighter {
  constructor(id) {
    this.id = id; const L = this.look = LOOK[id], G = geos(id), s = this.s = L.s || 1;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.scale.setScalar(s);
    this.meshes = [];
    const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const mesh = (p, geo) => { const m = new THREE.Mesh(geo, bodyMat); m.castShadow = true; m.receiveShadow = true; p.add(m); this.meshes.push(m); return m; };
    const w = L.w || 1, B = this.b = {};
    B.hips = grp(this.body, 0, .93, 0); mesh(B.hips, G.hips); B.sp = grp(B.hips, 0, .04, 0); mesh(B.sp, G.torso); B.hd = grp(B.sp, 0, .55, 0); mesh(B.hd, G.head);
    this.face = new THREE.Mesh(faceGeo, faceMat(id, "angry")); this.face.position.y = .16; this.face.scale.set(1, 1.14, 1.02); B.hd.add(this.face); this.mood = "angry";
    for (const [n, x] of [["a", .25], ["b", -.25]]) { const u = B[n] = grp(B.sp, x * w, .44, 0); mesh(u, G.ua); const f = B[n + "e"] = grp(u, 0, -.29, 0); mesh(f, G.fa); }
    for (const [n, x] of [["l", .1], ["r", -.1]]) { const u = B[n] = grp(B.hips, x * w, -.03, 0); mesh(u, G.ul); const f = B[n + "k"] = grp(u, 0, -.42, 0); mesh(f, G.ll); }
    this.hand = grp(B.be, 0, -.27, .02); if (L.weapon) this.hold(L.weapon);
    if (L.shield) {
      shieldGeo ||= merge([[cyl(.62, .62, 1.15, 14, 1), 0x9cc4e4, [0, 0, -.5], [0, 0, 0], [1, 1, 1]]]);
      const sg = new THREE.CylinderGeometry(.75, .75, 1.15, 12, 1, true, -.45, .9);
      this.shield = new THREE.Mesh(sg, new THREE.MeshToonMaterial({ color: 0xa8d4f4, transparent: true, opacity: .55, side: THREE.DoubleSide })); this.shield.position.set(.1, .15, -.28); B.sp.add(this.shield);
      const lab = new THREE.Mesh(new THREE.CylinderGeometry(.756, .756, .22, 12, 1, true, -.38, .76), new THREE.MeshBasicMaterial({ map: canvasTex(256, 80, (c) => { c.fillStyle = "#12203c"; c.fillRect(0, 0, 256, 80); c.fillStyle = "#fff"; c.font = "bold 56px sans-serif"; c.textAlign = "center"; c.fillText("警 察", 128, 60); }) })); lab.position.y = .2; this.shield.add(lab);
    }
    this.cur = Float32Array.from(POSE.stand); this.base = POSE.stand; this.anim = null; this.ph = Math.random() * 6; this.speed = 0; this.flash = 0; this.rate = 14;
  }
  hold(k) { this.hand.clear(); this.weapon = k; if (!k) return; const m = new THREE.Mesh(weaponGeo(k), bodyMat); m.castShadow = true; this.hand.add(m); }
  setMood(k) { if (k !== this.mood) { this.mood = k; this.face.material = faceMat(this.id, k); } }
  play(keys, dur) { this.pn = (this.pn || 0) + 1; this.anim = { keys, dur, t: 0 }; }
  stop() { if (this.anim) this.pn = (this.pn || 0) + 1; this.anim = null; }
  hit(red) { this.flash = .09; for (const m of this.meshes) m.material = red ? redMat : flashMat; }
  update(dt, t) {
    if (this.flash > 0 && (this.flash -= dt) <= 0) for (const m of this.meshes) m.material = bodyMat;
    let tar = this.base, rate = this.rate;
    if (this.anim) {
      const A = this.anim; A.t += dt; let p = A.keys[0]; for (const k of A.keys) if (A.t >= k[0]) p = k; tar = p[1]; rate = p[2] || 26;
      if (A.t >= A.dur) this.anim = null;
    } else if (this.speed > .25) {
      const run = Math.min(1, this.speed / 5.5), sp = this.speed; this.ph += dt * (4.2 + sp * 1.55); const s = Math.sin(this.ph), c = Math.cos(this.ph);
      tmp.set(this.base); const amp = .35 + run * .6;
      tmp[11] = -s * amp - .1 * run; tmp[13] = .15 + Math.max(0, c) * (.5 + run * .9); tmp[14] = s * amp - .1 * run; tmp[16] = .15 + Math.max(0, -c) * (.5 + run * .9);
      tmp[0] = -.03 - .05 * run + Math.abs(c) * .05 * run; tmp[3] = this.base[3] * .5 + run * .22; tmp[2] = this.base[2] * .4 + s * .18;
      if (this.base === POSE.stand || run > .85 && this.base !== POSE.aim && this.base !== POSE.flee) { tmp[5] = s * amp * .9; tmp[7] = -.4 - run; tmp[8] = -s * amp * .9; tmp[10] = -.4 - run; tmp[6] = tmp[9] = .15; }
      tar = tmp; rate = 20;
    } else { this.ph += dt * 2.2; tmp.set(this.base); const s = Math.sin(this.ph); tmp[0] += s * .012 - .01; tmp[3] += s * .02; tmp[5] += s * .03; tmp[8] -= s * .03; tar = tmp; }
    const k = 1 - Math.exp(-dt * rate), v = this.cur; for (let i = 0; i < N; i++) v[i] += (tar[i] - v[i]) * k;
    const B = this.b;
    // 腳踩地：依照膝蓋彎曲自動調整腰的高度，腳才不會插進地面或浮空
    const low = (x, kn) => .42 * Math.cos(x) + .42 * Math.cos(x + kn) + .045 * Math.max(0, Math.cos(x + kn)) + .0;
    const reach = Math.max(low(v[11], v[13]), low(v[14], v[16]));
    const lying = Math.min(1, Math.abs(v[17]) / 1.2);
    B.hips.position.y = (reach + .075 + Math.max(0, v[0]) * .8) * (1 - lying) + .93 * lying; B.hips.rotation.set(v[1], v[18], 0);
    B.sp.rotation.set(v[3], v[2], 0); B.hd.rotation.set(v[4] - v[3] * .5, -v[2] * .8, 0);
    B.a.rotation.set(v[5], 0, v[6]); B.ae.rotation.x = v[7]; B.b.rotation.set(v[8], 0, -v[9]); B.be.rotation.x = v[10];
    B.l.rotation.set(v[11], 0, v[12]); B.lk.rotation.x = v[13]; B.r.rotation.set(v[14], 0, -v[15]); B.rk.rotation.x = v[16];
    this.body.rotation.x = v[17]; this.body.position.y = lying * .17 * this.s; this.body.position.z = lying * .85 * this.s;
    if (this.roll) { // 翻滾：轉一圈，並讓身體最低的部位剛好貼著地面
      const a = this.roll * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), h = B.hips.position.y, pts = [[h, 0, .15], [h + .04 + Math.cos(v[3]) * .3, Math.sin(v[3]) * .3, .19], [h + .04 + Math.cos(v[3]) * .68, Math.sin(v[3]) * .68, .18]];
      for (const [x, k] of [[v[11], v[13]], [v[14], v[16]]]) { const y = h - .03 - .42 * Math.cos(x), z = -.42 * Math.sin(x); pts.push([y, z, .08], [y - .42 * Math.cos(x + k), z - .42 * Math.sin(x + k), .06]); }
      let low = 9; for (const [y, z, r] of pts) low = Math.min(low, y * ca - z * sa - r);
      this.body.rotation.x += a; this.body.position.y = -low * this.s; this.body.position.z -= .42 * this.s * sa;
    }
  }
  dispose() { this.root.removeFromParent(); }
}
