// 多人連線：玩家的瀏覽器直接互連（PeerJS / WebRTC），房主負責計算敵人
// 房號 = 房主的連線代號；快速匹配 = 依序找公開房，找不到就自己開一間
const PRE = "wqtj1-", MAX = 4, LOCAL = new URLSearchParams(location.search).get("net") === "local";
export const net = { mode: null, id: null, name: "", code: "", pub: false, playing: false, players: [], df: 2, max: MAX, on: () => { }, muted: new Set(), micOn: false, last: 0 };
let peer = null, up = null, conns = new Map(), beat = 0, stream = null, outs = new Map(), auds = new Map(), lib = null;

// 測試用：同一台電腦的分頁互連
class LocalPeer { constructor(id) { this.id = id || "u" + Math.random().toString(36).slice(2, 9); this.h = {}; this.cs = new Map(); const b = this.b = new BroadcastChannel("wqnet"); let taken = false; b.onmessage = ({ data: m }) => { if (m.q === this.id && this.open) b.postMessage({ taken: this.id }); if (m.taken === this.id && !this.open) taken = true; if (m.to !== this.id) return; if (m.k === "c") { const c = this.mk(m.from); this.f("connection", c); b.postMessage({ to: m.from, from: this.id, k: "o" }); setTimeout(() => c.f("open"), 5); } else { const c = this.cs.get(m.from); if (!c) return; if (m.k === "o") { c.open = true; c.f("open"); } else if (m.k === "d") c.f("data", JSON.parse(m.d)); else if (m.k === "x") { this.cs.delete(m.from); c.f("close"); } } }; b.postMessage({ q: this.id }); setTimeout(() => { if (taken) this.f("error", { type: "unavailable-id" }); else { this.open = true; this.f("open", this.id); } }, 120); }
  on(k, f) { (this.h[k] ||= []).push(f); return this; } f(k, a) { (this.h[k] || []).forEach((f) => f(a)); } mk(id) { const h = {}, c = { peer: id, open: true, on: (k, f) => (h[k] ||= []).push(f), f: (k, a) => (h[k] || []).forEach((f) => f(a)), send: (d) => this.b.postMessage({ to: id, from: this.id, k: "d", d: JSON.stringify(d) }), close: () => { this.b.postMessage({ to: id, from: this.id, k: "x" }); this.cs.delete(id); } }; this.cs.set(id, c); return c; }
  connect(id) { const c = this.mk(id); c.open = false; this.b.postMessage({ to: id, from: this.id, k: "c" }); setTimeout(() => { if (!c.open) this.f("error", { type: "peer-unavailable" }); }, 400); return c; } reconnect() { } destroy() { for (const c of [...this.cs.values()]) c.close(); this.b.close(); } }

const loadLib = () => LOCAL ? Promise.resolve(LocalPeer) : lib ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js"; s.onload = () => ok(window.Peer); s.onerror = () => { lib = null; no(new Error("連線元件載入失敗，請檢查網路")); }; document.head.append(s); });
const open = async (id) => { const P = await loadLib(); return new Promise((ok, no) => { const p = id ? new P(id) : new P(), t = setTimeout(() => { p.destroy(); no(new Error("連不上配對伺服器，請稍後再試")); }, 12000); p.on("open", () => { clearTimeout(t); ok(p); }); p.on("error", (e) => { clearTimeout(t); if (!p.ok) { p.destroy(); no(Object.assign(new Error(e.type === "unavailable-id" ? "taken" : "連線失敗：" + e.type), { type: e.type })); } }); }).then((p) => { p.ok = true; return p; }); };
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, n);
export const cleanText = clean;

function common() { net.id = peer.id; peer.on("disconnected", () => { try { peer.reconnect(); } catch { } }); peer.on("call", (c) => { if (!net.players.some((p) => p.id === c.peer)) return c.close(); c.answer(); c.on("stream", (s) => { let a = auds.get(c.peer); if (!a) { a = new Audio(); a.autoplay = true; auds.set(c.peer, a); } a.srcObject = s; a.muted = net.muted.has(c.peer); a.play().catch(() => { }); }); }); clearInterval(beat); beat = setInterval(tick, 2000); net.last = performance.now(); }
function tick() { const n = performance.now(); if (net.mode === "host") { net.all({ t: "hb" }); for (const [id, c] of conns) if (n - c.last > 22000) drop(id); } else if (net.mode === "client") { net.host({ t: "hb" }); if (n - net.last > 25000) lost("房主離線了"); } }
function drop(id) { const c = conns.get(id); if (!c) return; conns.delete(id); try { c.close(); } catch { } const p = net.players.find((q) => q.id === id); net.players = net.players.filter((q) => q.id !== id); hush(id); roster(); if (p) net.on({ t: "left", id, name: p.name }); }
const hush = (id) => { auds.get(id)?.pause(); auds.delete(id); try { outs.get(id)?.close(); } catch { } outs.delete(id); };
function roster() { net.all({ t: "ros", p: net.players }); net.on({ t: "ros" }); callAll(); }
function lost(why) { if (!net.mode) return; leave(); net.on({ t: "lost", why }); }

