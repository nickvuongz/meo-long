// Âm thanh tổng hợp bằng WebAudio: tiếng meo, tiếng nhập, tiếng rừ rừ, nhạc nền lo-fi
let ac, sfx, mus, noise, on = { s: 1, m: 1 }, timer, nextT = 0, bar = 0;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
const f = n => 440 * Math.pow(2, (n - 69) / 12);
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = on.s ? 0.55 : 0; sfx.connect(out); mus = ac.createGain(); mus.gain.value = on.m ? 0.2 : 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; mus.connect(lp); lp.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadVoices(); nextT = ac.currentTime + 0.1; timer = setInterval(sched, 120);
  } catch (e) { ac = null; }
}
export function setAudio(s, m) { on = { s, m }; if (!ac) return; sfx.gain.setTargetAtTime(s ? 0.55 : 0, ac.currentTime, 0.05); mus.gain.setTargetAtTime(m ? 0.2 : 0, ac.currentTime, 0.3); }
export function pauseAudio(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
function tone(type, a, b, dur, vol, t = 0, dst = sfx) { if (!ac) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, T + dur); o.connect(g); g.connect(dst); o.start(T); o.stop(T + dur + 0.02); }
function hiss(dur, vol, freq, q = 1, t = 0, type = 'bandpass', dst = sfx) { if (!ac) return; const T = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = freq; b.Q.value = q; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0008, T + dur); s.connect(b); b.connect(g); g.connect(dst); s.start(T, Math.random() * 0.5); s.stop(T + dur); }
// Tiếng mèo: bản thu mèo thật, nâng lên giọng mèo con. Nguồn ghi trong sfx/NGUON.txt
const V = {}, NAMES = ['meo1', 'meo2', 'meo3', 'meo4', 'meo5', 'meo6', 'meo7', 'meo8', 'meo9', 'meo10', 'doi1', 'doi2', 'brr1', 'brr2']; let lastM = 0, lastN = '', pu = null, puW = 0;
function loadVoices() { const get = (n, f) => fetch(new URL('sfx/' + f, import.meta.url)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.012) i++; V[n] = { b, o: n === 'gu' ? 0 : Math.max(0, i / b.sampleRate - 0.004) }; }).catch(() => {}); NAMES.forEach(n => get(n, n + '.mp3')); get('gu', 'gu.wav'); }
function voice(n, rate, vol) { const v = V[n]; if (!v) return false; const T = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), sh = ac.createBiquadFilter(); s.buffer = v.b; s.playbackRate.value = rate; g.gain.value = vol; sh.type = 'highshelf'; sh.frequency.value = 5200; sh.gain.value = -4; s.connect(sh); sh.connect(g); g.connect(sfx); s.start(T, v.o); return true; }
const any = a => { let n; do n = a[Math.floor(Math.random() * a.length)]; while (n === lastN && a.length > 1); return lastN = n; };
export function meow(size = 3, mood = 0) { // size 0..10: bé tí tới khổng lồ, mood > 0: hớn hở
  if (!ac || !on.s || ac.currentTime - lastM < 0.16) return; lastM = ac.currentTime; const r = 1.2 * Math.pow(0.948, size) * (1 + mood * 0.06) * (0.96 + Math.random() * 0.08), short = size < 3 || mood > 0.7; if (!voice(any(short ? ['meo5', 'meo7', 'meo8', 'meo9', 'meo10', 'meo4', 'meo2'] : NAMES.slice(0, 10)), r, 0.62 + size * 0.03)) synth(size, mood);
}
export function brr(v = 1) { if (!ac || !on.s || ac.currentTime - lastM < 0.12) return; lastM = ac.currentTime; voice(any(['brr1', 'brr2']), 0.98 + Math.random() * 0.16, 0.6 * v); }
export function cry() { if (!ac || !on.s) return; lastM = ac.currentTime; voice(any(['doi1', 'doi2', 'meo3']), 1.02 + Math.random() * 0.1, 0.66); }
export function purring(v) { if (!ac || !V.gu) return; if (!on.s) v = 0; if (v > 0.01 && !pu) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = V.gu.b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfx); s.start(); pu = { s, g }; } if (pu && Math.abs(v - puW) > 0.02) { puW = v; pu.g.gain.setTargetAtTime(v * 1.5, ac.currentTime, 0.18); } if (pu && v <= 0.01 && puW <= 0.02) { const o = pu; pu = null; puW = 0; o.g.gain.setTargetAtTime(0, ac.currentTime, 0.2); o.s.stop(ac.currentTime + 1); } }
export const pet = {
  bowl() { hiss(0.35, 0.16, 2600, 0.8); tone('sine', 1900, 1500, 0.18, 0.1, 0.05); for (let i = 0; i < 7; i++) hiss(0.03, 0.16, 2500 + Math.random() * 1800, 3, 0.04 + i * 0.035); },
  crunch() { for (let i = 0; i < 3; i++) hiss(0.035, 0.2, 1500 + Math.random() * 1700, 2.2, i * 0.035 + Math.random() * 0.02); }, lap() { tone('sine', 520, 880, 0.05, 0.11); hiss(0.05, 0.05, 3000, 1.5); },
  squeak() { tone('sine', 900 + Math.random() * 500, 1500 + Math.random() * 500, 0.06, 0.05); hiss(0.12, 0.05, 5200, 0.8); }, brush() { hiss(0.2, 0.09, 3800 + Math.random() * 900, 0.7); }, shower() { hiss(0.42, 0.10, 4600, 0.5); if (Math.random() < 0.5) tone('sine', 600 + Math.random() * 700, 1200, 0.04, 0.03); }, splash() { hiss(0.5, 0.2, 1500, 0.6); for (let i = 0; i < 5; i++) tone('sine', 380 + Math.random() * 420, 900 + Math.random() * 500, 0.07, 0.08, 0.05 + i * 0.06); },
  card() { hiss(0.12, 0.2, 700, 0.9); hiss(0.08, 0.12, 1600, 1, 0.07); }, soft() { tone('sine', 150, 80, 0.08, 0.14); }, scratch() { hiss(0.09, 0.13, 2300 + Math.random() * 1500, 1.6); hiss(0.05, 0.08, 5200, 1, 0.03); }, slide() { hiss(0.12, 0.07, 3400, 2); tone('sine', 1500, 1350, 0.06, 0.05, 0.02); }, clack() { for (let i = 0; i < 4; i++) { tone('triangle', 1250 - i * 90, 900, 0.05, 0.2 / (i + 1), i * (0.13 - i * 0.022)); hiss(0.03, 0.18 / (i + 1), 2600, 1.4, i * (0.13 - i * 0.022)); } },
  pat() { tone('sine', 260, 120, 0.07, 0.22); hiss(0.05, 0.1, 1200, 1); }, yawn() { if (ac && on.s) voice('doi1', 0.86, 0.3); },
};
function synth(size, mood) { // dự phòng khi chưa tải được bản thu
  if (!ac || !on.s) return; const T = ac.currentTime, base = 760 * Math.pow(0.885, size) * (0.94 + Math.random() * 0.12), dur = 0.24 + size * 0.032, o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), v = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 0.8, T); o.frequency.linearRampToValueAtTime(base * (1.2 + mood * 0.2), T + dur * 0.35); o.frequency.exponentialRampToValueAtTime(base * (0.72 + mood * 0.3), T + dur);
  const k = Math.pow(0.95, size); a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 7; a.frequency.setValueAtTime(500 * k, T); a.frequency.linearRampToValueAtTime(1150 * k, T + dur * 0.4); a.frequency.linearRampToValueAtTime(560 * k, T + dur); b.frequency.setValueAtTime(2500 * k, T); b.frequency.linearRampToValueAtTime(1900 * k, T + dur * 0.5); b.frequency.linearRampToValueAtTime(1000 * k, T + dur);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(0.5, T + 0.05); g.gain.setValueAtTime(0.5, T + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.001, T + dur); v.gain.value = 0.8; o.connect(a); o.connect(b); a.connect(g); b.connect(v); v.connect(g); g.connect(sfx); o.start(T); o.stop(T + dur + 0.02);
}
let pT; export function purr() { purring(0.8); clearTimeout(pT); pT = setTimeout(() => purring(0), 1300); }
export const snd = {
  drop() { tone('sine', 520, 260, 0.1, 0.22); hiss(0.05, 0.12, 2600); },
  plop(v) { tone('sine', 190, 85, 0.09, Math.min(0.24, v)); },
  merge(t, combo) { const n = 60 + PENTA[Math.min(12, combo - 1)] - t * 0.5; tone('sine', f(n) * 0.6, f(n + 12), 0.13, 0.36); tone('triangle', f(n + 12), f(n + 12), 0.3, 0.2, 0.05); if (combo > 2) tone('triangle', f(n + 19), f(n + 19), 0.32, 0.12, 0.1); if (t > 5) tone('sine', 130, 48, 0.4, 0.5); if (Math.random() < 0.2 + t * 0.08) meow(t, combo > 3 ? 1 : 0); else if (combo > 1 && combo % 3 === 0) brr(0.8); },
  bang() { for (let i = 0; i < 9; i++) tone('triangle', f(60 + PENTA[i]), f(60 + PENTA[i]), 0.6, 0.22, i * 0.05); tone('sine', 160, 28, 1.1, 0.9); hiss(0.9, 0.35, 900, 0.5); },
  fish() { tone('triangle', 1250, 1700, 0.09, 0.16); tone('triangle', 1700, 2200, 0.12, 0.13, 0.06); },
  link(n) { const q = f(64 + PENTA[Math.min(12, n - 1)]); tone('triangle', q, q, 0.16, 0.2); tone('sine', q * 2, q * 2, 0.1, 0.07, 0.01); },
  hop() { tone('sine', 300, 620, 0.1, 0.16); },
  ice() { hiss(0.14, 0.3, 5200, 2); [26, 31, 36].forEach((n, i) => tone('sine', f(60 + n), f(60 + n), 0.22, 0.09, i * 0.04)); },
  ring() { for (let i = 0; i < 8; i++) tone('square', i % 2 ? 1900 : 1500, i % 2 ? 1900 : 1500, 0.05, 0.07, i * 0.055); },
  warp() { tone('sine', 300, 1300, 0.22, 0.14); tone('sine', 1300, 500, 0.2, 0.08, 0.12); },
  roar() { tone('sawtooth', 190, 80, 0.4, 0.22); hiss(0.3, 0.2, 500, 1); },
  tap() { tone('sine', 640, 820, 0.05, 0.16); },
  buy() { [0, 4, 7, 12].forEach((n, i) => tone('triangle', f(67 + n), f(67 + n), 0.25, 0.2, i * 0.07)); },
  no() { tone('square', 180, 130, 0.14, 0.07); },
  hit() { [0, 4, 7, 12, 16].forEach((n, i) => tone('triangle', f(64 + n), f(64 + n), 0.4, 0.22, i * 0.075)); },
  win() { [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => tone('triangle', f(62 + n), f(62 + n), 0.5, 0.24, i * 0.11)); },
  lose() { [7, 4, 0, -5].forEach((n, i) => tone('triangle', f(60 + n), f(60 + n - 1), 0.45, 0.22, i * 0.17)); },
  life() { meow(4, 1); tone('sawtooth', 300, 90, 0.35, 0.12); },
  shake() { for (let i = 0; i < 4; i++) hiss(0.07, 0.3, 700 + i * 160, 1, i * 0.06); },
  bark() { for (const d of [0, 0.2]) { tone('sawtooth', 330, 120, 0.12, 0.4, d); hiss(0.08, 0.3, 900, 2, d); } },
  vac() { hiss(1.9, 0.26, 1100, 2); tone('sawtooth', 90, 140, 1.8, 0.06); },
  crack() { hiss(0.12, 0.4, 3200, 1); tone('sine', 700, 200, 0.12, 0.2); },
  warn() { tone('sine', 420, 400, 0.12, 0.13); },
  pick() { tone('triangle', f(72), f(72), 0.2, 0.2); tone('triangle', f(79), f(79), 0.35, 0.2, 0.08); },
  key() { const n = 60 + PENTA[Math.floor(Math.random() * 9)]; tone('triangle', f(n), f(n), 0.55, 0.16); tone('sine', f(n + 12), f(n + 12), 0.3, 0.05); },
  star() { [12, 16, 19, 24].forEach((n, i) => tone('sine', f(64 + n), f(64 + n), 0.5, 0.16, i * 0.09)); },
};
// nhạc nền: 4 hợp âm, giai điệu ngũ cung ngẫu nhiên, trống nhẹ
const CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [55, 59, 60, 64]];
function sched() {
  if (!ac || ac.state !== 'running') return; const beat = 0.36; if (nextT < ac.currentTime - 1) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.4) {
    const st = bar % 8, ch = CH[(bar >> 3) % CH.length], t = nextT - ac.currentTime; if (on.m) {
      if (st === 0) ch.forEach((n, i) => tone('triangle', f(n), f(n), beat * 7.4, 0.2, t + i * 0.02, mus)); if (st === 0 || st === 5) tone('sine', f(ch[0] - 12), f(ch[0] - 12), 0.8, 0.5, t, mus);
      if (st === 0 || st === 3) tone('sine', 120, 42, 0.2, 0.5, t, mus); if (st === 4) hiss(0.12, 0.16, 1800, 0.7, t, 'bandpass', mus); if (st % 2) hiss(0.035, 0.07, 7000, 1, t, 'highpass', mus);
      if (Math.random() < (st % 2 ? 0.28 : 0.46)) { const n = 72 + PENTA[Math.floor(Math.random() * 7)]; tone('sine', f(n), f(n), 0.7, 0.2, t + (Math.random() * 0.015), mus); }
    } bar++; nextT += st % 2 ? beat * 0.9 : beat * 1.1;
  }
}
