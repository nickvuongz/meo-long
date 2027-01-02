// Giao diện, vòng lặp vẽ, lưu tiến trình
import * as D from './data.js';
import * as A from './art.js';
import { Run, rng } from './run.js';
import * as B from './art2.js';
import { Phieu, goalIcon } from './phieu.js';
import { goalText, BOSSID, WORLDS } from './levels.js';
import { Flock } from './home.js';
import { snd, meow, purr, unlock, setAudio, pauseAudio, pet as sfx } from './audio.js';

const $ = id => document.getElementById(id), ic = A.icon, TAU = Math.PI * 2, KEY = 'meolong.v1', RKEY = 'meolong.run.v1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = n => { n = Math.round(n); return n < 1e6 ? n.toLocaleString('vi-VN') : n < 1e9 ? (n / 1e6).toFixed(2).replace('.', ',') + ' Tr' : n < 1e12 ? (n / 1e9).toFixed(2).replace('.', ',') + ' Tỷ' : (n / 1e12).toFixed(2).replace('.', ',') + ' NghTỷ'; };
const dec = (n, k = 1) => n.toFixed(k).replace('.', ',').replace(/,0$/, '');
const FISH = n => `<span class="pr">${ic('fish')}${n}</span>`;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- tiến trình ----------
const fresh = () => ({
  v: 1, epoch: 0, rev: 0, sec: 0, fish: 60, xp: 0, lv: 1, own: Object.fromEntries([...D.DEFAULT_TEAM, ...D.NHA.map(b => b.id)].map(i => [i, 1])), team: D.START_TEAM.slice(), nha: 1, ten: {}, decor: {}, ach: {}, won: {}, box: 'carton', bac: 1,
  st: { merges: 0, runs: 0, wins: 0, combo: 0, maxT: 0, bang: 0, maxR: 0, zen: 0, best: 0, boss: 0, drops: 0, pet: 0, fish: 0 }, quests: [], strays: [], daily: 0, set: { s: 1, m: 1, v: 1, n: 0, g: 1, b: 1 }, tut: 0, seen: Date.now(), pet: null, adv: { s: {}, f: {}, max: 1 }, mini: {}, moi: 1,
});
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* chỉ mất bản lưu tại máy */ } };
const fill = s => { const f = fresh(); D.setNames(s && s.ten); if (!s || s.v !== 1) return f; const o = { ...f, ...s, st: { ...f.st, ...s.st }, set: { ...f.set, ...s.set }, adv: { ...f.adv, ...s.adv }, mini: { ...s.mini }, moi: s.moi || (s.st && s.st.runs ? 2 : 1) };
  if (!s.nha) { o.nha = 2; o.own = { ...o.own }; o.team = o.team.slice(); for (const b of D.NHA) { o.own[b.id] = o.own[b.id] || 1; if (o.team[b.t] === D.DEFAULT_TEAM[b.t]) o.team[b.t] = b.id; } } // bản lưu cũ: đón hai bé mới, chỉ thế chỗ giống khởi đầu
  o.team = o.team.map((id, i) => D.BREED[id] && o.own[id] ? id : D.DEFAULT_TEAM[i]); return o; };
let S, run = null, view = 'home', paused = false, cloud = null, cloudTimer = 0, pending = null;
function persist(bump = 1) { if (bump) S.rev++; S.seen = Date.now(); store(KEY, S); if (bump) pushCloud(); }
const solo = () => run && (run.L || run.mode === 'hanh'); // ván Phiêu lưu và trò lẻ: không đè lên hành trình đang dở
const saveRun = () => solo() || store(RKEY, run && run.state !== 'over' ? run.save() : null);
let pushing = false, dirty = false, cloudOk = false;
function pushCloud() { if (!cloud) return; dirty = true; clearTimeout(cloudTimer); cloudTimer = setTimeout(flush, 5000); }
async function flush() { if (!cloud || pushing || !dirty) return; pushing = true; dirty = false; try { await cloud.set({ json: JSON.stringify(S), rev: S.rev, epoch: S.epoch }); cloudOk = true; } catch (e) { cloudOk = false; /* người xem không có quyền ghi: vẫn còn bản lưu tại máy */ } pushing = false; if (dirty) pushCloud(); }
async function linkCloud() {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/save'), sn = await doc.get(); if (sn.metadata?.fromCache && !sn.exists) return;
    if (sn.exists) { cloudOk = true; const d = sn.data(), o = JSON.parse(d.json); if (o.epoch > S.epoch || (o.epoch === S.epoch && o.rev > S.rev)) { if (run || view !== 'home') pending = o; else { S = fill(o); store(KEY, S); applySet(); home(); } } else if (S.rev > o.rev) dirty = true; } else dirty = S.rev > 0;
    cloud = doc; if (dirty) pushCloud();
  } catch (e) { cloud = null; }
}

// ---------- nhiệm vụ, thành tựu, cấp ----------
function newQuest() { let q; do { const i = Math.floor(Math.random() * D.QUESTS.length), Q = D.QUESTS[i], j = Math.floor(Math.random() * Q.g.length); q = { i, t: Q.t ? Q.t[j] : 0, g: Q.g[j], n: 0 }; } while (S.quests.some(x => D.QUESTS[x.i].k === D.QUESTS[q.i].k && x.t === q.t)); return q; }
const qText = q => D.QUESTS[q.i].d(q.g, q.t);
const qPay = q => Math.round(D.QUESTS[q.i].r * (1 + S.lv * 0.04) / 5) * 5;
function prog(k, n = 1, t = 0) { for (const q of S.quests) { const Q = D.QUESTS[q.i]; if (Q.k !== k || q.n >= q.g || (k === 'm' && q.t !== t)) continue; q.n = k === 'combo' ? Math.max(q.n, n) : q.n + n; if (q.n >= q.g) { q.n = q.g; toast('Xong nhiệm vụ: ' + qText(q)); snd.star(); } } }
const achReady = () => D.ACHS.filter(a => !S.ach[a.id] && a.v(S) >= a.g);
const bookCount = () => achReady().length + S.quests.filter(q => q.n >= q.g).length;
function gainXP(n) { const ups = []; S.xp += n; while (S.xp >= D.xpNeed(S.lv)) { S.xp -= D.xpNeed(S.lv); S.lv++; const f = 20 + S.lv * 5; S.fish += f; ups.push({ lv: S.lv, f, perks: D.PERKS.filter(p => p.lv === S.lv), boxes: D.BOXES.filter(b => b.need === S.lv) }); } return ups; }
const maxBac = () => Math.min(12, 1 + Math.max(0, ...Object.values(S.won)));
function strays() { const pool = D.BREEDS.filter(b => b.q && b.w == null && (S.own[b.id] || 0) < 5), out = [], w = [0, 58, 30, 12]; while (out.length < 3 && pool.length) { let s = pool.reduce((a, b) => a + w[b.q] * (S.own[b.id] ? 0.8 : 1.15), 0) * Math.random(), i = 0; while (i < pool.length - 1 && (s -= w[pool[i].q] * (S.own[pool[i].id] ? 0.8 : 1.15)) > 0) i++; out.push(pool.splice(i, 1)[0].id); } S.strays = out; }
const idleRate = () => (6 + Object.values(S.own).reduce((a, s) => a + 0.6 + s * 0.4, 0)) * (1 + (S.decor.sofa || 0) * 0.25); // cá mỗi giờ
const idleNow = () => Math.floor(Math.min(10, (Date.now() - (S.jar || Date.now())) / 36e5) * idleRate());

// ---------- khung vẽ ----------
let boxL = null, bossF = { hurt: 0, atk: 0 }, mini = null, petM = null;
const cv = $('c'), g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, bg = null, hour = new Date().getHours() + new Date().getMinutes() / 60, sc = 1, ox = 0, oy = 0;
function size() { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } layout(); }
const layer = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; };
const room = { s: 1, W: 800, H: 700, fl: 400, x: 0, vx: 0 };
function layout() {
  if (!W || view === 'map') return; if (view === 'mini') { if (mini) { Object.assign(mh, { W, H, dpr, top: $('mini').querySelector('.h1').getBoundingClientRect().bottom }); mini.size(); } return; } if (view === 'pet') { if (petM) petM.size(); return; }
  if (view === 'play' && run) {
    const r = $('stage').getBoundingClientRect(), b = run.box, top = b.pl ? 96 : run.L && run.L.boss ? 176 : 158, side = b.pl ? 64 : 40, bot = b.pl ? 80 : 34; sc = Math.min(r.width / (b.W + side * 2 - (r.width < 460 ? 22 : 0)), r.height / (b.H + top + bot), 1.5);
    ox = r.left + (r.width - b.W * sc) / 2; oy = r.bottom - (b.H + bot) * sc - Math.max(0, (r.height - (b.H + top + bot) * sc) / 2); let x;[bg, x] = layer(); const base = oy + (b.H + 8) * sc; boxL = null; if (b.pl) { B.worldBg(x, W, H, H + 20, 8); return; } if (run.L) B.worldBg(x, W, H, base, run.L.cafe ? 5 : run.L.w); else A.drawPlayBg(x, W, H, base, hour);
    x.fillStyle = 'rgba(60,15,30,.32)'; x.beginPath(); x.ellipse(ox + b.W * sc / 2, oy + (b.H + 26) * sc, (b.W / 2 + 46 - (b.slant || 0) * 0.8 - (b.bowl ? 110 : 0)) * sc, 15 * sc, 0, 0, TAU); x.fill(); if (b.tilt || run.boss === 'song') { const o = layer(); boxL = o[0]; x = o[1]; } x.save(); x.translate(ox, oy); x.scale(sc, sc); A.drawBox(x, b); x.restore();
  } else {
    const wide = W >= 900, dk = $('home').querySelector('.dock').offsetHeight + 10, lb = $('home').querySelector('.logo').getBoundingClientRect().bottom; room.s = Math.max(0.85, Math.min(1.5, Math.min(H / 700, W / 420))); if (!wide) room.s = Math.max(0.5, Math.min(room.s, (H - dk - lb) / 385)); /* màn hình thấp: thu nhỏ căn phòng để không đè lên tên game */ room.H = H / room.s; room.W = Math.max(W / room.s, 820); const dock = dk / room.s; room.fl = wide ? Math.max(290, Math.min(room.H * 0.58, room.H - dock - 150)) : Math.min(room.H * 0.58, room.H - dock - 135); const c = document.createElement('canvas'); c.width = Math.ceil(room.W * room.s * dpr); c.height = cv.height; const x = c.getContext('2d'); x.scale(room.s * dpr, room.s * dpr); A.drawRoom(x, room.W, room.H, room.fl, S.decor, hour, wide ? 44 : lb / room.s + 26); bg = c; room.x = Math.max(0, Math.min(room.W - W / room.s, room.W / 2 - W / room.s / 2)); spawnHome();
  }
}

