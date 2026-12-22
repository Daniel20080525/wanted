// 音效與音樂：全部即時合成，不用下載檔案
let C = null, out, mus, noise; export const snd = { on: true, level: 0 };
export function initAudio() {
  if (C) { C.resume?.(); return; } try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const cp = C.createDynamicsCompressor(); out = C.createGain(); out.gain.value = .55; out.connect(cp); cp.connect(C.destination); mus = C.createGain(); mus.gain.value = .26; mus.connect(out);
  const b = C.createBuffer(1, C.sampleRate, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; next = C.currentTime + .1; setInterval(seq, 90);
}
export const setSound = (v) => { snd.on = v; if (out) out.gain.value = v ? .55 : 0; };
function tone(f0, f1, len, type = "sine", vol = .5, at = 0, to = out) { const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
function hiss(f, q, len, vol = .5, type = "bandpass", at = 0, to = out, f1) { const t = C.currentTime + at, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + len); b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
const FX = {
  whoosh: () => hiss(700, 1.2, .14, .25, "bandpass", 0, out, 2400), hit: () => { tone(190, 55, .13, "sine", .8); hiss(1800, .7, .07, .5); }, heavy: () => { tone(140, 32, .3, "sine", 1.1); hiss(900, .5, .16, .8); hiss(3200, 1, .05, .5); }, hurt: () => { tone(230, 80, .18, "square", .16); hiss(500, .8, .12, .5); },
  clang: () => { tone(1250, 1100, .22, "square", .12); tone(1880, 1700, .3, "triangle", .22); hiss(4000, 2, .08, .4); }, shot: () => { hiss(1500, .5, .16, .7, "lowpass"); tone(320, 60, .1, "square", .2); }, bang: () => { hiss(2200, .5, .12, .8, "lowpass"); tone(260, 50, .12, "square", .22); }, blast: () => { hiss(1100, .4, .28, 1.1, "lowpass"); tone(150, 30, .25, "sine", 1); }, ready: () => tone(1180, 1180, .05, "triangle", .12), boom: () => { tone(110, 24, .7, "sine", 1.2); hiss(420, .4, .7, 1, "lowpass"); }, dodge: () => hiss(300, .8, .22, .3, "bandpass", 0, out, 1500),
  perfect: () => { tone(880, 1760, .3, "sine", .3); tone(1320, 2640, .35, "triangle", .15, .04); }, ko: () => { tone(420, 60, .45, "sawtooth", .16); tone(120, 30, .35, "sine", .8); }, item: () => { tone(660, 660, .09, "triangle", .35); tone(990, 990, .16, "triangle", .35, .09); }, rage: () => { tone(70, 260, .5, "sawtooth", .3); hiss(300, .5, .6, .6, "lowpass", 0, out, 3000); }, smash: () => { hiss(1200, .6, .2, .8); hiss(2600, 1.5, .1, .5, "bandpass", .05); }, warn: () => { tone(1500, 1500, .06, "square", .1); }, siren: () => { for (let i = 0; i < 3; i++) { tone(620, 1100, .45, "triangle", .2, i * .9); tone(1100, 620, .45, "triangle", .2, i * .9 + .45); } }, boss: () => { tone(82, 78, 1.4, "sawtooth", .3); tone(123, 117, 1.4, "sawtooth", .22); tone(55, 40, 1.6, "sine", .8); hiss(200, .5, 1.2, .5, "lowpass"); }, win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .5, "triangle", .3, i * .15)), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, f * .97, .5, "triangle", .3, i * .25)), ui: () => tone(520, 780, .08, "triangle", .25),
};
let last = {}; export function sfx(k) { if (!C || !snd.on) return; const n = C.currentTime; if (n - (last[k] || -1) < .035) return; last[k] = n; FX[k]?.(); }
let next = 0, step = 0; const RT = [55, 55, 65.4, 49], R2 = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 5, 7, 10];
function seq() { // 音樂：關卡越後面越快、越滿
  if (!snd.on || document.hidden) { next = C.currentTime + .1; return; }
  const bpm = 96 + snd.level * 8, s = 60 / bpm / 4; if (next < C.currentTime - .5) next = C.currentTime + .05;
  while (next < C.currentTime + .22) { const a = Math.max(0, next - C.currentTime), i = step % 16, bar = (step >> 4) % 4, root = RT[bar], L = snd.level;
    if (L > 0 ? i % 4 === 0 : i % 8 === 0) tone(130, 38, .16, "sine", .9, a, mus); if (i === 4 || i === 12) hiss(1900, .6, .12, L ? .5 : .25, "bandpass", a, mus); if (i % 2 === 0 || L > 2) hiss(8000, 1, .03, i % 4 === 2 ? .22 : .1, "highpass", a, mus);
    if (i % 2 === 0 || (L > 1 && R2[i])) { const f = root * 2 ** (R2[i] / 12); tone(f, f, s * 1.6, "sawtooth", .2, a, mus); tone(f / 2, f / 2, s * 1.7, "sine", .4, a, mus); }
    if (L > 1 && (i === 0 || i === 6 || i === 10)) for (const n of [0, 3, 7]) tone(root * 4 * 2 ** (n / 12), root * 4 * 2 ** (n / 12), .18, "square", .05, a, mus); if (L > 3 && i % 2 === 1) { const f = root * 8 * 2 ** ([0, 3, 7, 10][(step >> 1) % 4] / 12); tone(f, f, .09, "square", .05, a, mus); }
    next += s; step++; }
}
