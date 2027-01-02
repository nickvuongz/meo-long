// Luật của màn Phiêu lưu, Quán Cà Phê: mục tiêu, vật cản, trùm. Không đụng tới giao diện.
import { RAD } from './data.js';
import { Run, rng } from './run.js';
const DT = 1 / 120;

export class AdvRun extends Run {
  constructor(L, o = {}) {
    super({ ...o, mode: 'adv', L, geo: L.box, decor: {}, lv: 1 });
  }
  next() {
    const L = this.L, R = rng((L.seed || L.n || 1) * 97 + 5); this.round = 1; this.target = Infinity; this.lives = L.lives || 1; this.score = 0; this.rm = 0; this.first = true; this.boss = L.rule || null; this.bc = 0; this.wind = 0; this.idle = 0; this.usedShake = 0; this.used = 0;
    this.drops = L.seq ? L.seq.length : L.drops || Infinity; this.drops0 = this.drops; this.shake = L.shake ?? 1; this.swap = L.swap ?? 2; this.claw = L.claw ?? 1; this.tleft = L.time || 0; this.rain = L.rain || 0; this.rt = this.rain ? 2 : 0; this.rx = null; this.ink = 0; this.revived = 0;
    this.goals = L.g.map(g => ({ k: g[0], t: g[0] === 'make' ? g[1] : 0, s: g[0] === 'break' ? g[1] : '', n: L.cafe ? Infinity : g[0] === 'serve' ? g[1].length : g[g.length - 1], c: 0, list: g[0] === 'serve' ? g[1].slice() : null })); this.ord = []; this.served = 0; this.missed = 0; this.oT = 0;
    this.place(R); this.queue(); this.state = 'play'; this.cd = 0.25; this.on('round', { r: 1 });
  }
  roll() {
    const L = this.L; if (L && L.seq) { const t = L.seq[this.si = (this.si || 0)]; this.si++; return { t: t ?? 0, gold: 0 }; }
    const q = super.roll(), m = L && L.dm != null ? L.dm : 4; if (q.t > m) q.t = Math.floor(this.rq() * (m + 1)); return q;
  }
  // đặt vật cản: cuộn từ đáy lên, bong bóng treo giữa hộp
  place(R) {
    const L = this.L, b = this.box, lo = [], fx = []; for (const [k, n, a = 1, v = null] of L.pre || []) for (let i = 0; i < n; i++) {
      if (k === 'cat') lo.push(this.mk(a, 0, 0)); else if (k === 'bang' || k === 'len') lo.push(this.mk(v ?? 2, 0, 0, { lk: k, ln: a }));
      else (k === 'bong' ? fx : lo).push(this.mk(1, 0, 0, { k: 'cuc', s: k, hp: k === 'gio' ? 1 : a, hp0: a, v, c: null, R: { hop: 27, dua: 24, bong: 30, chuot: 17, gio: 22 }[k], r: { hop: 27, dua: 24, bong: 30, chuot: 17, gio: 22 }[k], ...(k === 'bong' ? { fix: 1 } : {}), ...(k === 'gio' ? { cnt: a, cnt0: a } : {}) }));
    }
    for (let i = lo.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [lo[i], lo[j]] = [lo[j], lo[i]]; }
    const sl = b.slant || (b.bowl ? 70 : 0); let x = sl + 20, y = b.H, h = 0; for (const c of lo) { if (x + c.R * 2 > b.W - sl * (y / b.H) - 12) { x = sl * (y / b.H) + 14 + R() * 24; y -= h + 2; h = 0; } c.x = x + c.R; c.y = y - c.R; x += c.R * 2 + 3 + R() * 10; h = Math.max(h, c.R * 2); c.age = 1; this.cats.push(c); }
    fx.forEach((c, i) => { const col = Math.min(fx.length, 4), rw = Math.floor(i / col), m = Math.min(col, fx.length - rw * col); c.x = b.W * (i % col + 1) / (m + 1) + (R() - 0.5) * 22; c.y = b.H * (0.62 + rw * 0.17) + (R() - 0.5) * 24; c.hx = c.x; c.hy = c.y; this.cats.push(c); });
  }
  queue() { const g = this.goals.find(g => g.k === 'serve'), L = this.L; while (g && this.ord.length < (L.vis || 1)) { let t; if (L.cafe) { const lv = this.served; const a = Math.min(7, 3 + Math.floor(lv / 5)), z = Math.max(2, a - 3); for (let i = 0; i < 4; i++) { t = z + Math.floor(this.rand() * (a - z + 1)); if (!this.ord.some(o => o.t === t)) break; } } else { if (!g.list.length) break; t = g.list.shift(); } const p = L.cafe ? Math.max(16, [0, 0, 24, 30, 38, 48, 62, 80][t] * Math.pow(0.975, this.served)) : 0; this.ord.push({ t, p, pm: p, b: Math.floor(this.rand() * 999), age: 0 }); } }
  count(s, n) { for (const g of this.goals) if ((g.k === 'break' && g.s === s) || (g.k === 'mouse' && s === 'chuot')) { g.c = Math.min(g.n, g.c + n); this.on('goal', g); } }
  award(base, x) { const p = super.award(base, x); for (const g of this.goals) if (g.k === 'score' || g.k === 'boss') { g.c = Math.min(g.n, g.c + p); if (g.k === 'boss') this.on('hurt', p); } return p; }
  merge(a, b) { super.merge(a, b); for (const g of this.goals) if (g.k === 'make' && a.t < 10 && a.t + 1 >= g.t && a.t < g.t) { g.c = Math.min(g.n, g.c + 1); this.on('goal', g); } }
  drop() {
    if (!super.drop()) return false; const L = this.L;
    for (const c of this.cats.slice()) if (c.s === 'gio' && --c.cnt <= 0) { c.cnt = c.cnt0; this.drops = Math.max(0, this.drops - 2); for (const o of this.cats) if (!o.fix) { o.vy -= 300 + this.rand() * 240; o.vx += (this.rand() - 0.5) * 380; } this.on('ring', c); }
    if (L.boss && ++this.bc % L.boss[1] === 0) this.attack(L.boss[0]); return true;
  }
  doShake() { const r = super.doShake(); if (r) this.used++; return r; }
  doClaw(x, y) { const r = super.doClaw(x, y); if (r) this.used++; return r; }
  attack(id) {
    const b = this.box, rx = () => 40 + this.rand() * (b.W - 80), add = (s, hp, R, v = null) => this.cats.push(this.mk(1, rx(), -70, { k: 'cuc', s, hp, hp0: hp, v, R, r: R, c: null }));
    if (id === 'chuot') add('hop', 1, 27, Math.floor(this.rand() * 3)); if (id === 'dua') add('dua', 2, 24); if (id === 'tuyet') this.lockSome('bang', 2, 1); if (id === 'may') this.lockSome('len', 2, 1);
    if (id === 'muc') { this.ink = 4.5; for (const c of this.cats) if (!c.fix) { c.vx += 460; c.vy -= 120; } }
    if (id === 'cho') for (const c of this.cats) if (!c.fix) { c.vy -= 340 + this.rand() * 260; c.vx += (this.rand() - 0.5) * 440; }
    if (id === 'qua') { this.wind = 1.6; this.wd = this.rand() < 0.5 ? -1 : 1; const c = this.cats.filter(c => c.k === 'cat' && !c.lk).sort((a, b) => a.y - b.y)[0]; if (c) { c.x = rx(); c.y = -60 - c.r; c.vx = c.vy = 0; c.age = 0; c.over = 0; } }
    if (id === 'ufo') for (const c of this.cats.filter(c => c.k === 'cat' && c.t > 1 && !c.lk).sort(() => this.rand() - 0.5).slice(0, 2)) { c.t--; c.R = RAD[c.t] * this.sizeK(); this.on('zap', c); }
    this.on('attack', id);
  }
  done() { const n = this.cats.filter(c => c.k === 'cat').length; for (const g of this.goals) if (g.k === 'clean') { this.left = n; g.c = this.idle > 0.6 && this.ct <= 0 && (n <= g.n - 2 || (this.drops <= 0 && this.idle > 1.6 && n <= g.n)) ? 1 : 0; } return this.goals.every(g => g.k === 'clean' ? g.c : g.k === 'hold' ? this.tleft <= 0 : g.c >= g.n); }
  tick() {
    this.time += DT; this.cd -= DT; this.wind -= DT; this.idle += DT; this.ink -= DT;
    if (this.ct > 0 && (this.ct -= DT) <= 0) { if (this.combo > 1) this.on('comboEnd', this.combo); this.combo = 0; }
    this.phys(); let d = 0; for (const c of this.cats) d = Math.max(d, c.over); this.danger = Math.min(1, d / 2.6);
    if (this.state === 'clear') { if ((this.wait -= DT) <= 0) { this.state = 'pick'; this.on('advwin', this.result()); } return; }
    if (this.state !== 'play') return; const L = this.L;
    for (const c of this.cats) if (c.s === 'chuot') { c.jt = (c.jt ?? 0.6 + this.rand() * 1.6) - DT; if (c.jt <= 0) { c.jt = 1.1 + this.rand() * 1.6; c.dir = this.rand() < 0.5 ? -1 : 1; c.vy -= 330 + this.rand() * 160; c.vx += c.dir * (150 + this.rand() * 170); } }
    if (this.tleft > 0) this.tleft -= DT;
    if (this.rain) { this.rt -= DT; if (this.rt < 0.9 && this.rx == null) { this.rx = 40 + this.rand() * (this.box.W - 80); this.rtier = this.rand() < 0.5 ? -1 : Math.floor(this.rand() * 4); } if (this.rt <= 0) { this.rt = this.rain * (0.85 + this.rand() * 0.3) * (0.55 + 0.75 * this.tleft / L.time); const c = this.rtier < 0 ? this.mk(1, this.rx, -60, { k: 'cuc', s: 'hop', hp: 1, hp0: 1, v: null, R: 27, r: 27, c: null, vy: 200 }) : this.mk(this.rtier, this.rx, -60, { vy: 200 }); this.cats.push(c); this.rx = null; this.on('rain', c); } }
    if (this.ord.length) {
      for (const o of this.ord.slice()) { o.age += DT; const c = o.age > 0.6 && this.cats.find(c => c.k === 'cat' && c.t === o.t && !c.lk && c.age > 0.75 && c.y > 0); if (c) { this.rmv(c); this.ord.splice(this.ord.indexOf(o), 1); this.served++; const g = this.goals.find(g => g.k === 'serve'); g.c++; const q = o.pm ? o.p / o.pm : 1; if (L.cafe) { const tip = Math.round((8 + o.t * 7) * (1 + q)); this.score += tip; this.total += tip; o.tip = tip; } this.on('serve', { c, o, q }); continue; }
        if (o.pm && (o.p -= DT) <= 0) { this.ord.splice(this.ord.indexOf(o), 1); this.missed++; this.lives--; this.on('miss', o); if (this.lives <= 0) return this.lose('miss'); } }
      if ((this.oT -= DT) <= 0 && this.ord.length < (L.vis || 1)) { this.oT = L.cafe ? 1.2 : 0.3; this.queue(); }
    } else this.queue();
    if (this.done()) { this.state = 'clear'; this.wait = 0.9; this.on('hit'); } else if (d > 2.6) this.lose('over'); else if (L.time && this.tleft <= 0) this.lose('time'); else if (this.drops <= 0 && this.idle > (this.box.g ? 3 : 2) && this.ct <= 0) this.lose('drops');
  }
  lose(why) { this.state = 'over'; this.why = why; this.on('advlose', why); }
  // chơi tiếp sau khi trượt: mỗi màn một lần
  revive() {
    this.revived = 1; this.state = 'play'; this.idle = 0; const w = this.why; if (w === 'drops') this.drops += 6; if (w === 'time') this.tleft = 15;
    const out = []; if (w === 'over') { const lim = this.box.H * 0.36; this.cats.slice().sort((a, b) => a.y - a.r - b.y + b.r).forEach((c, i) => { if (c.k === 'cat' && (i < 5 || c.y - c.r < lim)) out.push(c); }); out.forEach(c => this.rmv(c)); } for (const c of this.cats) c.over = 0; return out;
  }
  metric() { const L = this.L; return L.g[0][0] === 'clean' ? -(this.left ?? 99) : L.seq ? -this.used : L.g[0][0] === 'hold' ? this.score : L.time ? this.tleft : this.drops; }
  starsNow() { const m = this.metric(), L = this.L; return this.revived ? 1 : 1 + (m >= L.s2) + (m >= L.s3); }
  result() { return { stars: this.starsNow(), fish: this.fish, left: this.drops, t: this.time }; }
}