// ---------- hạt, chữ bay ----------
let parts = [], floats = [], flying = [], shakeT = 0, slow = 0, flash = 0;
const COL = ['#ffd25e', '#ff6f91', '#7fd0f5', '#ffffff', '#ff9d3c'];
function burst(x, y, n, sp, o = {}) { if (parts.length > 260) return; if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random() * 0.8); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, r: 2 + Math.random() * 4, l: 0.5 + Math.random() * 0.45, m: 1, c: pick(o.c || COL), k: o.k || 'dot', a: Math.random() * TAU, g: o.g ?? 700 }); } }
const say = (x, y, s, size = 20, c = '#fff', l = 0.95) => { if (floats.length > 26) floats.shift(); floats.push({ x, y, s, z: size, c, l, m: l }); };
function drawFx(dt) {
  for (const p of parts) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.l <= 0) continue; g.globalAlpha = Math.min(1, p.l * 3); g.fillStyle = p.c; if (p.k === 'heart') { g.save(); g.translate(p.x, p.y); g.scale(p.r / 5, p.r / 5); g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(-12, -2, -6, -10, 0, -4); g.bezierCurveTo(6, -10, 12, -2, 0, 7); g.fill(); g.restore(); } else if (p.k === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.l * 5); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? p.r * 0.8 : p.r * 1.9; g.lineTo(Math.cos(i / 10 * TAU) * r, Math.sin(i / 10 * TAU) * r); } g.fill(); g.restore(); } else { g.beginPath(); g.arc(p.x, p.y, p.r * Math.min(1, p.l * 2.5), 0, TAU); g.fill(); } } parts = parts.filter(p => p.l > 0);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const f of floats) { f.l -= dt; f.y -= 46 * dt; if (f.l <= 0) continue; const k = 1 - f.l / f.m, p = k < 0.18 ? 0.5 + k / 0.18 * 0.65 : k < 0.3 ? 1.15 - (k - 0.18) / 0.12 * 0.15 : 1; g.globalAlpha = Math.min(1, f.l * 3.5); g.font = `800 ${f.z * p}px "Baloo 2","Trebuchet MS",sans-serif`; g.lineWidth = Math.max(4, f.z * 0.24); g.strokeStyle = A.INK; g.strokeText(f.s, f.x, f.y); g.fillStyle = f.c; g.fillText(f.s, f.x, f.y); } floats = floats.filter(f => f.l > 0); g.globalAlpha = 1;
}

// ---------- nhà ----------
let flock = null;
function spawnHome() { room.y0 = room.fl + 42; room.y1 = Math.max(room.y0 + 30, room.H - ($('home').querySelector('.dock').offsetHeight + 12) / room.s - 40); if (!flock) flock = new Flock({ burst, say, buzz, prog, pat: patted, fish: n => { S.fish += n; homeBar(); }, view: () => [room.x, room.x + W / room.s], live: () => view === 'home' && $('ov').hidden }); flock.spawn(room, S); }
function drawHome(dt, t) {
  if ((flock.held || flock.grab) && ptr.cy != null) { const e = ptr.cx || 0, v = e < 46 ? -1 : e > W - 46 ? 1 : 0; if (v) { room.x += v * dt * 330; flock.move(e / room.s + room.x, ptr.cy / room.s, 1); } } else if (!drag) { room.x += room.vx * dt; room.vx *= Math.exp(-5 * dt); } room.x = Math.max(0, Math.min(room.W - W / room.s, room.x)); const k = room.s; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, -room.x * k * dpr, 0); g.setTransform(dpr * k, 0, 0, dpr * k, -room.x * k * dpr, 0); flock.frame(g, dt, t, k * dpr); drawFx(dt);
}
function patted(p) { burst(p.x, p.y - p.r, 7, 95, { k: 'heart', c: ['#ff6f91', '#ff9db4', '#fff'], g: -60 }); Math.random() < 0.5 ? purr() : meow(p.t, 0.5); buzz(8); S.st.pet++; prog('pet'); if (Date.now() - p.fish > 45e3) { p.fish = Date.now(); S.fish++; say(p.x, p.y - p.r - 18, '+1 cá', 17, '#ffd25e'); homeBar(); } }
function homeBar() {
  $('hFish').textContent = fmt(Math.floor(S.fish)); $('hLvT').textContent = 'Sen ' + S.lv; $('hXp').style.width = Math.min(100, S.xp / D.xpNeed(S.lv) * 100) + '%';
  $('goPet').innerHTML = ic('cat') + 'Nuôi mèo'; const j = idleNow(); $('jar').hidden = j < 3; $('jar').innerHTML = ic('fish') + `Đàn mèo nhặt được ${j} cá`;
  const q = S.quests.slice().sort((a, b) => b.n / b.g - a.n / a.g)[0]; if (q) $('hQ').innerHTML = ic(q.n >= q.g ? 'star' : 'list') + `<span>${qText(q)}</span>` + (q.n >= q.g ? `<b class="pr" style="color:var(--pinkd)">Nhận ${qPay(q)} ${ic('fish')}</b>` : `<div class="m"><i style="width:${q.n / q.g * 100}%"></i></div><b>${q.n}/${q.g}</b>`);
  $('go').innerHTML = ic('play') + 'Chơi';
  const cut = S.decor.cua || 0, can = { adopt: S.strays.filter(i => D.catPrice(D.BREED[i], S.own[i] || 0, cut) <= S.fish).length, decor: D.DECOR.filter(d => (S.decor[d.id] || 0) < 5 && D.decorCost(d, S.decor[d.id] || 0) <= S.fish).length, book: bookCount(), team: 0 };
  document.querySelectorAll('nav button').forEach(b => { b.querySelector('.dot')?.remove(); const n = can[b.dataset.s]; if (n) b.insertAdjacentHTML('beforeend', `<span class="dot">${n}</span>`); });
}
function home() { if (view === 'pet' && petM) { petM.leave(); persist(); } view = 'home'; if (run && solo()) run = null; mini = null; if (pending && !run) { const a = S.adv, m = S.mini; S = fill(pending); pending = null; S.adv.max = Math.max(S.adv.max, a.max); for (const k in a.s) S.adv.s[k] = Math.max(S.adv.s[k] || 0, a.s[k]); S.mini = { ...m, ...S.mini }; } $('home').hidden = false; $('play').hidden = true; $('pet').hidden = true; $('map').hidden = true; $('mini').hidden = true; $('c3').hidden = true; $('tip').hidden = true; $('banner').hidden = true; if (S.strays.length < 3) strays(); while (S.quests.length < 3) S.quests.push(newQuest()); if (!S.jar) S.jar = Date.now(); hour = new Date().getHours() + new Date().getMinutes() / 60; parts = []; floats = []; closeOv(); layout(); homeBar(); if (S.nha === 2) greet(); else if (S.moi === 2) phieu.news(); }
function rename(id, v) { const b = D.BREED[id], old = b.n; S.ten = { ...S.ten, [id]: D.cleanName(v) }; D.setNames(S.ten); if (S.pet && S.pet.coat === id && S.pet.name === old) S.pet.name = b.n; return b.n; }
function greet() { // bản lưu cũ mở lần đầu: giới thiệu hai bé mới
  ov('Nhà có hai bé mới', `<div class="hai">${D.NHA.map(b => `<div class="box"><div class="port" data-cat="${b.id}" data-z="118"></div><input data-n="${b.id}" maxlength="14" autocomplete="off" aria-label="Tên bé"></div>`).join('')}</div><p class="mut" style="text-align:center">Hai bé tai cụp mặc áo Tết đã vào nhà và vào đội. Chạm vào tên để đổi.</p><button class="hot" id="g3">Chơi với hai bé 3D</button><button data-x>Để sau</button>`, { mid: 1, close: () => { S.nha = 1; persist(); meow(3, 1); setTimeout(() => meow(4, 1), 420); layout(); if (S.moi === 2) setTimeout(() => view === 'home' && $('ov').hidden && phieu.news(), 500); } }); cats();
  $('card').querySelectorAll('[data-n]').forEach(e => { e.value = D.BREED[e.dataset.n].n; e.oninput = () => rename(e.dataset.n, e.value); });
  $('g3').onclick = () => { closeBtn(); petWant = { coat: 'bacxiu', pal: 'cacao', acc: 'ao' }; openPet(); };
}