async function host(id, code, pub) {
  peer = await open(PRE + id); common(); Object.assign(net, { mode: "host", code, pub, playing: false, players: [{ id: net.id, name: net.name, slot: 0, mic: false }] });
  peer.on("connection", (c) => { c.last = performance.now();
    c.on("data", (m) => { c.last = performance.now(); if (!m || typeof m.t !== "string") return; const me = net.players.find((p) => p.id === c.peer);
      if (m.t === "hi") { if (me) return; if (net.players.length >= MAX) { c.send({ t: "full" }); setTimeout(() => c.close(), 400); return; } const slot = [0, 1, 2, 3].find((s) => !net.players.some((p) => p.slot === s)), name = clean(m.name, 8) || "玩家"; conns.set(c.peer, c); net.players.push({ id: c.peer, name, slot, mic: false }); c.send({ t: "welcome", df: net.df, id: c.peer, code: net.code, pub: net.pub, p: net.players }); roster(); net.on({ t: "join", id: c.peer, name }); return; }
      if (!me || m.t === "hb") return; if (m.t === "chat") { const x = clean(m.x, 60); if (!x || c.last - (c.ct || 0) < 400) return; c.ct = c.last; m = { t: "chat", id: c.peer, x }; net.all(m); } else if (m.t === "mic") { me.mic = !!m.on; roster(); return; } else if (m.rl) for (const [k, q] of conns) if (k !== c.peer) q.send({ ...m, from: c.peer }); net.on({ ...m, from: c.peer }); });
    c.on("close", () => drop(c.peer)); });
}
function join(id) { // 回傳 ok / full / none
  return new Promise((res) => { let done = false; const c = peer.connect(PRE + id, { reliable: true, serialization: "json" }), end = (r) => { if (done) return; done = true; clearTimeout(t); peer.off?.("error", er); if (r !== "ok") try { c.close(); } catch { } res(r); }, er = (e) => { if (e.type === "peer-unavailable") end("none"); else if (!done && e.type !== "network") end("fail"); }, t = setTimeout(() => end("fail"), 11000); peer.on("error", er);
    c.on("open", () => c.send({ t: "hi", name: net.name }));
    c.on("data", (m) => { net.last = performance.now(); if (!m || typeof m.t !== "string") return; if (m.t === "full") return end("full"); if (m.t === "welcome") { up = c; common(); Object.assign(net, { mode: "client", code: m.code, pub: m.pub, df: m.df === 3 ? 3 : 2, playing: false, players: m.p }); end("ok"); net.on({ t: "ros" }); callAll(); return; } if (up !== c || m.t === "hb") return; if (m.t === "ros") { const old = net.players; net.players = m.p; for (const o of old) if (!m.p.some((p) => p.id === o.id)) { hush(o.id); net.on({ t: "left", id: o.id, name: o.name }); } net.on({ t: "ros" }); callAll(); return; } net.on(m); });
    c.on("close", () => { if (up === c) lost("房主離開了房間"); else end("fail"); }); });
}
export async function createRoom() { leave(); for (let i = 0; i < 6; i++) { const code = String(1000 + Math.random() * 9000 | 0); try { await host("r" + code, code, false); return; } catch (e) { if (e.type !== "unavailable-id") throw e; } } throw new Error("開房失敗，請再試一次"); }
export async function joinRoom(code) { leave(); peer = await open(); const r = await join("r" + code); if (r === "ok") return; leave(); throw new Error(r === "full" ? "房間滿了（最多 4 人）" : r === "none" ? "找不到這個房號" : "連不上房主，可能是其中一方的網路擋住了直接連線"); }
export async function quickMatch(say) { leave(); peer = await open(); for (let n = 1; n <= 12; n++) { say(`正在找公開房間…（${n}）`); const r = await join("p" + net.df + n); if (r === "ok") return; if (r === "none") { try { const old = peer; await host("p" + net.df + n, "公開 " + n, true); old.destroy(); return; } catch (e) { if (e.type !== "unavailable-id") throw e; if (peer.destroyed) peer = await open(); if (await join("p" + net.df + n) === "ok") return; } } } leave(); throw new Error("現在的公開房間都滿了，請稍後再試"); }
export function leave() { clearInterval(beat); setMic(false); const p = peer; net.mode = null; net.playing = false; net.players = []; net.muted.clear(); for (const k of [...auds.keys()]) hush(k); up = null; conns = new Map(); peer = null; try { p?.destroy(); } catch { } }
net.all = (m) => { for (const c of conns.values()) if (c.open) c.send(m); };
net.to = (id, m) => { const c = conns.get(id); if (c?.open) c.send(m); };
net.host = (m) => { if (up?.open) up.send(m); };
net.relay = (m) => { if (net.mode === "host") net.all({ ...m, from: net.id }); else if (net.mode === "client") net.host({ ...m, rl: 1 }); };
net.chat = (x) => { x = clean(x, 60); if (!x) return; if (net.mode === "host") { const m = { t: "chat", id: net.id, x }; net.all(m); net.on(m); } else net.host({ t: "chat", x }); };
net.quiet = () => (performance.now() - net.last) / 1000;
// 語音：開麥克風的人把聲音直接傳給房間裡每個人，預設關閉
function callAll() { if (!stream || LOCAL) return; for (const p of net.players) if (p.id !== net.id && !outs.has(p.id)) { try { const c = peer.call(p.id, stream); if (c) outs.set(p.id, c); } catch { } } }
export async function setMic(on) { if (on === net.micOn) return; if (on) { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); net.micOn = true; callAll(); } else { net.micOn = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; for (const c of outs.values()) try { c.close(); } catch { } outs = new Map(); } if (net.mode === "host") { net.players[0].mic = on; roster(); } else if (net.mode === "client") net.host({ t: "mic", on }); }
export function toggleMute(id) { net.muted.has(id) ? net.muted.delete(id) : net.muted.add(id); const a = auds.get(id); if (a) a.muted = net.muted.has(id); }
