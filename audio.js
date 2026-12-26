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
    nextT = ac.currentTime + 0.1; timer = setInterval(sched, 120);
  } catch (e) { ac = null; }
}
export function setAudio(s, m) { on = { s, m }; if (!ac) return; sfx.gain.setTargetAtTime(s ? 0.55 : 0, ac.currentTime, 0.05); mus.gain.setTargetAtTime(m ? 0.2 : 0, ac.currentTime, 0.3); }
export function pauseAudio(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
function tone(type, a, b, dur, vol, t = 0, dst = sfx) { if (!ac) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, T + dur); o.connect(g); g.connect(dst); o.start(T); o.stop(T + dur + 0.02); }
function hiss(dur, vol, freq, q = 1, t = 0, type = 'bandpass', dst = sfx) { if (!ac) return; const T = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = freq; b.Q.value = q; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0008, T + dur); s.connect(b); b.connect(g); g.connect(dst); s.start(T, Math.random() * 0.5); s.stop(T + dur); }
export function meow(size = 3, mood = 0) { // size 0..10: bé tí tới khổng lồ
  if (!ac || !on.s) return; const T = ac.currentTime, base = 760 * Math.pow(0.885, size) * (0.94 + Math.random() * 0.12), dur = 0.24 + size * 0.032, o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), v = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 0.8, T); o.frequency.linearRampToValueAtTime(base * (1.2 + mood * 0.2), T + dur * 0.35); o.frequency.exponentialRampToValueAtTime(base * (0.72 + mood * 0.3), T + dur);
  const k = Math.pow(0.95, size); a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 7; a.frequency.setValueAtTime(500 * k, T); a.frequency.linearRampToValueAtTime(1150 * k, T + dur * 0.4); a.frequency.linearRampToValueAtTime(560 * k, T + dur); b.frequency.setValueAtTime(2500 * k, T); b.frequency.linearRampToValueAtTime(1900 * k, T + dur * 0.5); b.frequency.linearRampToValueAtTime(1000 * k, T + dur);
  g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(0.5, T + 0.05); g.gain.setValueAtTime(0.5, T + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.001, T + dur); v.gain.value = 0.8; o.connect(a); o.connect(b); a.connect(g); b.connect(v); v.connect(g); g.connect(sfx); o.start(T); o.stop(T + dur + 0.02);
}
export function purr() { if (!ac || !on.s) return; const T = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = 190; l.frequency.value = 25; lg.gain.value = 0.55; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(0.7, T + 0.15); g.gain.linearRampToValueAtTime(0, T + 1.1); l.connect(lg); lg.connect(g.gain); s.connect(b); b.connect(g); g.connect(sfx); s.start(T); l.start(T); s.stop(T + 1.15); l.stop(T + 1.15); }
export const snd = {
  drop() { tone('sine', 520, 260, 0.1, 0.22); hiss(0.05, 0.12, 2600); },
  plop(v) { tone('sine', 190, 85, 0.09, Math.min(0.24, v)); },
  merge(t, combo) { const n = 60 + PENTA[Math.min(12, combo - 1)] - t * 0.5; tone('sine', f(n) * 0.6, f(n + 12), 0.13, 0.36); tone('triangle', f(n + 12), f(n + 12), 0.3, 0.2, 0.05); if (combo > 2) tone('triangle', f(n + 19), f(n + 19), 0.32, 0.12, 0.1); if (t > 5) tone('sine', 130, 48, 0.4, 0.5); if (t > 2 && Math.random() < 0.3 + t * 0.07) meow(t, combo > 3 ? 1 : 0); },
  bang() { for (let i = 0; i < 9; i++) tone('triangle', f(60 + PENTA[i]), f(60 + PENTA[i]), 0.6, 0.22, i * 0.05); tone('sine', 160, 28, 1.1, 0.9); hiss(0.9, 0.35, 900, 0.5); },
  fish() { tone('triangle', 1250, 1700, 0.09, 0.16); tone('triangle', 1700, 2200, 0.12, 0.13, 0.06); },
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