// ---------- chơi ----------
const buzz = n => { if (S.set.v && navigator.vibrate) try { navigator.vibrate(n); } catch (e) { /* máy không rung */ } };
let shown = {}, disp = 0, bark = 0, best0 = 0;
const put = (id, v, html) => { if (shown[id] !== v) { shown[id] = v; html ? $(id).innerHTML = v : $(id).textContent = v; } };
function start(o) {
  const first = !S.st.runs && !S.tut; run = new Run({ ...o, team: S.team.slice(), own: { ...S.own }, decor: { ...S.decor }, lv: S.lv, on: ev }); enter(); if (first) { run.cur = { t: 1, gold: 0 }; run.q[0] = { t: 1, gold: 0 }; run.q[1] = { t: 2, gold: 0 }; tip(0); } saveRun();
}
function enter() { view = 'play'; $('pet').hidden = true; $('map').hidden = true; $('mini').hidden = true; mini = null; bossF = { hurt: 0, atk: 0 }; $('play').className = 'view' + (run.L ? ' adv' : ''); $('pGoal').innerHTML = ''; $('c3').hidden = true; run.on = ev; paused = false; shown = {}; disp = run.score; flying = []; parts = []; floats = []; claw = false; $('home').hidden = true; $('play').hidden = false; $('tip').hidden = true; closeOv(); size(); hud(); perksRow(); best0 = S.st.maxT; if (run.L) { intro(); return; } if (run.state === 'pick') cleared(run.lastClear || { fish: 0, left: 0 }); else round({ r: run.round, boss: run.boss }); }
const TIPS = ['Kéo ngang để ngắm, thả tay để bé rơi', 'Hai bé giống hệt nhau chạm nhau sẽ nhập thành bé to hơn', 'Lấp đầy thanh vàng trước khi hết lượt thả'];
function tip(i) { if (solo()) return; S.tut = i; const e = $('tip'); e.hidden = i >= TIPS.length || i < 0; if (!e.hidden) e.textContent = TIPS[i]; }
let bT = 0; function banner(a, b, ms = 2300) { const e = $('banner'); e.hidden = true; void e.offsetWidth; e.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; e.hidden = false; clearTimeout(bT); bT = setTimeout(() => { e.hidden = true; }, ms); }
function intro() {
  const L = run.L; if (L.cafe) return banner('Quán Cà Phê', 'Ghép đúng cỡ khách đặt, bé sẽ tự ra với khách. Hụt 3 khách thì đóng quán.', 3200);
  const bs = L.boss && WORLDS[BOSSID.indexOf(L.boss[0])]; if (bs) { banner(bs.boss, bs.bd, 3200); snd.roar(); } else banner(run.goals.map(goalText).join(', '), L.seq ? 'Cho sẵn từng bé, xếp khéo là vừa đủ.' : L.wild && L.twist ? L.twist : '', 2200);
}
function round(d) { if (run.L) return; if (run.mode === 'hanh') { if (!run.dropN) banner('Hành Tinh Mèo', 'Kéo quanh hành tinh để ngắm, thả tay để bé rơi vào giữa.', 3000); } else if (run.mode === 'zen') { if (!run.dropN) banner('Thư giãn', 'Không mục tiêu, không giới hạn lượt. Đừng để đầy hộp.'); } else if (d.boss) { banner(D.BOSS[d.boss].n, D.BOSS[d.boss].d, 3600); snd.warn(); } else if (d.r > 1 || S.st.runs) banner('Ải ' + d.r, `Mục tiêu ${fmt(run.target)} điểm`, 1500); disp = run.score; hud(); }
function hud() {
  if (!run) return; if (run.L) hudAdv(); else hudTrip(); hudTools();
}
function hudTrip() {
  const z = run.endless, pz = run.mode === 'hanh', zb = pz ? (S.mini.hanh || { b: 0 }).b : S.st.zen; put('pDropL', 'Lượt thả'); put('pRound', pz ? 'Hành tinh' : z ? 'Thư giãn' : `Ải ${run.round}<small>${run.round > 12 ? 'vô tận' : '/12'}</small>`, 1); $('pBoss').hidden = !run.boss; if (run.boss) put('pBoss', D.BOSS[run.boss].n);
  put('pLife', z ? ic('sun') : run.lives > 4 ? ic('heart') + ' ×' + run.lives : ic('heart').repeat(Math.max(0, run.lives)), 1); put('pDrops', z ? '∞' : String(run.drops)); $('pDrops').style.color = !z && run.drops <= 5 && run.score < run.target ? 'var(--pink)' : '';
  put('pTarget', z ? 'kỷ lục ' + fmt(zb) : '/ ' + fmt(run.target)); put('pMult', `hệ số ×${dec(run.multNow(), run.multNow() < 20 ? 2 : 1)}`); const p = z ? Math.min(1, run.score / Math.max(1000, zb)) : Math.min(1, disp / run.target); $('pBar').firstElementChild.style.width = p * 100 + '%'; $('pBar').className = 'm' + (p >= 1 ? ' ok' : '');
}
const nCat = () => run.cats.filter(c => c.k === 'cat').length;
function hudAdv() {
  const L = run.L, cf = L.cafe, n = L.n, bs = L.boss, st = run.state === 'over' ? 1 : run.starsNow(); put('pRound', cf ? 'Quán Cà Phê' : n > 120 ? `Vô tận ${n - 120}` : `Màn ${n}`); $('pBoss').hidden = !bs; if (bs) put('pBoss', WORLDS[BOSSID.indexOf(bs[0])].boss);
  put('pLife', cf ? ic('heart').repeat(Math.max(0, run.lives)) : `<span class="s3">${[0, 1, 2].map(i => `<i class="${i < st ? 'y' : ''}">★</i>`).join('')}</span>`, 1); put('pDropL', cf ? 'Tiền tip' : L.time ? 'Thời gian' : 'Lượt thả'); put('pDrops', cf ? fmt(run.score) : L.time ? String(Math.max(0, Math.ceil(run.tleft))) : String(run.drops)); $('pDrops').style.color = !cf && (L.time ? run.tleft < 10 : run.drops <= 4) && run.state === 'play' ? 'var(--pink)' : '';
  const sv = run.goals.find(g => g.k === 'serve'), key = run.goals.map(g => g.k + g.t).join() + (sv ? run.ord.map(o => o.t + '.' + o.b).join() : '');
  if (shown.gk !== key) {
    shown.gk = key; const e = $('pGoal'), chip = (g, c) => { const s = document.createElement('span'); s.className = 'gc'; if (c) s.append(c); else s.innerHTML = ic({ score: 'star', clean: 'box', boss: 'heart', hold: 'clock', serve: 'cat' }[g.k]); s.insertAdjacentHTML('beforeend', '<b></b>'); s._g = g; e.append(s); }; e.innerHTML = '';
    for (const g of run.goals) { if (g.k !== 'serve') { chip(g, goalIcon(g, run.team, 34)); continue; } for (const o of run.ord) { const s = document.createElement('span'); s.className = 'gc tk'; s.append(goalIcon({ k: 'cat', t: o.t }, run.team, 38)); if (o.pm) s.insertAdjacentHTML('beforeend', '<u><i></i></u>'); s._o = o; e.append(s); } if (!cf) chip(g); }
  }
  for (const s of $('pGoal').children) { const g = s._g, o = s._o; if (o && o.pm) { const q = o.p / o.pm, i = s.querySelector('i'); i.style.width = q * 100 + '%'; i.style.background = q > 0.5 ? '#5fc25a' : q > 0.25 ? '#ffb52e' : '#e63f5c'; } if (g) { const v = g.k === 'clean' ? `${nCat()} / ${g.n}` : g.k === 'boss' ? fmt(g.n - g.c) : g.k === 'hold' ? 'Giữ hộp!' : `${fmt(g.c)}/${fmt(g.n)}`, b = s.querySelector('b'); if (b.textContent !== v) { b.textContent = v; s.classList.toggle('ok', g.c >= g.n && g.k !== 'hold' && g.k !== 'clean'); } } }
  let p = cf ? run.served % 5 / 5 : run.goals.reduce((a, g) => a + (g.k === 'hold' ? 1 - run.tleft / L.time : g.k === 'clean' ? Math.min(1, g.n / Math.max(1, nCat())) : Math.min(1, g.c / g.n)), 0) / run.goals.length; if (bs) p = 1 - p; $('pBar').firstElementChild.style.width = Math.max(0, p) * 100 + '%'; $('pBar').className = 'm' + (bs ? ' hp' : p >= 1 ? ' ok' : '');
}
function hudTools() {
  put('tShake', `${ic('shake')}Lắc hộp<b>${run.shake}</b>`, 1); put('tSwap', `${ic('swap')}Đổi mèo<b>${run.swap}</b>`, 1); put('tClaw', `${ic('hand')}${claw ? 'Chọn bé' : 'Nhấc gáy'}<b>${run.claw}</b>`, 1); $('tShake').disabled = !run.shake; $('tSwap').disabled = !run.swap; $('tClaw').disabled = !run.claw; $('tClaw').className = claw ? 'act' : '';
  const nk = run.q.slice(0, run.k.see).map(q => q.t + '' + q.gold).join() + run.k.see; if (shown.nx !== nk) { shown.nx = nk; const c = $('pNext'), n = run.k.see, d = Math.min(2, devicePixelRatio || 1), w = n > 1 ? 92 : 62; c.style.width = w + 'px'; c.width = w * d; c.height = 46 * d; const x = c.getContext('2d'); x.scale(d, d); run.q.slice(0, n).forEach((q, i) => { const r = n > 1 ? [15, 11, 9][i] : 12 + q.t * 1.4; A.drawCat(x, { b: run.team[q.t], x: n > 1 ? [19, 51, 77][i] : 31, y: 27, r, scale: d, gold: q.gold, num: S.set.n && n === 1 }); }); }
}
const perkBtn = (id, n) => `<button class="pk" data-pk="${id}" aria-label="${D.PERK[id].n}" style="--c:${['#a9c4da', '#7cc6f7', '#c99bf2', '#ffc24d'][D.PERK[id].q]}">${ic(D.PERK[id].i)}${n > 1 ? `<em>${n}</em>` : ''}</button>`;
function perksRow() { const e = Object.entries(run.p); $('pPerks').innerHTML = e.slice(-12).map(([id, n]) => perkBtn(id, n)).join(''); }
$('pPerks').onclick = e => { const b = e.target.closest('[data-pk]'); if (b) { const p = D.PERK[b.dataset.pk]; banner(p.n, p.d, 2000); } };

function ev(e, d) {
  if (!run) return; const st = S.st; if (run.L) evAdv(e, d);
  if (e === 'drop') { snd.drop(); buzz(6); burst(d.x, -76 - d.R * 2, 8, 120, { c: ['#ff4f6b', '#ff8fa0'] }); st.drops++; prog('drop'); if (S.tut === 0) tip(1); saveRun(); }
  if (e === 'merge') {
    snd.merge(d.t, d.combo); buzz(Math.min(40, 8 + d.t * 3)); st.merges++; st.combo = Math.max(st.combo, d.combo); prog('m', 1, d.t); if (d.combo > 1) prog('combo', d.combo); if (d.gold) prog('gold', d.gold);
    burst(d.x, d.y, 7 + d.t * 2, 130 + d.t * 26, d.gold ? { c: ['#ffd32e', '#fff3b0', '#ffae1f'], k: 'star' } : {}); const big = d.pts / Math.max(1, run.target === Infinity ? 1500 : run.target);
    say(d.x, d.y - 8, '+' + fmt(d.pts), 17 + d.t * 1.6 + Math.min(16, big * 60), d.gold ? '#ffd32e' : big > 0.2 ? '#ffd25e' : '#fff'); if (d.jump) say(d.x, d.y - 40, 'Nhảy 2 cỡ!', 21, '#7fe0ff');
    if (d.combo > 2) { floats = floats.filter(f => !f.combo); say(run.box.W / 2, 60, 'Combo ' + d.combo, Math.min(46, 24 + d.combo * 2.4), ['#fff', '#ffd25e', '#ffae4d', '#ff8fa8', '#8ff0ff'][Math.min(4, d.combo - 3)], 0.8); floats[floats.length - 1].combo = 1; }
    if (d.t >= 6 && !calm) { shakeT = Math.min(0.5, 0.12 + d.t * 0.03); slow = 0.14 + (d.t - 6) * 0.07; } if (d.t > st.maxT) { st.maxT = d.t; if (d.t >= 5) { banner(`Lần đầu gặp cỡ ${d.t + 1}!`, D.BREED[run.team[d.t]].n); snd.star(); burst(d.x, d.y, 30, 420, { k: 'star' }); } } if (S.tut === 1) { tip(2); setTimeout(() => { if (S.tut === 2) tip(3); }, 5200); }
  }
  if (e === 'bang') { st.bang++; snd.bang(); buzz([40, 30, 80]); burst(d.x, d.y, 80, 760, { k: 'star' }); say(run.box.W / 2, run.box.H * 0.4, 'VỤ NỔ LỚN', 54, '#8ff0ff', 1.8); say(run.box.W / 2, run.box.H * 0.52, '+' + fmt(d.pts), 40, '#ffd25e', 1.8); shakeT = 0.9; slow = 0.8; flash = 1; }
  if (e === 'fish') { snd.fish(); say(d.x, d.y - 26, `+${dec(d.n)} cá`, 19, '#ffd25e'); }
  if (e === 'say') say(d.x, d.y - 34, d.s, 19, '#8ff0ff', 1.1);
  if (e === 'eat') { snd.plop(0.24); burst(d.x, d.y, 6, 100); say(d.x, d.y, 'Ngoàm!', 17, '#ffd25e', 0.6); }
  if (e === 'grow') { burst(d.x, d.y, 8, 110, { k: 'heart', c: ['#ff9db4', '#fff'] }); }
  if (e === 'crack') {
    const s = d.s || 'dua'; burst(d.x, d.y, 14, 220, { c: { dua: ['#4fae52', '#d9f2a6', '#fff8d6'], hop: ['#e9b06c', '#b97a40', '#fff0d0'], bong: ['#bfe9ff', '#fff'], chuot: ['#a7adc2', '#fff'], gio: ['#5bbfe8', '#ffd25e'] }[s] });
    if (s === 'hop') sfx.card(); else if (s === 'chuot') { sfx.squeak(); say(d.x, d.y - 24, 'Bắt được!', 19, '#ffd25e'); } else if (s === 'bong') { snd.plop(0.24); meow(2, 1); } else if (s === 'gio') snd.star(); else snd.crack();
  }
  if (e === 'free') { const ice = d.s === 'bang'; ice ? snd.ice() : sfx.soft(); burst(d.c.x, d.c.y, 14, 200, { c: ice ? ['#d8f3ff', '#8ecbee', '#fff'] : ['#ff6f9c', '#ffb3cb'] }); d.c.happy = 1; meow(d.c.t, 1); }
  if (e === 'chip') { d.lk === 'bang' ? snd.ice() : sfx.card(); burst(d.x, d.y, 6, 130, { c: ['#fff', '#d8f3ff'] }); }
  if (e === 'lock') { d.lk === 'bang' ? snd.ice() : sfx.slide(); burst(d.x, d.y, 8, 120, { c: d.lk === 'bang' ? ['#d8f3ff', '#fff'] : ['#ff6f9c', '#ffb3cb'] }); }
  if (e === 'port') { snd.warp(); burst(d.x, d.y, 8, 150, { c: ['#c07cff', '#fff'] }); burst(d.x2, d.y2, 8, 150, { c: ['#58c8ff', '#fff'] }); }
  if (e === 'boss') { if (d === 'cho') { bark = 1; snd.bark(); shakeT = 0.3; } if (d === 'hut') snd.vac(); if (d === 'dua') snd.warn(); }
  if (e === 'shake') { snd.shake(); shakeT = 0.5; buzz([20, 20, 20]); prog('shake'); }
  if (e === 'swap') snd.tap();
  if (e === 'claw') { meow(d.t, 1); flying.push({ c: d, x: d.x, y: d.y, vx: 0, vy: -500, l: 1.3 }); }
  if (e === 'hit') { snd.hit(); buzz([20, 40, 30]); say(run.box.W / 2, run.box.H * 0.3, run.L ? (run.L.boss ? 'Hạ trùm!' : 'Xong!') : 'Đạt mục tiêu!', 42, '#ffd25e', 1.4); burst(run.box.W / 2, run.box.H * 0.3, 40, 480, { k: 'star' }); }
  if (e === 'life') { snd.life(); buzz([60, 40, 60]); shakeT = 0.5; if (d.why === 'over') { d.out.forEach(c => flying.push({ c, x: c.x, y: c.y, vx: (c.x - run.box.W / 2) * 2.4 + (Math.random() - 0.5) * 160, vy: -620 - Math.random() * 300, l: 1.7 })); banner('Tràn hộp!', `Mất 1 mạng, còn ${run.lives}. Mấy bé trên cùng nhảy ra ngoài.`); } else banner('Hết lượt thả!', `Mất 1 mạng, còn ${run.lives}. Tặng thêm 10 lượt.`); }
  if (e === 'round') { round(d); saveRun(); }
  if (e === 'cleared') { run.lastClear = d; prog('round'); if (d.left > 0) prog('spare', d.left); if (d.boss) { S.st.boss++; prog('boss'); } st.maxR = Math.max(st.maxR, run.round); if (d.win) { st.wins++; S.won[run.boxId] = Math.max(S.won[run.boxId] || 0, run.bac); } setTimeout(() => run && cleared(d), 350); saveRun(); persist(0); }
  if (e === 'over') { snd.lose(); buzz([80, 60, 120]); setTimeout(() => endRun(d), 900); if (!solo()) store(RKEY, null); }
}
function evAdv(e, d) {
  if (e === 'goal' && d.k === 'make') { snd.pick(); if (d.c >= d.n) say(run.box.W / 2, run.box.H * 0.24, 'Đủ rồi!', 30, '#8ff0ff'); }
  if (e === 'hurt') { bossF.hurt = Math.min(1, 0.45 + d / 60); const [x, y] = bossAt(); burst(x, y, 7, 240, { k: 'star', c: ['#ffd25e', '#fff'] }); say(x + 40, y - 20, '−' + fmt(d), 22, '#ff8fa8'); }
  if (e === 'attack') { bossF.atk = 1; snd.roar(); shakeT = 0.3; if (d === 'cho') { snd.bark(); say(run.box.W / 2, run.box.H * 0.5, 'GÂU!', 54, '#ffd25e', 0.8); } if (d === 'qua' || d === 'muc') snd.vac(); }
  if (e === 'zap') { snd.warp(); burst(d.x, d.y, 12, 180, { c: ['#9dffb0', '#fff'] }); say(d.x, d.y - 20, 'Co lại!', 18, '#9dffb0'); }
  if (e === 'ring') { snd.ring(); shakeT = 0.4; say(d.x, d.y - 30, 'RENG! −2 lượt', 26, '#ff8fa8', 1.2); buzz([40, 30, 40]); }
  if (e === 'serve') { const c = d.c; flying.push({ c, x: c.x, y: c.y, vx: (run.box.W / 2 - c.x) * 1.2, vy: -900, l: 1.1 }); snd.buy(); meow(c.t, 1); burst(c.x, c.y, 14, 220, { k: 'heart', c: ['#ff9db4', '#fff'] }); say(c.x, c.y - 20, d.o.tip ? `+${d.o.tip} tip` : 'Khách nhận!', 24, '#ffd25e'); }
  if (e === 'miss') { snd.no(); say(run.box.W / 2, 40, 'Khách bỏ về', 28, '#ff8fa8', 1.3); buzz(60); }
  if (e === 'rain') sfx.soft();
  if (e === 'advwin') setTimeout(() => run && run.L && phieu.win(d), 350);
  if (e === 'advlose') { snd.lose(); buzz([80, 60, 120]); if (d === 'over') banner('Tràn hộp!', '', 900); const r = run; setTimeout(() => { if (run !== r) return; if (r.L.cafe) phieu.miniEnd(Math.round(r.score), `Phục vụ ${r.served} khách.`); else phieu.lose(d, r); }, 1000); }
}
const bossAt = () => [run.box.W / 2 + Math.sin(run.time * 0.7) * run.box.W * 0.3, -116];

