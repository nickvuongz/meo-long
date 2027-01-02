// Một chuyến chơi: vật lý, ghép mèo, tính điểm, ải, khắc tinh. Không đụng tới giao diện.
import { RAD, PTS, BANG, PERKS, PERK, BREED, BOX, BOSSES, BACS, DEFAULT_TEAM, abVal } from './data.js';

export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const NV = 32; // số điểm trên viền mỗi bé
const DW = [0.3, 0.26, 0.2, 0.14, 0.1];
const G = 1900, DT = 1 / 120;
let uid = 1;

export const TARGET = [260, 430, 720, 1150, 1800, 2900, 4500, 7000, 11000, 17000, 26000, 40000];
export function targetFor(r, bac) {
  let t = r <= 12 ? TARGET[r - 1] : TARGET[11] * Math.pow(1.7, r - 12) * Math.pow(1.05, (r - 12) * (r - 13) / 2);
  for (let i = 0; i < bac; i++) t *= BACS[i].tg || 1;
  return Math.round(t / 10) * 10;
}

export class Run {
  constructor(o = {}) {
    this.mode = o.mode || 'trip'; // trip | zen | daily
    this.bac = o.bac || 1; this.boxId = o.box || 'carton'; this.L = o.L || null; this.box = o.geo || BOX[this.boxId]; this.bs = null; this.tl = 0;
    this.team = o.team || DEFAULT_TEAM; this.own = o.own || {}; this.decor = o.decor || {}; this.lv = o.lv || 1;
    this.rand = o.seed != null ? rng(o.seed) : Math.random;
    this.rq = o.seed != null ? rng(o.seed + 11) : Math.random; this.on = o.on || (() => {});
    const dc = id => this.decor[id] || 0, B = BACS.slice(0, this.bac), sum = k => B.reduce((a, b) => a + (b[k] || 0), 0);
    this.k = {
      pct: dc('tru') * 0.06, mult: 1 + dc('cay') * 0.2, x: 1, cwin: 1.3 + dc('tham') * 0.08, cstep: 0.25,
      drops: 22 + dc('bat') + sum('dr'), shake: 1, swap: 3, claw: 1, fish: dc('den') * 0.06, jump: 0,
      size: B.reduce((a, b) => a * (b.sz || 1), 1), mag: 0, see: 1, pair: 0, gold: 0.025, up: 0, flat: Array(11).fill(0),
    };
    this.bossEvery = B.reduce((a, b) => b.be || a, 3); this.bossFast = sum('bf'); this.offers = 3 + sum('of');
    if (this.box.f) this.box.f(this.k);
    this.endless = this.mode === 'zen' || this.mode === 'hanh'; this.px = this.box.W / 2; this.py = -40;
    this.lives = this.endless ? 1 : Math.max(1, 3 + Math.ceil(dc('lo') / 2) + sum('lf'));
    this.p = {}; this.cats = []; this.fx = [];
    this.round = 0; this.score = 0; this.total = 0; this.fish = 0; this.merges = 0; this.combo = 0; this.ct = 0; this.cmax = 0;
    this.maxT = 0; this.tc = Array(11).fill(0); this.free = dc('ke'); this.rerolls = 0; this.time = 0; this.dropN = 0; this.bangs = 0; this.bossN = 0;
    this.x = this.box.W / 2; this.cd = 0; this.acc = 0; this.state = 'play'; this.danger = 0; this.tilt = 0; this.won = false;
    this.q = []; this.last = 0; this.cur = this.roll(); this.fill();
    if (!this.endless && !this.L && this.rand() < dc('dan') * 0.2) { const id = this.offer(1)[0]; if (id) this.take(id); }
    if (o.perks) o.perks.forEach(id => this.take(id));
    this.next();
  }
  roll() {
    let t;
    const a = this.rq(), b = this.rq(), g = this.rq();
    if (this.k && a < this.k.pair) t = this.last;
    else { let u = b; t = 0; while (t < 4 && (u -= DW[t]) > 0) t++; t += this.k.up; }
    return { t, gold: g < this.k.gold ? 1 : 0 };
  }
  fill() { while (this.q.length < 3) this.q.push(this.roll()); }
  has(id) { return this.p[id] || 0; }
  take(id) {
    this.p[id] = (this.p[id] || 0) + 1; const p = PERK[id];
    if (p.f) p.f(this.k);
    if (id === 'mang') this.lives = Math.min(9, this.lives + 1);
    if (id === 'chinmang') this.lives = Math.min(9, this.lives + 3);
    if (id === 'kieng') this.resize();
  }
  offer(n = this.offers) {
    const lk = 1 + (this.decor.tranh || 0) * 0.12, boss = this.boss ? 1.9 : 1, late = 1 + this.round * 0.03;
    const w = [60, 30 * lk * boss, 11 * lk * boss * late, 3 * lk * boss * late];
    if (this.boss) w[0] = 20;
    const pool = PERKS.filter(p => p.lv <= this.lv && this.has(p.id) < p.m), out = [];
    while (out.length < n && pool.length) {
      const cnt = [0, 0, 0, 0]; pool.forEach(p => cnt[p.q]++);
      let s = 0; for (const p of pool) s += w[p.q] / cnt[p.q];
      let u = this.rand() * s, i = 0; while (i < pool.length - 1 && (u -= w[pool[i].q] / cnt[pool[i].q]) > 0) i++;
      out.push(pool.splice(i, 1)[0].id);
    }
    return out;
  }
  sizeK() { return this.k.size * (this.boss === 'dong' ? 1.06 : 1); }
  resize() { const s = this.sizeK(); for (const c of this.cats) if (c.k === 'cat') c.R = RAD[c.t] * s; }
  next() {
    this.cats = this.cats.filter(c => c.k === 'cat'); this.cats.forEach(c => { c.lk = null; });
    this.round++; this.score = 0; this.rm = 0; this.first = true; this.boss = null; this.bc = 0; this.wind = 0; this.combo = 0; this.ct = 0; this.idle = 0; this.usedShake = 0;
    if (this.endless) { this.target = Infinity; this.drops = Infinity; this.shake = 3; this.swap = 5; this.claw = this.mode === 'hanh' ? 2 : 3; }
    else {
      this.target = targetFor(this.round, this.bac); this.drops = this.k.drops; this.shake = this.k.shake; this.swap = this.k.swap; this.claw = this.k.claw;
      if (this.round % this.bossEvery === 0) { let b; do b = BOSSES[Math.floor(this.rand() * BOSSES.length)].id; while (b === this.lastBoss); this.boss = this.lastBoss = b; }
      for (let i = 0; i < 3 * this.has('hopsua'); i++) { const s = this.cats.filter(c => c.t < 9 && !c.up).sort((a, b) => a.t - b.t)[0]; if (s) { s.up = 1; this.grow(s); } }
      this.cats.forEach(c => { c.up = 0; });
    }
    this.resize(); this.state = 'play'; this.cd = 0.25; this.on('round', { r: this.round, boss: this.boss });
  }
  mk(t, x, y, o = {}) {
    const R = RAD[t] * this.sizeK();
    return { id: uid++, k: 'cat', t, x, y, vx: 0, vy: 0, r: R, R, age: 0, over: 0, gold: 0, happy: 0, still: 0, sq: 1, c: new Float32Array(NV).fill(R), v: new Float32Array(NV), seed: this.rand(), ...o };
  }
  grow(c) { c.t++; c.R = RAD[c.t] * this.sizeK(); c.happy = 1; this.maxT = Math.max(this.maxT, c.t); this.on('grow', c); }
  aim() {
    const r = RAD[this.cur.t] * this.sizeK(), W = this.box.W; let x = this.x;
    if (this.boss === 'laser') x += Math.sin(this.time * 2.1) * 70;
    return Math.max(r + 1, Math.min(W - r - 1, x));
  }
  orbit(r) { const b = this.box, dx = this.px - b.W / 2, dy = this.py - b.H / 2, d = Math.hypot(dx, dy) || 1, R = b.pl[0] + 9 + r; return [b.W / 2 + dx / d * R, b.H / 2 + dy / d * R, dx / d, dy / d]; } // vị trí thả quanh hành tinh
  drop() {
    if (this.state !== 'play' || this.cd > 0 || this.drops <= 0) return false;
    const c = this.mk(this.cur.t, this.aim(), 0, { gold: this.cur.gold, vy: 260 }); c.y = -34 - c.R;
    if (this.box.pl) { const [x, y, ux, uy] = this.orbit(c.R); c.x = x; c.y = y; c.vx = -ux * 260; c.vy = -uy * 260; }
    this.cats.push(c); this.last = this.cur.t; this.drops--; this.dropN++; this.cd = 0.42; this.idle = 0;
    this.cur = this.q.shift(); this.fill(); this.on('drop', c); this.bossTick(); return true;
  }
  bossTick() {
    if (!this.boss) return; this.bc++; const f = this.bossFast ? 1 : 0;
    if (this.boss === 'dua' && this.bc % (6 - f) === 0) { this.cats.push(this.mk(1, 40 + this.rand() * (this.box.W - 80), -70, { k: 'cuc', R: 24, r: 24, hp: 2, c: null })); this.on('boss', 'dua'); }
    if (this.boss === 'hut' && this.bc % (6 - f) === 0) { this.wind = 2; this.wd = this.rand() < 0.5 ? -1 : 1; this.on('boss', 'hut'); }
    if (this.boss === 'cho' && this.bc % (5 - f) === 0) { for (const c of this.cats) { c.vy -= 320 + this.rand() * 260; c.vx += (this.rand() - 0.5) * 420; } this.on('boss', 'cho'); }
    if (this.boss === 'tuyet' && this.bc % (5 - f) === 0) this.lockSome('bang', 1, 1);
    if (this.boss === 'roi' && this.bc % (6 - f) === 0) this.lockSome('len', 2, 1);
  }
  // khóa bé trong băng hoặc len: ghép ngay cạnh để gỡ
  lockSome(lk, n, ln) { const a = this.cats.filter(c => c.k === 'cat' && !c.lk && c.age > 0.6).sort(() => this.rand() - 0.5).slice(0, n); for (const c of a) { c.lk = lk; c.ln = ln; this.on('lock', c); } return a.length; }
  count() { /* màn Phiêu lưu đếm mục tiêu ở đây */ }
  hitNear(x, y, R) {
    for (const c of this.cats.slice()) {
      if (c.dead || (c.k === 'cat' && !c.lk) || Math.hypot(c.x - x, c.y - y) >= c.r + R + (c.fix ? 44 : 26)) continue;
      if (c.k === 'cat') { if (--c.ln <= 0) { const s = c.lk; c.lk = null; this.on('free', { c, s }); this.count(s, 1); } else this.on('chip', c); continue; }
      if (--c.hp > 0) { this.on('chip', c); continue; }
      this.rmv(c); this.on('crack', c); this.count(c.s || 'dua', 1); if (c.v != null) this.cats.push(this.mk(c.v, c.x, c.y, { age: 0.2, r: RAD[c.v] * 0.5, vy: -140 }));
    }
  }
  doShake() {
    if (this.shake <= 0 || this.state !== 'play') return false;
    this.shake--; this.usedShake++; this.rm += 0.8 * this.has('tim');
    for (const c of this.cats) { c.vy -= 380 + this.rand() * 300; c.vx += (this.rand() - 0.5) * 760; } this.on('shake'); return true;
  }
  doSwap() { if (this.swap <= 0 || this.state !== 'play') return false; this.swap--; const n = this.q[0]; this.q[0] = this.cur; this.cur = n; this.on('swap'); return true; }
  doClaw(x, y) {
    if (this.claw <= 0) return false; let b = null, bd = 1e9;
    for (const c of this.cats) { const d = Math.hypot(c.x - x, c.y - y) - c.r; if (d < bd) { bd = d; b = c; } }
    if (!b || bd > 14) return false; this.claw--; this.rmv(b); this.on('claw', b); return true;
  }
  rmv(c) { const i = this.cats.indexOf(c); if (i >= 0) this.cats.splice(i, 1); c.dead = 1; }
  near(c, f, d) { return this.cats.filter(o => o !== c && o.k === 'cat' && !o.dead && f(o) && Math.hypot(o.x - c.x, o.y - c.y) < c.R + o.R + d).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)); }
  wave(c, f) { for (const o of this.cats) if (o !== c) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1, q = Math.max(0, 1 - (d - c.R) / 190) * f; o.vx += dx / d * q; o.vy += dy / d * q - q * 0.25; } this.on('wave', c); }
  gainFish(n) { const v = n * (1 + this.k.fish) * (1 + (this.bac - 1) * 0.07); this.fish += v; return v; }
  multNow() {
    const k = this.k; let m = k.mult + this.rm;
    if (this.has('dong')) m += 0.06 * this.has('dong') * this.cats.length;
    if (this.has('kim')) m += 0.25 * this.has('kim') * (1 + this.cats.reduce((a, c) => c.k === 'cat' ? Math.max(a, c.t) : a, 0));
    if (this.has('chinmang')) m += 0.3 * this.lives;
    return m * k.x;
  }
  award(base, x) { const cm = this.boss === 'thuy' ? 1 : 1 + (this.combo - 1) * this.k.cstep; const p = Math.max(1, Math.round(base * (1 + this.k.pct) * this.multNow() * cm * x)); this.score += p; this.total += p; return p; }
  merge(a, b) {
    const k = this.k, t = a.t, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    this.rmv(a); this.rmv(b); this.merges++; this.idle = 0;
    this.combo = this.boss === 'thuy' ? 1 : this.ct > 0 ? this.combo + 1 : 1; this.ct = k.cwin; this.cmax = Math.max(this.cmax, this.combo);
    if (this.has('lo') && this.merges % 12 === 0) k.mult += 0.3 * this.has('lo');
    let x = 1; const gold = a.gold + b.gold;
    if (gold) { x *= 2 * gold; const f = this.gainFish(2 * gold); this.on('fish', { x: mx, y: my, n: f, gold: 1 }); }
    if (this.first) { this.first = false; if (this.has('gio')) x *= 8 * this.has('gio'); }
    if (this.has('bacthay') && this.combo >= 4) x *= 1 + this.has('bacthay');
    if (this.has('trang') && this.merges % 9 === 0) x *= 9;
    if (this.has('hopbi')) x *= this.rand() < 0.5 ? 3 : 0.5;
    if (t === 10) {
      this.bangs++; const p = this.award(BANG, x); this.wave({ x: mx, y: my, R: a.R }, 900); this.on('bang', { x: mx, y: my, pts: p, combo: this.combo }); return;
    }
    const br = BREED[this.team[t]], star = this.own[br.id] || 1, ab = br.ab && t < 10 ? br.ab[0] : null, v = ab ? abVal(br, star) : 0, hit = ab && this.rand() * 100 < v;
    let nt = t + 1, jump = this.rand() * 100 < k.jump || (ab === 'jump' && hit);
    if (jump && nt < 10) nt++;
    if (ab === 'pts' || ab === 'push') x *= 1 + v / 100;
    if (ab === 'xm') x *= v;
    if (this.has('chan') && (nt + 1) % 2 === 0) x *= Math.pow(1.7, this.has('chan'));
    if (this.has('le') && (nt + 1) % 2 === 1) x *= Math.pow(1.7, this.has('le'));
    if (this.has('vua') && nt >= 7) x *= 3 * this.has('vua');
    if (this.has('sieu') && nt >= 4) x *= 1.4;
    const n = this.mk(nt, mx, my, { vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, happy: 1, age: 0.6 });
    n.r = Math.max(a.r * 1.02, n.R * 0.74); n.from = [a.x - mx, a.y - my, a.r, b.x - mx, b.y - my, b.r];
    this.cats.push(n); this.maxT = Math.max(this.maxT, nt); this.tc[nt]++;
    const pts = this.award(PTS[nt] + k.flat[nt], x);
    this.on('merge', { x: mx, y: my, t: nt, pts, combo: this.combo, c: n, jump, gold });
    this.hitNear(mx, my, n.R);
    if (ab) this.ability(ab, v, hit, n, br, t);
    if (nt === 10) { const b2 = BREED[this.team[10]]; if (b2.ab) { const v2 = abVal(b2, this.own[b2.id] || 1); this.ability(b2.ab[0], v2, this.rand() * 100 < v2, n, b2, 10); } }
    if (this.has('sieu') && nt >= 4) this.wave(n, 240);
    if (this.has('doibung') && nt >= 3) { const e = this.near(n, o => o.t === 0, 130)[0]; if (e) this.eat(n, e, 60); }
    if (this.has('sinh') && this.rand() < 0.1 * this.has('sinh')) this.cats.push(this.mk(t, mx + (this.rand() - 0.5) * 10, my - n.R * 0.6, { age: 0.3, r: 6 }));
  }
  eat(n, e, base) { this.rmv(e); this.on('eat', { x: e.x, y: e.y, to: n, c: e, pts: this.award(base, 1) }); }
  ability(ab, v, hit, n, br, t) {
    const say = s => this.on('say', { x: n.x, y: n.y, s });
    if (ab === 'drop' && hit) { this.drops++; say('+1 lượt'); }
    if (ab === 'dropn') { this.drops += Math.floor(v); say(`+${Math.floor(v)} lượt`); }
    if (ab === 'fish' && hit) this.on('fish', { x: n.x, y: n.y, n: this.gainFish(br.ab[3]) });
    if (ab === 'fishn') this.on('fish', { x: n.x, y: n.y, n: this.gainFish(Math.floor(v)) });
    if (ab === 'grow') { this.k.mult += v; if (v >= 0.1) say('Hệ số tăng'); }
    if (ab === 'rmult') this.rm += v;
    if (ab === 'time') this.ct += v;
    if (ab === 'push') this.wave(n, 260);
    if (ab === 'eat') this.near(n, o => o.t <= (t >= 9 ? 3 : 1), t >= 9 ? 260 : 90).slice(0, Math.floor(v)).forEach(e => this.eat(n, e, PTS[e.t + 1] * 2));
    if (ab === 'lick' && hit) { const o = this.near(n, o => o.t < n.t && o.t < 9, 70)[0]; if (o) this.grow(o); }
    if (ab === 'shake' && hit) { this.shake++; say('+1 Lắc hộp'); }
    if (ab === 'claw' && hit) { this.claw++; say('+1 Nhấc gáy'); }
    if (ab === 'gold' && hit) { n.gold = 1; say('Bé vàng!'); }
    if (ab === 'cut' && this.target < Infinity) { this.target = Math.max(10, Math.round(this.target * (1 - v / 100))); say(`Mục tiêu -${Math.round(v)}%`); }
    if (ab === 'heart' && hit && !this.endless && !this.L) { this.lives = Math.min(9, this.lives + 1); say('+1 mạng'); }
  }
  wall(c) {
    const b = this.box, W = b.W, H = b.H, r = c.r;
    if (b.pl) { const dx = c.x - W / 2, dy = c.y - H / 2, d = Math.hypot(dx, dy) || 1, m = b.pl[1] + r; if (d < m) { c.x = W / 2 + dx / d * m; c.y = H / 2 + dy / d * m; } return; }
    if (b.pegs) for (const [px, py, pr] of b.pegs) { const dx = c.x - px, dy = c.y - py, d = Math.hypot(dx, dy) || 1, m = pr + r; if (d < m) { c.x = px + dx / d * m; c.y = py + dy / d * m; c.tch = 1; } }
    if (this.bs) for (const k of this.bs) { const ex = k.x2 - k.x1, ey = k.y2 - k.y1, t = Math.max(0, Math.min(1, ((c.x - k.x1) * ex + (c.y - k.y1) * ey) / (ex * ex + ey * ey))), dx = c.x - k.x1 - ex * t, dy = c.y - k.y1 - ey * t, d = Math.hypot(dx, dy) || 1, m = k.r + r; if (d < m) { c.x += dx / d * (m - d); c.y += dy / d * (m - d); c.tch = 1; } }
    if (c.x < r) c.x = r; else if (c.x > W - r) c.x = W - r;
    if (b.bowl) { const q = W / 2, cy = H - q; if (c.y > cy) { const dx = c.x - q, dy = c.y - cy, d = Math.hypot(dx, dy), m = q - r; if (d > m && d > 0) { c.x = q + dx / d * m; c.y = cy + dy / d * m; } } }
    else if (c.y > H - r) c.y = H - r;
    if (b.slant) {
      const L = Math.hypot(H, b.slant), nx = H / L, ny = -b.slant / L; let d = c.x * nx + c.y * ny;
      if (d < r) { c.x += (r - d) * nx; c.y += (r - d) * ny; }
      d = (W - c.x) * nx + c.y * ny; if (d < r) { c.x -= (r - d) * nx; c.y += (r - d) * ny; }
      if (c.y > H - r) c.y = H - r;
    }
  }
  // các mặt phẳng tường gần bé c, dùng để nắn viền
  planes(c) {
    const b = this.box; if (b.pl) { const dx = b.W / 2 - c.x, dy = b.H / 2 - c.y; return [[Math.atan2(dy, dx), Math.hypot(dx, dy) - b.pl[1]]]; }
    const o = [[Math.PI, c.x], [0, b.W - c.x]];
    if (b.pegs) for (const [px, py, pr] of b.pegs) { const dx = px - c.x, dy = py - c.y; o.push([Math.atan2(dy, dx), Math.hypot(dx, dy) - pr]); }
    if (this.bs) for (const k of this.bs) { const ex = k.x2 - k.x1, ey = k.y2 - k.y1, t = Math.max(0, Math.min(1, ((c.x - k.x1) * ex + (c.y - k.y1) * ey) / (ex * ex + ey * ey))), dx = k.x1 + ex * t - c.x, dy = k.y1 + ey * t - c.y; o.push([Math.atan2(dy, dx), Math.hypot(dx, dy) - k.r]); }
    if (b.bowl) { const q = b.W / 2, cy = b.H - q; const dx = c.x - q, dy = c.y - cy; if (c.y > cy - c.r) for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI; o.push([a, q - dx * Math.cos(a) - dy * Math.sin(a)]); } }
    else o.push([Math.PI / 2, b.H - c.y]);
    if (b.slant) { const L = Math.hypot(b.H, b.slant), nx = b.H / L, ny = -b.slant / L; o.push([Math.atan2(-ny, -nx), c.x * nx + c.y * ny], [Math.atan2(-ny, nx), (b.W - c.x) * nx + c.y * ny]); }
    return o;
  }
  phys() {
    const cs = this.cats, n = cs.length, tub = this.boss === 'tam', g = G * (this.box.g || 1) * (tub ? 0.3 : 1);
    const bx = this.box, sway = bx.tilt || (this.boss === 'song' ? [0.2, 5.5] : null), blow = bx.wind || (this.boss === 'giolua' ? [520, 6] : null), W6 = 6.2832;
    this.tl = sway ? Math.sin(this.time * W6 / sway[1]) * sway[0] * Math.min(1, this.time / 2) : 0; this.bl = blow ? Math.max(-1, Math.min(1, 1.7 * Math.sin(this.time * W6 / blow[1]))) : 0;
    const wx = (this.wind > 0 ? this.wd * 1500 : 0) + (blow ? this.bl * blow[0] : 0) + g * Math.sin(this.tl), damp = tub ? 0.982 : 0.996, pl = bx.pl, belt = bx.belt ? bx.belt[0] * (bx.belt[1] && Math.sin(this.time * W6 / bx.belt[1]) < 0 ? -1 : 1) : 0; this.bv = belt;
    if (bx.bars) this.bs = bx.bars.map(k => { if (!k.mv) return k; const s = Math.sin(this.time * W6 / k.mv[2] + (k.mv[3] || 0)), a = k.mv[0] * s, b = k.mv[1] * s; return { ...k, x1: k.x1 + a, x2: k.x2 + a, y1: k.y1 + b, y2: k.y2 + b }; });
    for (const c of cs) {
      c.age += DT; if (c.r < c.R) c.r = Math.min(c.R, c.r + c.R * DT * 2.6); else if (c.r > c.R) c.r = Math.max(c.R, c.r - 20 * DT);
      if (c.fix) { c.px = c.x; c.py = c.y; c.vx = c.vy = 0; c.tch = 0; continue; }
      let ay = g, ax = wx, dp = damp;
      if (pl) { const dx = bx.W / 2 - c.x, dy = bx.H / 2 - c.y, d = Math.hypot(dx, dy) || 1; ax = g * 0.62 * dx / d; ay = g * 0.62 * dy / d; dp = 0.993; }
      if (bx.water) { const s = Math.max(0, Math.min(1, (c.y + c.r - bx.water) / (2 * c.r))); ay -= g * 1.22 * s; if (s > 0) dp = 1 - 0.022 * s; }
      c.vy += ay * DT; c.vx += ax * DT; c.vx *= dp; c.vy *= dp; c.px = c.x; c.py = c.y; c.x += c.vx * DT; c.y += c.vy * DT; c.tch = 0;
      if (belt && c.y > bx.H - c.r - 3) c.x += belt * DT;
      if (bx.por) { c.tp = (c.tp || 0) - DT; if (c.tp <= 0) { const p = bx.por; for (let i = 0; i < 4; i += 2) if (Math.hypot(c.x - p[i], c.y - p[i + 1]) < 20) { const j = 2 - i; this.on('port', { x: p[i], y: p[i + 1], x2: p[j], y2: p[j + 1], c }); c.x = c.px = p[j]; c.y = c.py = p[j + 1]; c.tp = 1.1; break; } } }
    }
    if (this.k.mag) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = cs[i], b = cs[j]; if (a.t !== b.t || a.k !== 'cat' || b.k !== 'cat' || a.lk || b.lk) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), gap = d - a.r - b.r; if (gap < 120) { const f = 420 * this.k.mag * DT / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; a.x += dx * f * DT; b.x -= dx * f * DT; } }
    let pair = null;
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < n; i++) {
        const a = cs[i], wa = a.fix ? 0 : 1 / (a.r * a.r);
        for (let j = i + 1; j < n; j++) {
          const b = cs[j], s = a.r + b.r, dx = b.x - a.x; if (dx > s || dx < -s) continue; const dy = b.y - a.y; if (dy > s || dy < -s) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= s * s) continue;
          let d = Math.sqrt(d2) || 0.01; const wb = b.fix ? 0 : 1 / (b.r * b.r); if (!wa && !wb) continue; const q = (s - d) / d * 0.85 / (wa + wb);
          a.x -= dx * q * wa; a.y -= dy * q * wa; b.x += dx * q * wb; b.y += dy * q * wb; a.tch = b.tch = 1;
          if (it === 0 && a.t === b.t && a.k === 'cat' && b.k === 'cat' && !a.lk && !b.lk && a.age > 0.12 && b.age > 0.12 && (!pair || a.t < pair[0].t)) pair = [a, b];
        }
      }
      for (const c of cs) if (!c.fix) this.wall(c);
    }
    for (const c of cs) {
      if (c.fix) continue;
      let vx = (c.x - c.px) / DT, vy = (c.y - c.py) / DT; const s = Math.hypot(vx, vy); if (s > 1500) { vx *= 1500 / s; vy *= 1500 / s; }
      const f = c.tch || c.y > this.box.H - c.r - 1 ? (s < 14 ? 0.9 : 0.985) : 1; c.vx = vx * f; c.vy = vy * f;
      c.still = s < 16 ? c.still + DT : 0;
      const up = (pl ? Math.hypot(c.x - bx.W / 2, c.y - bx.H / 2) + c.r * 0.5 > pl[0] : c.y - c.r * 0.5 < 0) && c.age > (pl ? 2 : 1.3) && c.k === 'cat'; c.over = up ? c.over + DT : Math.max(0, c.over - DT * 3);
    }
    if (pair && this.state !== 'over') this.merge(pair[0], pair[1]);
  }
  update(dt) {
    if (this.state === 'pick' || this.state === 'over') return;
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= DT) { this.acc -= DT; this.tick(); if (this.state === 'pick' || this.state === 'over') break; }
  }
  tick() {
    this.time += DT; this.cd -= DT; this.wind -= DT; this.idle += DT;
    if (this.ct > 0 && (this.ct -= DT) <= 0) { if (this.combo > 1) this.on('comboEnd', this.combo); this.combo = 0; }
    this.phys();
    let d = 0; for (const c of this.cats) d = Math.max(d, c.over); this.danger = Math.min(1, d / 2.6);
    if (this.state === 'play') {
      if (this.score >= this.target) { this.state = 'clear'; this.wait = 1; this.on('hit'); }
      else if (d > 2.6) this.lose('over');
      else if (this.drops <= 0 && this.idle > 1.5 && this.ct <= 0) this.lose('drops');
    } else if (this.state === 'clear') { if (this.ct <= 0 || this.idle > 1) this.wait -= DT; if (this.wait <= 0) this.clear(); }
  }
  lose(why) {
    this.lives--; if (this.has('muoi')) this.k.mult += 2 * this.has('muoi');
    if (this.lives <= 0) { this.state = 'over'; this.on('over', why); return; }
    const out = [];
    if (why === 'over') {
      const s = this.cats.slice().sort((a, b) => (a.y - a.r) - (b.y - b.r)); const lim = this.box.H * 0.34;
      s.forEach((c, i) => { if (i < 5 || c.y - c.r < lim) out.push(c); }); out.forEach(c => this.rmv(c));
    } else { this.drops += 10; this.idle = 0; }
    this.on('life', { why, out });
  }
  clear() {
    this.state = 'pick'; const left = Math.max(0, this.drops);
    if (this.has('khoe')) this.k.mult += 0.08 * left * this.has('khoe');
    let base = 6 + this.round * 1.6 + (this.boss ? 14 : 0) + Math.min(12, left) * 0.8 + (this.decor.be || 0) * 2;
    if (this.has('heo')) { const h = Math.floor(this.fish / 10); base += 4; this.k.mult += h * 0.02; }
    const f = this.gainFish(base);
    if (this.boss) { this.bossN++; if (this.has('hatgiong')) this.k.x *= 1.3; }
    let win = false; if (this.round === 12 && !this.won) { this.won = win = true; this.fish += 90 * (1 + (this.bac - 1) * 0.25); }
    this.on('cleared', { left, fish: f, boss: this.boss, win });
  }
  xp() { return Math.round((this.round - (this.state === 'over' ? 1 : 0)) * 9 + this.bossN * 12 + (this.won ? 60 : 0) + this.merges * 0.12); }
  save() {
    const o = {}; for (const k of ['mode', 'bac', 'boxId', 'team', 'own', 'decor', 'lv', 'k', 'bossEvery', 'bossFast', 'offers', 'lives', 'p', 'round', 'score', 'total', 'fish', 'merges', 'combo', 'cmax', 'maxT', 'tc', 'free', 'rerolls', 'time', 'dropN', 'bangs', 'bossN', 'x', 'state', 'won', 'q', 'last', 'cur', 'rm', 'first', 'boss', 'lastBoss', 'bc', 'usedShake', 'shake', 'swap', 'claw', 'cards']) o[k] = this[k];
    o.target = this.target === Infinity ? -1 : this.target; o.drops = this.drops === Infinity ? -1 : this.drops;
    o.cats = this.cats.map(c => [c.k === 'cuc' ? -1 : c.t, Math.round(c.x), Math.round(c.y), c.gold, c.hp || 0, c.lk || 0, c.ln || 0]);
    return o;
  }
  static load(o, on) {
    const r = new Run({ mode: o.mode, bac: o.bac, box: o.boxId }); Object.assign(r, o); r.box = BOX[o.boxId]; r.on = on || (() => {});
    if (o.target < 0) r.target = Infinity; if (o.drops < 0) r.drops = Infinity;
    r.cats = o.cats.map(([t, x, y, gold, hp, lk, ln]) => t < 0 ? r.mk(1, x, y, { k: 'cuc', R: 24, r: 24, hp, c: null, age: 2 }) : r.mk(t, x, y, { gold, age: 2, ...(lk ? { lk, ln } : {}) }));
    if (r.state === 'clear') r.wait = 0.5; r.wind = 0; r.ct = 0; r.idle = 0; r.cd = 0; r.acc = 0; r.danger = 0; return r;
  }
}
