// 大廳、聊天、語音按鈕、排行榜
import { net, createRoom, joinRoom, quickMatch, leave, setMic, toggleMute, cleanText } from "./net.js?v=5";
// 全球排行榜：填入 Firebase Realtime Database 的網址就會啟用；空白時只記錄在這台裝置
export const BOARD_URL = "https://dniel-870c6-default-rtdb.asia-southeast1.firebasedatabase.app";
const $ = (i) => document.getElementById(i), get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
export const myName = () => net.name ||= cleanText(get("wanted_name", ""), 8) || "玩家" + (100 + Math.random() * 900 | 0);
let H = null; export const initMenu = (hooks) => { H = hooks; myName(); };
const nameBox = () => { const l = el("label", "fld", "名字"), i = el("input"); i.id = "nm"; i.maxLength = 8; i.value = myName(); i.oninput = () => { net.name = cleanText(i.value, 8) || "玩家"; put("wanted_name", net.name); }; l.append(i); return l; };

// ---- 排行榜 ----
const fmt = (s) => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`, STG = ["路人", "警察", "軍隊", "特種部隊", "總統府", "總統", "通關"];
const valid = (r) => r && Number.isFinite(r.s) && r.s >= 0 && r.s < 1e7;
export async function addScore(r) { if (r.s <= 0) return; r = { n: myName(), s: Math.round(r.s), t: Math.round(r.t), g: r.g, m: r.m, d: Date.now() }; put("wanted_hell", [...get("wanted_hell", []), r].filter(valid).sort((a, b) => b.s - a.s).slice(0, 30)); if (BOARD_URL) try { await fetch(BOARD_URL.replace(/\/$/, "") + "/hell.json", { method: "POST", body: JSON.stringify(r) }); } catch { } }
export async function board(world = !!BOARD_URL) {
  H.ov("排行榜", world ? "地獄模式　全球前 30 名" : BOARD_URL ? "地獄模式　這台裝置的紀錄" : "目前記錄這台裝置上的成績", [["返回", H.title], ...(BOARD_URL ? [[world ? "看我的紀錄" : "看全球", () => board(!world), "s"]] : [])]);
  const box = el("div", "tbl", world ? "讀取中……" : ""); $("ov").querySelector("p").after(nameBox(), box); $("ov").querySelector(".keys").textContent = BOARD_URL ? "只有地獄模式會上榜，破關或倒下時自動上傳。這裡的名字大家都看得到，請不要用真名。" : ""; let L = get("wanted_hell", []);
  if (world) try { const j = await (await fetch(BOARD_URL.replace(/\/$/, "") + '/hell.json?orderBy="s"&limitToLast=30')).json(); L = Object.values(j || {}); } catch { box.textContent = "讀不到全球排行榜，請稍後再試"; return; }
  L = L.filter(valid).sort((a, b) => b.s - a.s).slice(0, 30); box.textContent = ""; if (!L.length) { box.textContent = "還沒有人上榜。用地獄難度打一場，成績就會出現在這裡"; return; }
  const row = (a, c) => { const r = el("div", c); for (const x of a) r.append(el("span", "", x)); box.append(r); }; row(["名次", "名字", "分數", "打到", "時間"], "h"); L.forEach((r, i) => row([i + 1, cleanText(r.n, 8) + (r.m > 1 ? `（${r.m | 0} 人）` : ""), r.s.toLocaleString(), STG[r.g] || "-", fmt(r.t || 0)], i < 3 ? "top" : ""));
}

// ---- 多人選單 ----
export function multi(err = "") {
  dock(false); H.ov("多人合作", err || "最多 4 個人一起從警察打到總統。朋友用同一個房號進來，或跟陌生人匹配。", [["建立房間", () => go(createRoom, "正在開房……")], ["快速匹配", () => go(() => quickMatch((t) => $("ov").querySelector("p").textContent = t), "正在配對……")], ["返回", H.title, "s"]]);
  const f = el("form", "join"), i = el("input"), b = el("button", "", "加入"); i.id = "rc"; i.inputMode = "numeric"; i.placeholder = "4 位數房號"; i.maxLength = 4; b.type = "submit"; f.append(i, b); f.onsubmit = (e) => { e.preventDefault(); const c = i.value.replace(/\D/g, ""); if (c.length !== 4) { $("ov").querySelector("p").textContent = "請輸入 4 位數房號"; return; } H.tap(); go(() => joinRoom(c), "正在加入……"); }; const df = el("div", "seg"); for (const [k, t] of [[2, "困難（會打到隊友）"], [3, "地獄（一擊必死）"]]) { const d = el("button", net.df === k ? "on" : "s", t); d.onclick = () => { net.df = k; H.tap(); multi(); }; df.append(d); } $("ov").querySelector("p").after(nameBox(), df, f); $("ov").querySelector(".keys").textContent = "多人是玩家之間直接連線。跟陌生人匹配時請不要透露個人資料；麥克風預設是關的。";
}
let busy = 0; async function go(fn, t) { const id = ++busy; H.ov("多人合作", t, [["取消", () => { busy++; leave(); multi(); }, "s"]]); try { await fn(); if (id !== busy) return leave(); lobby(); } catch (e) { if (id === busy) multi(e.message || "連線失敗"); } }
export function lobby() {
  if (!net.mode) return; const h = net.mode === "host"; if (net.playing) return;
  const D = net.df === 3 ? "地獄難度：被打到就死。" : "困難難度：小心會打到隊友。"; H.ov(net.pub ? net.code + " 號房" : "房號 " + net.code, D + (h ? net.pub ? "等其他人配對進來，或直接開始" : "把房號告訴朋友，人到齊就開始" : "等房主開始……"), [...(h ? [["開始遊戲", H.begin]] : []), ["離開", () => { leave(); multi(); }, "s"]]);
  const l = el("div", "ppl"); l.id = "ppl"; $("ov").querySelector("p").after(l); people(l); dock(true);
}
function people(l) { l.textContent = ""; for (const p of net.players) { const d = el("div", "c" + p.slot); d.append(el("b", "", p.name + (p.id === net.id ? "（你）" : "")), el("span", "", (p.slot === 0 ? "房主 " : "") + (p.mic ? "麥克風開" : ""))); if (p.id !== net.id) { const m = el("button", "s", net.muted.has(p.id) ? "解除靜音" : "靜音"); m.onclick = () => { toggleMute(p.id); people(l); }; d.append(m); } l.append(d); } }
export const peopleBox = () => { const l = el("div", "ppl"); l.id = "ppl"; people(l); return l; };

// ---- 聊天 ----
const chat = $("chat"), log = $("clog"), form = $("cform"), inp = $("cin");
export function dock(on) { chat.hidden = !on; chat.classList.toggle("lob", on && !net.playing); form.hidden = true; if (on) $("mic").textContent = net.micOn ? "麥克風 開" : "麥克風 關"; else { log.textContent = ""; form.hidden = true; } }
export function line(who, txt, slot) { const d = el("div"), b = el("b", "c" + (slot ?? "s"), who); d.append(b, el("span", "", txt)); log.append(d); while (log.children.length > 30) log.firstChild.remove(); log.scrollTop = 1e6; d.dataset.n = 1; setTimeout(() => d.dataset.n = 0, 9000); }
export const typing = () => document.activeElement?.tagName === "INPUT";
export const openChat = () => { form.hidden = false; inp.focus(); };
form.onsubmit = (e) => { e.preventDefault(); net.chat(inp.value); inp.value = ""; if (net.playing) { form.hidden = true; inp.blur(); } };
$("cbtn").onclick = () => { if (form.hidden) openChat(); else { form.hidden = true; inp.blur(); } };
$("quick").onclick = (e) => { if (e.target.dataset.q) { net.chat(e.target.dataset.q); if (net.playing) form.hidden = true; } };
$("mic").onclick = async () => { const b = $("mic"); try { await setMic(!net.micOn); } catch { line("系統", "麥克風打不開，請在瀏覽器設定裡允許使用麥克風"); } b.textContent = net.micOn ? "麥克風 開" : "麥克風 關"; b.classList.toggle("live", net.micOn); };
export function social(m) { // 回傳 true 表示已處理
  const p = net.players.find((q) => q.id === m.id);
  if (m.t === "chat") { if (p && !net.muted.has(m.id)) line(p.name, cleanText(m.x, 60), p.slot); return true; }
  if (m.t === "join") { line("系統", `${m.name} 加入了`); return false; } if (m.t === "left") { line("系統", `${cleanText(m.name, 8)} 離開了`); return false; }
  if (m.t === "ros") { const l = $("ppl"); if (l) people(l); return false; } return false;
}