let last = 0, acc = 0, dark = null;
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - last) / 1000 || 0.016), t = ts / 1000; last = ts; if (document.hidden || view === 'map') return; if (view === 'mini') { if (mini && !paused && $('ov').hidden) { session += dt; S.sec += dt; mini.frame(dt, t); if (mini) { g.setTransform(dpr, 0, 0, dpr, 0, 0); drawFx(dt); } } return; } if (!bg) return; if (view === 'pet') { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (petM && $('ov').hidden) { petM.frame(dt, t); session += dt; S.sec += dt; } return; }
  if (view === 'home') { drawHome(dt, t); return; }
  if (!run) return; const live = !paused && $('ov').hidden;
  if (live) { if (!keyMove) { /* con trỏ điều khiển trực tiếp */ } else if (run.box.pl) { const a = keyMove * dt * 2.2, X = run.px - run.box.W / 2, Y = run.py - run.box.H / 2; run.px = run.box.W / 2 + X * Math.cos(a) - Y * Math.sin(a); run.py = run.box.H / 2 + X * Math.sin(a) + Y * Math.cos(a); } else run.x = Math.max(0, Math.min(run.box.W, run.x + keyMove * 420 * dt)); slow = Math.max(0, slow - dt); run.update(dt * (slow > 0 ? 0.35 : 1)); if (run) { S.sec += dt; session += dt; } }
  if (run) drawPlay(dt, t); disp += (run.score - disp) * Math.min(1, dt * 9); if (run.score - disp < 1) disp = run.score; put('pScore', fmt(disp)); hud();
}
function drawPlay(dt, t) {
  const b = run.box, cs = run.cats, n = cs.length; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); shakeT = Math.max(0, shakeT - dt); const q = calm ? 0 : shakeT * 16; g.setTransform(dpr * sc, 0, 0, dpr * sc, (ox + (Math.random() - 0.5) * q) * dpr, (oy + (Math.random() - 0.5) * q) * dpr);
  if (boxL || run.tl) { g.translate(b.W / 2, b.H + 20); g.rotate((run.tl || 0) * 0.5); g.translate(-b.W / 2, -b.H - 20); if (boxL) { const m = 90, X = Math.max(0, (ox - m * sc) * dpr), Y = Math.max(0, (oy - m * sc) * dpr), w = Math.min(boxL.width - X, (b.W + m * 2) * sc * dpr), h = Math.min(boxL.height - Y, (b.H + m * 2) * sc * dpr), k = 1 / (sc * dpr); g.drawImage(boxL, X, Y, w, h, X * k - ox / sc, Y * k - oy / sc, w * k, h * k); } }
  if (b.pl) B.planet(g, b, t, run.danger); if (run.L && run.L.boss) { bossF.hurt = Math.max(0, bossF.hurt - dt * 2.6); bossF.atk = Math.max(0, bossF.atk - dt * 1.7); const [bx, by] = bossAt(); B.boss(g, run.L.boss[0], bx, by, 44, t, run.state === 'clear' || run.state === 'pick' ? { hurt: 1 } : bossF); }
  B.terrain(g, run, t, 1); B.terrain(g, run, t);
  // vạch tràn
  if (!b.pl && (run.danger > 0.02 || cs.some(c => c.age > 1.3 && c.y - c.r < 70))) { g.strokeStyle = run.danger > 0.05 ? `rgba(255,70,90,${0.6 + Math.sin(t * 14) * 0.4})` : 'rgba(255,255,255,.55)'; g.lineWidth = run.danger > 0.05 ? 5 : 3; g.setLineDash([13, 10]); g.beginPath(); g.moveTo(3, 0); g.lineTo(b.W - 3, 0); g.stroke(); g.setLineDash([]); }
  // bé đang cầm
  const r0 = D.RAD[run.cur.t] * run.sizeK(), ax = run.aim(), can = run.state === 'play' && run.drops > 0, orb = b.pl && run.orbit(r0);
  if (orb && can && !claw) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.setLineDash([3, 11]); g.lineCap = 'round'; g.beginPath(); g.moveTo(orb[0], orb[1]); g.lineTo(b.W / 2, b.H / 2); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; }
  if (run.rx != null) { g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 16); g.fillStyle = '#ff4f6b'; g.strokeStyle = A.INK; g.lineWidth = 3; g.beginPath(); g.moveTo(run.rx - 15, -20); g.lineTo(run.rx + 15, -20); g.lineTo(run.rx, 4); g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1; }
  if (can && !claw && !orb) { let ly = b.H; for (const c of cs) { const dx = Math.abs(c.x - ax), s = c.r + r0 * 0.6; if (dx < s && c.y > 0) ly = Math.min(ly, c.y - Math.sqrt(s * s - dx * dx) + r0 * 0.6); } g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 3; g.setLineDash([3, 11]); g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, -22); g.lineTo(ax, ly - 4); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; }
  // nắn viền mèo
  for (let i = 0; i < n; i++) { const a = cs[i]; if (!a.c) continue; const ps = run.planes(a).filter(p => p[1] < a.r * 1.3).map(p => A.plane(p[0], p[1])); for (let j = 0; j < n; j++) if (j !== i) { const o = cs[j], dx = o.x - a.x, dy = o.y - a.y, s = a.r + o.r, d = Math.hypot(dx, dy); if (d < s * 1.22 && d > 0.1) ps.push(A.plane(Math.atan2(dy, dx), a.r + (d - s) * a.r / s)); } A.soften(a, ps, dt); a.happy = Math.max(0, a.happy - dt * 0.9); }
  const order = cs.slice().sort((a, c) => c.y - a.y), hx = ax;
  const mood = c => c.happy > 0.1 ? 'happy' : c.vy > 330 ? 'wow' : c.sq < 0.835 ? 'squish' : run.danger > 0.3 && c.over > 0 ? 'wow' : c.still > 7 + c.seed * 9 ? 'sleep' : 'open';
  for (const c of order) { if (c.k !== 'cat') { B.piece(g, c, t, run.team, sc * dpr, run); continue; } A.drawCat(g, { b: run.team[c.t], x: c.x, y: c.y, r: c.r, c: c.c, gold: c.gold, mood: mood(c), t, seed: c.seed, scale: sc * dpr, num: S.set.n, blink: (t + c.seed * 9) % 3.9 < 0.11, look: [Math.max(-1, Math.min(1, (hx - c.x) / 130)), Math.max(-1, Math.min(1, (-60 - c.y) / 260))] }); if (c.lk) B.lock(g, c, t); }
  if (run.boss === 'tam') water(b, t); if (b.water) water(b, t, b.water);
  A.drawBox(g, b, 1);
  if (run.wind > 0) vacuum(b, t);
  if (bark > 0) { bark -= dt * 0.9; dog(b, bark); }
  if (can && orb) { const k = Math.max(0, run.cd / 0.42); g.globalAlpha = 1 - k; A.drawCat(g, { b: run.team[run.cur.t], x: orb[0] + orb[2] * k * 30, y: orb[1] + orb[3] * k * 30, r: r0, t, gold: run.cur.gold, scale: sc * dpr, num: S.set.n, mood: 'open', blink: t % 3.3 < 0.1, look: [-orb[2], -orb[3]] }); g.globalAlpha = 1; }
  if (can && !orb) { const k = Math.max(0, run.cd / 0.42), y = -34 - r0 - k * 40; g.globalAlpha = 1 - k; A.balloon(g, ax, y, r0, t); A.drawCat(g, { b: run.team[run.cur.t], x: ax, y, r: r0, t, gold: run.cur.gold, scale: sc * dpr, num: S.set.n, mood: 'open', blink: t % 3.3 < 0.1, look: [Math.sin(t) * 0.4, 0.8] }); g.globalAlpha = 1; if (run.boss === 'laser') { g.fillStyle = '#ff2442'; g.globalAlpha = 0.35; g.beginPath(); g.arc(ax, b.H - 16, 15 + Math.sin(t * 20) * 2, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(ax, b.H - 16, 6, 0, TAU); g.fill(); } }
  for (const f of flying) { f.l -= dt; f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.c.k === 'cat') A.drawCat(g, { b: run.team[f.c.t], x: f.x, y: f.y, r: f.c.r, t, mood: 'wow', scale: sc * dpr }); } flying = flying.filter(f => f.l > 0 && f.y < b.H + 500);
  if (run.boss === 'dien' || run.ink > 0) night(b, ax, order, t);
  if (run.boss === 'dong' && Math.random() < dt * 9) parts.push({ x: Math.random() * b.W, y: -30, vx: (Math.random() - 0.5) * 60, vy: 20, r: 3 + Math.random() * 3, l: 2.2, m: 1, c: '#ffffffcc', g: 30, a: 0, k: 'dot' });
  if (claw) { g.strokeStyle = '#ffd25e'; g.lineWidth = 4; g.setLineDash([10, 7]); g.lineDashOffset = -t * 30; for (const c of cs) { g.beginPath(); g.arc(c.x, c.y, c.r + 3, 0, TAU); g.stroke(); } g.setLineDash([]); }
  drawFx(dt); if (flash > 0) { flash -= dt * 1.4; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,255,255,${Math.max(0, flash) * 0.8})`; g.fillRect(0, 0, cv.width, cv.height); }
}
function water(b, t, L = 44) { g.save(); g.beginPath(); g.moveTo(2, L); for (let x = 2; x <= b.W - 2; x += 12) g.lineTo(x, L + Math.sin(x * 0.045 + t * 2.4) * 6); if (b.bowl) { const q = b.W / 2; g.lineTo(b.W - 2, b.H - q); g.arc(q, b.H - q, q - 2, 0, Math.PI); } else { g.lineTo(b.W - 2 - (b.slant || 0), b.H - 2); g.lineTo(2 + (b.slant || 0), b.H - 2); } g.closePath(); g.fillStyle = 'rgba(70,180,240,.3)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.beginPath(); for (let x = 4; x <= b.W - 4; x += 12) g.lineTo(x, L + Math.sin(x * 0.045 + t * 2.4) * 6); g.stroke(); g.lineWidth = 2; for (let i = 0; i < 12; i++) { const y = b.H - ((t * 50 + i * 71) % (b.H - L - 16)), x = 50 + (i * 97) % (b.W - 100) + Math.sin(t * 2 + i) * 8; g.beginPath(); g.arc(x, y, 3 + i % 4 * 1.6, 0, TAU); g.stroke(); } g.restore(); }
function vacuum(b, t) { const s = run.wd, x = s > 0 ? b.W + 12 : -12, y = b.H * 0.72; g.save(); g.translate(x, y); g.scale(s, 1); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const p = (t * 2.4 + i * 0.31) % 1, X = -b.W * 0.8 * (1 - p); g.globalAlpha = p; g.beginPath(); g.moveTo(X, (i - 3) * 34 * (1 - p)); g.lineTo(X + 46, (i - 3) * 34 * (1 - p) * 0.86); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = A.INK; g.lineWidth = 4; g.fillStyle = '#e63f5c'; g.beginPath(); g.moveTo(-16, -40); g.lineTo(6, -20); g.lineTo(60, -16); g.lineTo(60, 16); g.lineTo(6, 20); g.lineTo(-16, 40); g.closePath(); g.fill(); g.stroke(); g.fillStyle = A.INK; g.fillRect(-19, -40, 9, 80); g.restore(); }
function dog(b, k) { const y = Math.sin(Math.min(1, k) * Math.PI) * 120, X = b.W * 0.5; g.save(); g.translate(X, b.H + 90 - y); g.strokeStyle = A.INK; g.lineWidth = 5; g.fillStyle = '#8a5230'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 62, 4, 22, 46, s * 0.25, 0, TAU); g.fill(); g.stroke(); } g.fillStyle = '#d99656'; g.beginPath(); g.ellipse(0, 0, 64, 58, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff3e0'; g.beginPath(); g.ellipse(0, 22, 36, 28, 0, 0, TAU); g.fill(); g.fillStyle = A.INK; for (const [x, yy, a, bb] of [[0, 6, 13, 9], [-25, -14, 7, 8], [25, -14, 7, 8]]) { g.beginPath(); g.ellipse(x, yy, a, bb, 0, 0, TAU); g.fill(); } g.fillStyle = '#a81f43'; g.beginPath(); g.ellipse(0, 32, 18, 14, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); g.textAlign = 'center'; g.font = '800 58px "Baloo 2",sans-serif'; g.lineWidth = 13; g.strokeStyle = A.INK; g.lineJoin = 'round'; g.globalAlpha = Math.min(1, k * 2); g.strokeText('GÂU!', X, b.H * 0.62); g.fillStyle = '#ffd25e'; g.fillText('GÂU!', X, b.H * 0.62); g.globalAlpha = 1; }
function night(b, ax, order, t) {
  const k = 0.35, w = Math.ceil((b.W + 60) * k), h = Math.ceil((b.H + 170) * k); if (!dark || dark.width !== w || dark.height !== h) { dark = document.createElement('canvas'); dark.width = w; dark.height = h; } const x = dark.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(16,8,40,.93)'; x.beginPath(); x.rect(29 * k, 140 * k, b.W * k, (b.H + 2) * k); x.fill(); x.globalCompositeOperation = 'destination-out';
  const hole = (cx, cy, r) => { const q = x.createRadialGradient(cx, cy, 2, cx, cy, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.5, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); }; let ly = b.H; for (const c of order) if (Math.abs(c.x - ax) < c.r + 10) ly = Math.min(ly, c.y); hole((ax + 30) * k, (ly + 140) * k, 125 * k); hole((ax + 30) * k, 130 * k, 90 * k);
  g.drawImage(dark, -30, -140, b.W + 60, b.H + 170); for (const c of order) if (c.k === 'cat' && (t + c.seed * 9) % 3.9 > 0.14) for (const s of [-1, 1]) { g.fillStyle = ['#ffe25e', '#9dff7a', '#7fe8ff'][Math.floor(c.seed * 3)]; g.beginPath(); g.ellipse(c.x + s * c.r * 0.37, c.y - c.r * 0.07, c.r * 0.12, c.r * 0.15, 0, 0, TAU); g.fill(); g.fillStyle = '#1b0f22'; g.beginPath(); g.ellipse(c.x + s * c.r * 0.37, c.y - c.r * 0.07, c.r * 0.045, c.r * 0.13, 0, 0, TAU); g.fill(); }
}

// ---------- điều khiển ----------
let claw = false, drag = null, keyMove = 0, session = 0, reminded = 0; const ptr = { rx: 400, ry: 300, down: false };
const toBox = e => [(e.clientX - ox) / sc, (e.clientY - oy) / sc], toRoom = e => [e.clientX / room.s + room.x, e.clientY / room.s];
const aimAt = e => { const [x, y] = toBox(e); run.x = x; if (run.box.pl && Math.hypot(x - run.box.W / 2, y - run.box.H / 2) > 20) { run.px = x; run.py = y; } };
cv.addEventListener('pointerdown', e => { unlock(); if (view === 'mini') { if (mini && !paused) mini.down(e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ } return; } if (view === 'pet') { if (petM) petM.down(e); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ } return; } if (view === 'home') { const [x, y] = toRoom(e); ptr.cx = e.clientX; ptr.cy = e.clientY; if (flock.down(x, y)) { drag = { x: e.clientX, y: e.clientY, cat: 1, mv: 0, t: e.timeStamp }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ } return; } drag = { x: e.clientX, rx: room.x, mv: 0, px: x, py: y, t: e.timeStamp }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ } return; } if (paused || !run) return; const [x, y] = toBox(e); if (claw) { if (run.doClaw(x, y)) claw = false; else if (y < -20 || x < -30 || x > run.box.W + 30) claw = false; return; } ptr.down = true; aimAt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ } });
cv.addEventListener('pointermove', e => { if (view === 'mini') { if (mini && !paused) for (const p of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) mini.move(p.clientX, p.clientY); return; } if (view === 'pet') { if (petM) petM.move(e); return; } if (view === 'home') { [ptr.rx, ptr.ry] = toRoom(e); ptr.cx = e.clientX; ptr.cy = e.clientY; if (drag && drag.cat) { drag.mv = Math.max(drag.mv, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (drag.mv > 9) { flock.move(ptr.rx, ptr.ry, Math.max(0.008, (e.timeStamp - (drag.lt || e.timeStamp - 16)) / 1000)); drag.lt = e.timeStamp; } return; } flock.ptr.x = ptr.rx; flock.ptr.y = ptr.ry; if (drag) { const d = e.clientX - drag.x; drag.mv = Math.max(drag.mv, Math.abs(d)); const nx = drag.rx - d / room.s; room.vx = (nx - room.x) * 30; room.x = nx; } return; } if (run && (ptr.down || e.pointerType === 'mouse')) aimAt(e); });
const up = e => { if (view === 'mini') { if (mini && !paused) mini.up(e.clientX, e.clientY); return; } if (view === 'pet') { if (petM) petM.up(e); return; } if (view === 'home') { if (drag && drag.cat) flock.up(ptr.rx, ptr.ry, drag.mv <= 9); drag = null; return; } if (ptr.down && run && !paused && e.type === 'pointerup') { aimAt(e); run.drop(); } ptr.down = false; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
document.addEventListener('pointerdown', unlock, true); document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!$('ov').hidden) { if (e.key === 'Escape' && $('card').querySelector('[data-x]')) closeBtn(); const n = +e.key; if (n) $('card').querySelectorAll('.perk')[n - 1]?.click(); return; } if (view === 'mini' && mini) { const k = e.key.toLowerCase(); if (mini.key && /^(arrow(left|right)|a|d)$/.test(k)) mini.key(k === 'a' || k === 'arrowleft' ? -1 : 1); else if (k === ' ' && !e.repeat) { mini.down(W / 2, -99); mini.up(W / 2, -99); e.preventDefault(); } else if (k === 'escape' || k === 'p') miniPause(); return; } if (view === 'map' && e.key === 'Escape') return home(); if (view !== 'play' || !run) return; const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') keyMove = e.shiftKey ? -0.35 : -1; else if (k === 'arrowright' || k === 'd') keyMove = e.shiftKey ? 0.35 : 1; else if ((k === ' ' || k === 'arrowdown') && !e.repeat) { if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); unlock(); run.drop(); e.preventDefault(); } else if (k === '1') $('tShake').click(); else if (k === '2') $('tSwap').click(); else if (k === '3') $('tClaw').click(); else if (k === 'escape' || k === 'p') { if (claw) claw = false; else pauseMenu(); }
});
addEventListener('keyup', e => { if (/^(arrow(left|right)|a|d)$/i.test(e.key)) { keyMove = 0; if (mini && mini.key) mini.key(0); } });
$('tShake').onclick = () => { if (!run.doShake()) snd.no(); }; $('tSwap').onclick = () => { if (!run.doSwap()) snd.no(); }; $('tClaw').onclick = () => { claw = !claw && run.claw > 0; snd.tap(); if (claw) banner('Nhấc gáy', 'Chạm vào bé muốn bế ra khỏi hộp', 1500); };
$('bPause').onclick = () => pauseMenu();

// ---------- bảng ----------
let onClose = null;
function ov(title, body, o = {}) { $('ov').className = o.mid ? 'mid' : ''; $('card').innerHTML = `<div class="hd"><h2 id="ovT">${title}</h2>${o.fish ? `<div class="pill">${ic('fish')}<span id="oFish">${fmt(Math.floor(S.fish))}</span></div>` : ''}${o.x === false ? '' : `<button class="sq" data-x aria-label="Đóng">${'<svg class="ic" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg>'}</button>`}</div><div class="bd">${body}</div>`; if (o.keep == null || $('ov').hidden) { $('card').style.animation = 'none'; void $('card').offsetWidth; $('card').style.animation = ''; } $('ov').hidden = false; onClose = o.close || null; const s = o.keep; if (s != null) $('card').querySelector('.bd').scrollTop = s; }
function closeOv() { $('ov').hidden = true; $('card').innerHTML = ''; onClose = null; }
function closeBtn() { const f = onClose; closeOv(); snd.tap(); if (f) f(); if (view === 'home') homeBar(); }
$('ov').addEventListener('click', e => { if (e.target.closest('[data-x]') || (e.target === $('ov') && $('card').querySelector('[data-x]'))) closeBtn(); });
const scrollY_ = () => $('card').querySelector('.bd')?.scrollTop || 0;
const toast = s => { const e = document.createElement('div'); e.textContent = s; $('toast').append(e); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => e.remove(), 3000); };
const stars = n => `<span class="st" aria-label="${n} sao">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const cats = () => $('card').querySelectorAll('[data-cat]').forEach(e => { e.prepend(A.catURL(e.dataset.cat, +e.dataset.z || 72)); });
const pay = n => { if (S.fish < n) { snd.no(); toast('Chưa đủ cá'); return false; } S.fish -= n; snd.buy(); return true; };

function adopt(keep) {
  const cut = S.decor.cua || 0; ov('Khách trước cửa', (S.strays.length ? S.strays.map((id, i) => { const b = D.BREED[id], s = S.own[id] || 0, p = D.catPrice(b, s, cut); return `<div class="box row"><div class="port" data-cat="${id}" data-z="84"></div><div class="g"><div class="row" style="gap:7px;flex-wrap:wrap"><span class="t">${b.n}</span><span class="q q${b.q}">${D.QN[b.q]}</span></div><p class="mut">Cỡ ${b.t + 1}. ${D.abText(b, Math.min(5, s + 1))}</p>${s ? stars(s) : ''}</div><button class="${S.fish >= p ? 'hot' : ''}" data-buy="${i}" aria-label="${s ? 'Lên sao' : 'Nhận nuôi'} ${b.n}, ${p} cá">${s ? 'Lên sao' : 'Nhận nuôi'}<br>${FISH(p)}</button></div>`; }).join('') : '<div class="box t">Bạn đã nuôi mọi giống mèo tới 5 sao. Không còn bé nào ngoài cửa nữa.</div>') + `<div class="row"><p class="mut g">Sau mỗi chuyến có 3 bé mới ghé. Nhận lại một giống đã nuôi thì bé lên sao và tài lẻ mạnh hơn.</p><button id="rr">Gọi bé khác<br>${FISH(15)}</button></div>`, { fish: 1, keep }); cats();
  $('card').querySelectorAll('[data-buy]').forEach(e => e.onclick = () => { const id = S.strays[+e.dataset.buy], b = D.BREED[id], s = S.own[id] || 0; if (!pay(D.catPrice(b, s, cut))) return; S.own[id] = s + 1; if (!s) S.team[b.t] = id; S.strays.splice(+e.dataset.buy, 1); if (!S.strays.length) strays(); meow(b.t, 1); persist(); welcome(b, s + 1); }); $('rr').onclick = () => { if (!pay(15)) return; strays(); persist(); adopt(scrollY_()); };
}
function welcome(b, s) { ov(s > 1 ? `${b.n} lên ${s} sao` : `Chào mừng ${b.n}!`, `<div class="port" data-cat="${b.id}" data-z="190"></div><div style="text-align:center">${stars(s)}</div><p class="box" style="text-align:center">${D.abText(b, s)}</p><p class="mut" style="text-align:center">${s > 1 ? 'Tài lẻ vừa mạnh hơn.' : `Bé đã vào đội ở vị trí cỡ ${b.t + 1}. Đổi lại trong Đội mèo lúc nào cũng được.`}</p><button class="hot" data-x>Ôm một cái</button>`, { mid: 1, close: () => { layout(); adopt(); } }); cats(); }
let sel = null;
function team(keep) {
  sel = sel || S.team[2]; const b = D.BREED[sel], s = S.own[sel] || 0, on = S.team[b.t] === sel; let h = `<p class="mut">Mỗi cỡ chọn một giống ra trận. Đã gặp ${Object.keys(S.own).length} trên ${D.BREEDS.length} giống.</p>`;
  const cell = x => { const o = S.own[x.id]; return `<button class="cat${S.team[x.t] === x.id ? ' on' : ''}${o ? '' : ' no'}${sel === x.id ? ' sel' : ''}" data-id="${x.id}" data-cat="${x.id}" data-z="52"><span>${o ? x.n : 'Chưa gặp'}</span>${o && x.q ? `<span class="st">${'★'.repeat(o)}</span>` : ''}</button>`; };
  h += `<h3>Mèo nhà</h3><div class="tier">${D.NHA.map(x => `<b>${x.t + 1}</b>${cell(x)}`).join('')}</div><h3>Mèo vùng (Phiêu Lưu)</h3><div class="tier v">${D.VUNG.map(x => `<div class="vg"><b>${x.t + 1}</b>${cell(x)}</div>`).join('')}</div><h3>Các giống</h3>`; for (let t = 0; t < 11; t++) h += `<div class="tier"><b>${t + 1}</b>${D.BREEDS.filter(x => x.t === t && !x.nha && x.w == null).map(cell).join('')}</div>`;
  h += `<div class="box det row"><div class="port" data-cat="${sel}" data-z="70"${s ? '' : ' style="filter:brightness(0) opacity(.3)"'}></div><div class="g">${b.nha ? '<input id="tn" maxlength="14" autocomplete="off" aria-label="Tên bé">' : `<span class="t">${s ? b.n : 'Một bé lạ'}</span> <span class="q q${b.q}">${D.QN[b.q]}</span>`}<p class="mut">${s ? D.abText(b, s) : b.w != null ? `Hạ ${WORLDS[b.w].boss} ở vùng ${WORLDS[b.w].n} để rước bé về.` : 'Chờ bé này ghé qua cửa nhà bạn.'}</p></div>${s ? `<button id="eq" class="${on ? '' : 'hot'}" ${on ? 'disabled' : ''}>${on ? 'Đang ra trận' : 'Cho ra trận'}</button>` : ''}</div>`;
  ov('Đội mèo', h, { keep }); cats(); if ($('tn')) { $('tn').value = b.n; $('tn').oninput = e => { $('card').querySelector(`[data-id="${b.id}"] span`).textContent = rename(b.id, e.target.value); }; $('tn').onchange = () => persist(); } $('card').querySelectorAll('[data-id]').forEach(e => e.onclick = () => { const id = e.dataset.id; if (sel === id && S.own[id]) { S.team[D.BREED[id].t] = id; persist(); } sel = id; S.own[id] ? meow(D.BREED[id].t) : snd.tap(); team(scrollY_()); }); if ($('eq')) $('eq').onclick = () => { S.team[b.t] = sel; persist(); snd.pick(); team(scrollY_()); };
}
const DIC = { tham: 'ring', bat: 'bowl', tru: 'comb', den: 'bell', cua: 'door', tranh: 'mirror', sofa: 'sofa', ke: 'list', cay: 'leaf', be: 'fish', lo: 'flame', dan: 'star' };
function decor(keep) {
  ov('Nội thất', `<p class="mut">Mỗi món hiện ngay trong nhà và cho sức mạnh vĩnh viễn ở mọi chuyến.</p>` + D.DECOR.map(d => { const l = S.decor[d.id] || 0, c = D.decorCost(d, l); return `<div class="box row"><span class="bi" style="--c:var(--sun)">${ic(DIC[d.id])}</span><div class="g"><span class="t">${d.n}</span><p class="mut">${l ? d.d(l) + (l < 5 ? `. Cấp tới: ${d.d(l + 1).replace(/^./, x => x.toLowerCase())}` : '') : d.d(1)}.</p><div class="pips" role="img" aria-label="Cấp ${l} trên 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'y' : ''}"></i>`).join('')}</div></div>${l < 5 ? `<button class="${S.fish >= c ? 'hot' : ''}" data-d="${d.id}">${l ? 'Nâng cấp' : 'Mua'}<br>${FISH(fmt(c))}</button>` : '<span class="q q3">Tối đa</span>'}</div>`; }).join(''), { fish: 1, keep, close: () => layout() });
  $('card').querySelectorAll('[data-d]').forEach(e => e.onclick = () => { const d = D.DEC[e.dataset.d], l = S.decor[d.id] || 0; if (!pay(D.decorCost(d, l))) return; if (d.id === 'sofa') claimJar(1); S.decor[d.id] = l + 1; persist(); decor(scrollY_()); });
}
function book(keep) {
  const A_ = D.ACHS.map(a => ({ a, v: Math.min(a.g, a.v(S)), ok: a.v(S) >= a.g, got: S.ach[a.id] })).sort((x, y) => (x.got ? 2 : x.ok ? 0 : 1) - (y.got ? 2 : y.ok ? 0 : 1) || y.v / y.a.g - x.v / x.a.g), st = S.st, hr = Math.floor(S.sec / 3600), mi = Math.floor(S.sec / 60) % 60;
  ov('Sổ tay', `<h3>Nhiệm vụ</h3>` + S.quests.map((q, i) => `<div class="box ach"><span class="t">${qText(q)}</span>${q.n >= q.g ? `<button class="hot" data-q="${i}">Nhận ${FISH(qPay(q))}</button>` : `<span class="pr mut">${ic('fish')}${qPay(q)}</span>`}<div class="m"><i style="width:${q.n / q.g * 100}%"></i></div><span class="mut">${q.n} / ${q.g}</span></div>`).join('') + `<h3>Thành tựu ${Object.keys(S.ach).length}/${D.ACHS.length}</h3>` + A_.map(({ a, v, ok, got }) => `<div class="box ach ${got ? 'done' : ''}"><div><span class="t">${a.n}</span><p class="mut">${a.d}</p></div>${got ? '<span class="q q0">Đã nhận</span>' : ok ? `<button class="hot" data-a="${a.id}">Nhận ${FISH(a.r)}</button>` : `<span class="pr mut">${ic('fish')}${a.r}</span>`}${ok ? '' : `<div class="m"><i style="width:${v / a.g * 100}%"></i></div>`}</div>`).join('') + `<h3>Số liệu</h3><div class="box stats">${[['Đã chơi', `${hr} giờ ${mi} phút`], ['Số chuyến', st.runs], ['Thắng', st.wins], ['Lần ghép', fmt(st.merges)], ['Combo cao nhất', st.combo], ['Ải xa nhất', st.maxR], ['Khắc tinh đã hạ', st.boss], ['Điểm Thư giãn', fmt(st.zen)], ['Tổng cá', fmt(st.fish)], ['Lần vuốt ve', fmt(st.pet)]].map(([a, b]) => `<div><span class="mut">${a}</span><b>${b}</b></div>`).join('')}</div>`, { fish: 1, keep });
  $('card').querySelectorAll('[data-q]').forEach(e => e.onclick = () => { const q = S.quests[+e.dataset.q]; S.fish += qPay(q); S.quests.splice(+e.dataset.q, 1, newQuest()); snd.star(); persist(); book(scrollY_()); }); $('card').querySelectorAll('[data-a]').forEach(e => e.onclick = () => { const a = D.ACHS.find(x => x.id === e.dataset.a); if (S.ach[a.id]) return; S.ach[a.id] = 1; S.fish += a.r; snd.star(); persist(); book(scrollY_()); });
}
let mode = 'trip';
function setup(keep) {
  const mb = maxBac(); S.bac = Math.min(S.bac, mb); const tabs = `<div class="tabs">${[['trip', 'Hành trình'], ['zen', 'Thư giãn'], ['daily', 'Hôm nay']].map(([k, n]) => `<button class="${mode === k ? 'on' : ''}" data-m="${k}" aria-pressed="${mode === k}">${n}</button>`).join('')}</div>`; let h = tabs;
  if (mode === 'daily') { const d = dailyOf(); h += `<div class="box"><span class="t">${D.BOX[d.box].n}, Bậc 2</span><p class="mut">Hộp và hai lá bùa khởi đầu đổi mỗi ngày, ai mở game hôm nay cũng gặp bộ này.</p></div>` + d.perks.map(p => perkCard(p, 'div')).join('') + `<p class="mut">${S.daily === today() ? 'Bạn đã nhận thưởng hôm nay. Chơi lại thoải mái.' : 'Lượt đầu trong ngày thưởng thêm 15 cá cho mỗi ải vượt qua. Bỏ lỡ ngày nào cũng không mất gì.'}</p>`; }
  else { h += `<h3>Chọn hộp</h3><div class="boxes">${D.BOXES.map(b => { const lk = b.adv != null ? !(S.adv.s[(b.adv + 1) * 15] > 0) : b.need && S.lv < b.need; return `<button data-b="${b.id}" class="${S.box === b.id ? 'on' : ''}" ${lk ? 'disabled' : ''}><canvas data-bx="${b.id}" width="180" height="170" style="width:90px;height:85px"></canvas><span>${b.n}</span><small class="mut" style="font:700 13px/1.1 Nunito">${lk ? (b.adv != null ? 'Hạ ' + WORLDS[b.adv].boss : 'Mở ở Sen ' + b.need) : S.won[b.id] ? 'Đã thắng Bậc ' + S.won[b.id] : 'Chưa thắng'}</small></button>`; }).join('')}</div><p class="mut">${D.BOX[S.box].d}</p>`; if (mode === 'trip') h += `<div class="box row"><button class="sq" id="b-" ${S.bac < 2 ? 'disabled' : ''} aria-label="Giảm bậc">−</button><div class="g" style="text-align:center"><span class="t">Bậc ${S.bac}</span><p class="mut">${D.BACS[S.bac - 1].d}${S.bac > 1 ? ` Cộng dồn luật các bậc trước. Cá +${(S.bac - 1) * 7}%.` : ''}</p></div><button class="sq" id="b+" ${S.bac >= mb ? 'disabled' : ''} aria-label="Tăng bậc">+</button></div>${mb < 12 && S.bac === mb ? '<p class="mut">Thắng đủ 12 ải để mở bậc tiếp theo.</p>' : ''}`; else h += `<p class="box">Chỉ có bạn, đàn mèo và cái hộp. Không ải, không bùa. Điểm cao nhất: ${fmt(S.st.zen)}.</p>`; }
  const od = load(RKEY); if (od) h += `<p class="mut">Bạn đang dở ${od.mode === 'zen' ? 'một ván Thư giãn' : `hành trình ở ải ${od.round}`}. Bắt đầu mới sẽ bỏ ván đó.</p>`;
  h += `<button class="hot" id="st" style="min-height:60px;font-size:24px">Bắt đầu</button>`; ov({ trip: 'Hành trình 12 ải', zen: 'Thư giãn', daily: 'Thử thách hôm nay' }[mode], h, { keep });
  $('card').querySelectorAll('[data-bx]').forEach(c => { const b = D.BOX[c.dataset.bx], x = c.getContext('2d'), k = 150 / (b.H + 90); x.translate(90 - b.W * k / 2, 26); x.scale(k, k); A.drawBox(x, b); A.drawBox(x, b, 1); }); const cur = $('card').querySelector('.boxes .on'); if (cur) cur.parentElement.scrollLeft = cur.offsetLeft - 120;
  $('card').querySelectorAll('[data-m]').forEach(e => e.onclick = () => { mode = e.dataset.m; snd.tap(); setup(0); }); $('card').querySelectorAll('[data-b]').forEach(e => e.onclick = () => { S.box = e.dataset.b; snd.tap(); setup(scrollY_()); }); if ($('b-')) { $('b-').onclick = () => { S.bac--; snd.tap(); setup(scrollY_()); }; $('b+').onclick = () => { S.bac++; snd.tap(); setup(scrollY_()); }; }
  $('st').onclick = () => { persist(0); if (mode === 'daily') { const d = dailyOf(); start({ mode: 'daily', box: d.box, bac: 2, perks: d.perks, seed: today() }); } else start({ mode, box: S.box, bac: mode === 'zen' ? 1 : S.bac }); };
}
function dailyOf() { const R = rng(today() * 7), pool = D.PERKS.filter(p => p.q === 1 || p.q === 2), a = pool[Math.floor(R() * pool.length)]; let b; do b = pool[Math.floor(R() * pool.length)]; while (b === a); const bx = D.BOXES.filter(b => b.adv == null); return { box: bx[Math.floor(R() * bx.length)].id, perks: [a.id, b.id] }; }
const perkCard = (id, tag = 'button', i = 0) => { const p = D.PERK[id], n = run ? run.has(id) : 0; return `<${tag} class="perk q${p.q}b" ${tag === 'button' ? `data-p="${id}"` : 'style="border:3px solid var(--ink)"'}><span class="bi">${ic(p.i)}</span><div class="g"><span class="t">${p.n} <span class="q q${p.q}">${D.QN[p.q]}</span>${n ? `<span class="mut">đang có ${n}</span>` : ''}</span><p>${p.d}</p></div></${tag}>`; };
function cleared(d, again) {
  if (!run || run.state !== 'pick') return; if (d.win && !again) { snd.win(); burst(run.box.W / 2, 100, 60, 600, { k: 'star' }); return winner(d); }
  if (!run.cards) { run.cards = run.offer(); saveRun(); } if (!run.cards.length) { run.cards = null; run.next(); return closeOv(); } const cost = run.free > 0 ? 0 : 8 * Math.pow(2, run.rerolls), can = run.free > 0 || run.fish >= cost, nb = (run.round + 1) % run.bossEvery === 0;
  ov(`Qua ải ${run.round}`, `<div class="sum">${d.boss ? `<span>Hạ ${D.BOSS[d.boss].n}</span>` : ''}${d.left > 0 ? `<span>Dư ${d.left} lượt</span>` : ''}<span>${FISH('+' + dec(d.fish))}</span><span>Đã nhặt ${dec(run.fish, 0)} cá</span></div><h3 style="text-align:center">Chọn một lá bùa</h3>${run.cards.map((c, i) => perkCard(c, 'button', i)).join('')}<div class="row"><p class="mut g">${nb ? '<b style="color:var(--pinkd)">Ải tới có khắc tinh.</b> ' : ''}Ải ${run.round + 1} cần ${fmt(nextTarget())} điểm.</p><button id="re" ${can ? '' : 'disabled'}>Đổi lá khác<br>${run.free > 0 ? `miễn phí ×${run.free}` : FISH(cost)}</button></div>`, { x: false, mid: 1 });
  let armed = again ? 1 : 0; setTimeout(() => { armed = 1; }, 380); $('card').querySelectorAll('[data-p]').forEach(e => e.onclick = () => { if (!armed) return; run.take(e.dataset.p); run.cards = null; run.rerolls = 0; snd.pick(); buzz(12); closeOv(); perksRow(); run.next(); }); $('re').onclick = () => { if (run.free > 0) run.free--; else { run.fish -= cost; run.rerolls++; } run.cards = run.offer(); snd.tap(); saveRun(); cleared(d, 1); };
}
import { targetFor } from './run.js';
const nextTarget = () => targetFor(run.round + 1, run.bac);
function winner(d) { ov('Thắng chuyến rồi!', `<div class="port" data-cat="${run.team[run.maxT]}" data-z="170"></div><p class="box" style="text-align:center"><span class="t">Vượt đủ 12 ải ở Bậc ${run.bac}</span><br><span class="mut">Thưởng thắng chuyến đã cộng vào số cá nhặt được. ${run.bac < 12 ? `Bậc ${Math.min(12, run.bac + 1)} đã mở.` : 'Đây là bậc cao nhất.'}</span></p><div class="two"><button id="wh">Về nhà</button><button class="hot" id="wg">Đi tiếp vô tận</button></div>`, { x: false, mid: 1 }); cats(); persist(0); $('wh').onclick = () => { run.state = 'over'; endRun('win'); }; $('wg').onclick = () => { d.win = false; cleared(d, 1); }; }
function endRun(why) {
  if (!run) return; const r = run; if (r.mode === 'hanh') { run = null; return phieu.miniEnd(Math.round(r.total), `Bé to nhất cỡ ${r.maxT + 1}, combo cao nhất ${r.cmax}.`); } const z = r.mode === 'zen'; if (pending) { const st = S.st; S = fill(pending); pending = null; S.st.maxT = Math.max(S.st.maxT, st.maxT); }
  const rounds = z ? 0 : r.round - (r.won && why === 'win' ? 0 : 1); let fish = Math.floor(z ? Math.min(160, r.total / 90) : r.fish), extra = 0; if (r.mode === 'daily' && S.daily !== today()) { extra = rounds * 15; S.daily = today(); } const xp = z ? Math.round(r.merges * 0.14 + r.maxT * 2) : r.xp(), rec = z && r.total > S.st.zen;
  S.fish += fish + extra; S.st.fish += fish + extra; S.st.runs++; S.st.best = Math.max(S.st.best, r.total); if (z) S.st.zen = Math.max(S.st.zen, r.total); strays(); const x0 = S.xp / D.xpNeed(S.lv) * 100, ups = gainXP(xp); store(RKEY, null); persist(); run = null;
  if (S.set.b && session - reminded > 3600) { reminded = session; setTimeout(() => toast('Bạn chơi hơn 1 tiếng liền rồi. Uống miếng nước, nghỉ mắt chút, đàn mèo vẫn ở đây.'), 1200); }
  const near = !z && !r.won && r.target < Infinity && r.score / r.target > 0.6 ? `Còn thiếu ${fmt(r.target - r.score)} điểm nữa thôi.` : '';
  ov(z ? (rec ? 'Kỷ lục mới!' : 'Hộp đầy rồi') : why === 'win' ? 'Về nhà trong vinh quang' : `Dừng chân ở ải ${r.round}`, `<div class="row box"><div class="port" data-cat="${r.team[r.maxT]}" data-z="104"></div><div class="g"><span class="mut">Bé to nhất chuyến này</span><br><span class="t">${D.BREED[r.team[r.maxT]].n}, cỡ ${r.maxT + 1}</span><p class="mut">${near || `Combo cao nhất ${r.cmax}, ghép ${r.merges} lần.`}</p></div></div><div class="two"><div class="box" style="text-align:center"><span class="mut">Tổng điểm</span><div class="big" style="font-size:32px">${fmt(r.total)}</div></div><div class="box" style="text-align:center"><span class="mut">Cá mang về</span><div class="big pr" style="font-size:32px;display:flex;justify-content:center">${ic('fish')}${fmt(fish + extra)}</div></div></div><div class="box"><div class="row"><span class="t g">Sen ${S.lv}</span><span class="mut">+${xp} kinh nghiệm</span></div><div class="m" style="margin-top:6px"><i id="eX" style="width:${ups.length ? 0 : x0}%"></i></div></div>${ups.map(u => `<div class="box" style="background:var(--sun)"><span class="t">Lên cấp Sen ${u.lv}</span><p>Thưởng ${u.f} cá.${u.perks.length ? ' Bùa mới: ' + u.perks.map(p => p.n).join(', ') + '.' : ''}${u.boxes.length ? ' Hộp mới: ' + u.boxes.map(b => b.n).join(', ') + '.' : ''}</p></div>`).join('')}<div class="two"><button id="eH">Về nhà</button><button class="hot" id="eA">Chơi lại</button></div>`, { x: false, mid: 1 });
  cats(); if (ups.length) snd.star(); requestAnimationFrame(() => requestAnimationFrame(() => { if ($('eX')) $('eX').style.width = S.xp / D.xpNeed(S.lv) * 100 + '%'; })); $('eH').onclick = home; $('eA').onclick = () => { if (r.mode === 'daily') { const d = dailyOf(); start({ mode: 'daily', box: d.box, bac: 2, perks: d.perks, seed: today() }); } else start({ mode: r.mode, box: r.boxId, bac: r.bac }); };
}
function pauseMenu() { if (!run || run.state === 'over' || run.state === 'pick' || !$('ov').hidden) return; paused = true; if (solo()) return soloPause(); const e = Object.entries(run.p); ov('Tạm dừng', `<div class="two"><button id="pq">Kết thúc chuyến</button><button class="hot" data-x>Chơi tiếp</button></div><button id="ph">Về nhà, giữ nguyên ván này</button>${toggles()}<h3>Bùa trong chuyến</h3>${e.length ? e.map(([id]) => perkCard(id, 'div')).join('') : '<p class="mut">Chưa có lá nào. Qua mỗi ải bạn được chọn một lá.</p>'}`, { close: () => { paused = false; } }); wire(); let sure = 0; $('pq').onclick = () => { if (!sure) { sure = 1; $('pq').textContent = 'Chắc chưa? Chạm lần nữa'; return; } run.state = 'over'; paused = false; endRun('quit'); }; $('ph').onclick = () => { saveRun(); persist(); run = null; paused = false; home(); }; }
function soloPause() {
  const a = run.L && !run.L.cafe; ov('Tạm dừng', `<button class="hot" data-x>Chơi tiếp</button><div class="two"><button id="pr">Chơi lại từ đầu</button><button id="pm">${a ? 'Về bản đồ' : 'Dừng ván này'}</button></div>${toggles()}`, { close: () => { paused = false; } }); wire();
  $('pr').onclick = () => { paused = false; a ? phieu.play(run.L.n) : phieu.mini(phieu.mid); }; $('pm').onclick = () => { paused = false; const r = run; if (a) return phieu.map(r.L.n); r.state = 'over'; if (r.L) phieu.miniEnd(Math.round(r.score), `Phục vụ ${r.served} khách.`); else endRun('quit'); };
}
function miniPause() { if (!mini || mini.done || !$('ov').hidden) return; paused = true; ov('Tạm dừng', `<button class="hot" data-x>Chơi tiếp</button><div class="two"><button id="pr">Chơi lại từ đầu</button><button id="pm">Dừng ván này</button></div>${toggles()}`, { close: () => { paused = false; } }); wire(); $('pr').onclick = () => { paused = false; phieu.mini(phieu.mid); }; $('pm').onclick = () => { paused = false; mini.done = 1; mh.end(Math.round(mini.score), mini.fish || 0); }; }

// ---------- Phiêu lưu, góc trò chơi ----------
const mh = { W: 0, H: 0, dpr: 1, top: 70, g, burst: (x, y, n, sp, o) => burst(x, y, n, sp, o), say: (...a) => say(...a), buzz, prog, get team() { return S.team; }, end(s, f) { if (mini) phieu.miniEnd(s, f ? `Nhặt được ${f} cá dọc đường.` : '', f); },
  hud(o) { put('miS', fmt(o.score) + (o.unit || '')); put('miX', o.sub || ''); const tm = o.time != null; if (shown.tm !== tm) { shown.tm = tm; $('miB').parentElement.style.visibility = tm ? '' : 'hidden'; } if (tm) { $('miB').style.width = Math.max(0, Math.min(1, o.time)) * 100 + '%'; put('miT', String(Math.ceil(o.sec))); $('miT').style.color = o.sec < 10 ? 'var(--pink)' : ''; } $('miT').hidden = !tm && o.lives == null; if (o.lives != null) put('miT', ic('heart').repeat(Math.max(0, o.lives)), 1); } };
const upText = ups => ups.map(u => `<div class="box" style="background:var(--sun)"><span class="t">Lên cấp Sen ${u.lv}</span><p>Thưởng ${u.f} cá.${u.perks.length ? ' Bùa mới: ' + u.perks.map(p => p.n).join(', ') + '.' : ''}${u.boxes.length ? ' Hộp mới: ' + u.boxes.map(b => b.n).join(', ') + '.' : ''}</p></div>`).join('');
const only = v => { for (const i of ['home', 'play', 'pet', 'mini', 'map']) $(i).hidden = i !== v; $('c3').hidden = true; $('tip').hidden = true; $('banner').hidden = true; };
const phieu = new Phieu({
  S: () => S, ov, close: closeOv, cats: () => cats(), fmt, FISH, toast, persist, prog, gainXP, upText, home: () => home(), team: () => team(), trip: () => load(RKEY), setup: k => { mode = k; setup(); },
  resume() { const o = load(RKEY); try { run = Run.load(o, ev); enter(); } catch (e) { run = null; store(RKEY, null); setup(); } },
  view(v) { run = null; mini = null; paused = false; view = v; only(v); }, run(r) { run = r; r.on = ev; enter(); },
  revive() { closeOv(); run.revive().forEach(c => flying.push({ c, x: c.x, y: c.y, vx: (c.x - run.box.W / 2) * 2.4, vy: -620 - Math.random() * 300, l: 1.7 })); banner('Chơi tiếp!', '', 900); snd.pick(); },
  async mini(id) {
    let M; try { M = await import('./mini.js'); } catch (e) { toast('Chưa tải được trò này, bạn thử lại nhé'); return; } closeOv(); run = null; mini = null; paused = false; view = 'mini'; shown = {}; parts = []; floats = []; only('mini'); $('miN').textContent = D.MINI[id].n; $('miK').hidden = id !== 'noi'; $('miT').style.color = ''; size();
    Object.assign(mh, { W, H, dpr, top: $('mini').querySelector('.h1').getBoundingClientRect().bottom }); mini = new M.MINI[id](mh);
  },
});

const SW = [['s', 'Tiếng mèo và hiệu ứng'], ['m', 'Nhạc nền'], ['v', 'Rung nhẹ (điện thoại)'], ['n', 'Hiện số cỡ trên bụng mèo'], ['b', 'Nhắc nghỉ mắt sau mỗi giờ']];
const toggles = () => `<div class="box">${SW.map(([k, n]) => `<label class="sw" for="sw-${k}"><span>${n}</span><input type="checkbox" id="sw-${k}" ${S.set[k] ? 'checked' : ''}></label>`).join('')}</div>`;
const applySet = () => setAudio(S.set.s, S.set.m);
const wire = () => SW.forEach(([k]) => { $('sw-' + k).onchange = e => { S.set[k] = e.target.checked ? 1 : 0; shown.nx = ''; applySet(); persist(0); }; });
function settings() { ov('Cài đặt', toggles() + `<div class="box"><span class="t">Phím tắt trên máy tính</span><p class="mut">Mũi tên trái phải để ngắm, phím cách để thả. 1 lắc hộp, 2 đổi mèo, 3 nhấc gáy, P tạm dừng.</p></div><div class="box"><span class="t">Tiếng mèo</span><p class="mut">Cắt từ bản thu mèo thật trên Freesound của peridactyloptrix, philsapphire, tuberatanka, Jeanine2012 (CC0) và Kyster, dobroide, telesik (CC BY 3.0), đã nâng cao độ.</p></div><div class="box"><span class="t">Lưu tiến trình</span><p class="mut">${cloud && cloudOk ? 'Đang lưu theo tài khoản Claude của bạn, mở trên máy khác vẫn còn.' : 'Đang lưu trong trình duyệt này.'}</p></div><button id="rs">Xóa hết, chơi lại từ đầu</button>`); wire(); let sure = 0; $('rs').onclick = () => { if (sure++ < 1) { $('rs').textContent = 'Mất toàn bộ mèo và cá. Chạm lần nữa để xóa'; $('rs').className = 'hot'; return; } const e = S.epoch + 1; S = fresh(); S.epoch = e; run = null; store(RKEY, null); persist(); home(); }; }
function claimJar(quiet) { const n = idleNow(); S.jar = Date.now(); S.fish += n; S.st.fish += n; persist(); if (!quiet && n) { snd.fish(); burst((W / 2) / room.s + room.x, room.H * 0.4, 20, 260, { c: ['#ffd25e', '#fff'], k: 'star' }); toast(`Nhận ${n} cá đàn mèo nhặt giúp`); homeBar(); } }

// ---------- nuôi mèo (tải khi cần) ----------
let petL = 0, petWant = null;
async function openPet() {
  if (petL) return; petL = 1; unlock(); snd.tap(); $('goPet').innerHTML = ic('cat') + 'Chờ bé…';
  try {
    const m = await import('./pet.js'); if (!S.pet) S.pet = m.freshPet(); S.pet = { ...m.freshPet(), ...S.pet }; if (petWant) { const P = S.pet, o = D.BREED[P.coat]; if (!P.name || P.name === 'Cam' || (o && P.name === o.n)) P.name = D.BREED[petWant.coat].n; Object.assign(P, petWant); petWant = null; } $('pet').hidden = false; $('c3').hidden = false;
    if (!petM) { const o = $('c3'), n = o.cloneNode(); o.replaceWith(n); n.addEventListener('webglcontextlost', e => { e.preventDefault(); petM = null; if (view === 'pet') { home(); toast('Máy vừa tạm ngắt hình 3D, bạn mở lại Nuôi mèo nhé'); } }); }
    if (!petM) petM = new m.PetMode({ S: () => S, persist, burst, say, fx: drawFx, g2: () => g, toast, buzz, prog, home, ov, cats, today, close: closeOv });
    view = 'pet'; parts = []; floats = []; $('home').hidden = true; petM.enter(); persist(0);
  } catch (e) { console.warn(e); $('pet').hidden = true; $('c3').hidden = true; toast(/webgl/i.test(e.message) ? 'Máy này chưa mở được bé mèo 3D' : 'Chưa tải được bé mèo, bạn thử lại nhé'); view = 'home'; homeBar(); }
  petL = 0;
}

// ---------- khởi động ----------
$('hFishI').innerHTML = ic('fish'); $('bSet').innerHTML = ic('gear'); $('bPause').innerHTML = ic('pause'); document.querySelectorAll('nav button').forEach((b, i) => { b.querySelector('.x').outerHTML = ic(['door', 'cat', 'sofa', 'cup'][i]); b.onclick = () => { snd.tap(); ({ adopt, team, decor, book })[b.dataset.s](); }; });
$('goPet').onclick = openPet; $('bSet').onclick = settings; $('hQ').onclick = () => book(); $('jar').onclick = () => claimJar();
$('go').onclick = () => { unlock(); snd.tap(); if (!S.st.runs && !load(RKEY)) start({ mode: 'trip', box: 'carton', bac: 1 }); else phieu.hub(); };
$('mpX').innerHTML = ic('home'); $('mpX').onclick = () => { snd.tap(); home(); }; $('miP').innerHTML = ic('pause'); $('miP').onclick = () => miniPause(); $('miK').innerHTML = ic('shake') + 'Lắc'; $('miK').onclick = () => mini && mini.shake && mini.shake();
document.addEventListener('visibilitychange', () => { pauseAudio(document.hidden); if (document.hidden) { if (run) saveRun(); persist(0); flush(); if (run && view === 'play' && $('ov').hidden) pauseMenu(); if (view === 'mini') miniPause(); } });
addEventListener('pagehide', () => { if (run) saveRun(); store(KEY, S); }); addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 350)); document.addEventListener('gesturestart', e => e.preventDefault()); setInterval(() => { if (view === 'home' && $('ov').hidden) homeBar(); else if (run) persist(0); }, 20000);
function boot(d) {
  S = fill(d?.S && (d.S.rev >= (load(KEY)?.rev || 0)) ? d.S : load(KEY)); if (d?.R) store(RKEY, d.R); applySet(); home(); size(); if (d?.R && d.play) { try { run = Run.load(d.R, ev); enter(); pauseMenu(); } catch (e) { run = null; } } last = performance.now(); requestAnimationFrame(frame); linkCloud();
  document.fonts?.ready.then(() => layout()); window.claude?.hot?.snapshot?.(() => ({ S, R: run && !solo() && run.state !== 'over' ? run.save() : null, play: view === 'play' }));
}
window.__game = { // dùng khi thử nghiệm
   get run() { return run; }, get S() { return S; }, get pet() { return petM; }, get mini() { return mini; }, phieu, get flock() { return flock; }, drawHome, get room() { return room; }, openPet, ev, home, setS(s) { S = fill(s); home(); }, start };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
