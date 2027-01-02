// Toàn bộ hình vẽ của game, vẽ bằng mã trên canvas (không dùng ảnh ngoài)
import { BREED } from './data.js';
import { NV, rng } from './run.js';

export const INK = '#33203a', TAU = Math.PI * 2;
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lite = (c, t) => mix(c, '#ffffff', t), dark = (c, t) => mix(c, '#2a1236', t);
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const CO = Array.from({ length: NV }, (_, i) => Math.cos(i / NV * TAU)), SI = Array.from({ length: NV }, (_, i) => Math.sin(i / NV * TAU));

// ---------- thân mèo lỏng: viền mềm bị ép bởi tường và hàng xóm ----------
const tmp = new Float32Array(NV), tm2 = new Float32Array(NV);
export function soften(c, planes, dt) {
  const R = c.r, base = R * 1.045; let sum = 0; const sp = Math.hypot(c.vx || 0, c.vy || 0), st = Math.min(0.2, sp / 5200), ang = Math.atan2(c.vy || 0, c.vx || 0);
  const lim = i => { let m = 1e9; for (const p of planes) { const k = CO[i] * p[2] + SI[i] * p[3]; if (k > 0.05) { const q = p[1] / k; if (q < m) m = q; } } return m; };
  for (let i = 0; i < NV; i++) { const l = tm2[i] = lim(i), v = Math.min(base, l); sum += v * v; }
  const grow = Math.min(1.27, Math.sqrt(base * base * NV / sum));
  for (let i = 0; i < NV; i++) { let b = base * grow; if (st > 0.01) { const a = i / NV * TAU - ang, k = Math.cos(a); b *= 1 + st * (k * k * 1.6 - 0.7); } tmp[i] = Math.max(R * 0.55, Math.min(b, tm2[i])); }
  if (c.from) { // vừa nhập: viền ban đầu là hình hai bé dính vào nhau
    const f = c.from; for (let i = 0; i < NV; i++) { let m = R * 0.6; for (let q = 0; q < 6; q += 3) { const dx = f[q], dy = f[q + 1], r = f[q + 2], b = CO[i] * dx + SI[i] * dy, d = b * b - (dx * dx + dy * dy) + r * r; if (d > 0) m = Math.max(m, b + Math.sqrt(d)); } c.c[i] = m; c.v[i] = 0; } c.from = null;
  }
  const h = Math.min(dt, 0.033), n = h > 0.02 ? 3 : 2, s = h / n;
  for (let k = 0; k < n; k++) for (let i = 0; i < NV; i++) {
    const p = (i + NV - 1) % NV, q = (i + 1) % NV, tg = tmp[i] * 0.6 + (tmp[p] + tmp[q]) * 0.2;
    c.v[i] += ((tg - c.c[i]) * 620 + (c.c[p] + c.c[q] - 2 * c.c[i]) * 340) * s; c.v[i] *= Math.exp(-13 * s); c.c[i] = Math.max(R * 0.4, c.c[i] + c.v[i] * s);
  }
  c.sq = 1 / grow;
}
export const plane = (ang, d) => [ang, d, Math.cos(ang), Math.sin(ang)];
function pathOf(g, x, y, c, r, fluffy) {
  const px = [], py = []; const n = fluffy ? NV * 2 : NV;
  for (let i = 0; i < n; i++) {
    if (fluffy) { const a = i >> 1, b = (a + 1) % NV, odd = i & 1, q = odd ? (c[a] + c[b]) / 2 + r * 0.055 : c[a] - r * 0.012, an = i / n * TAU; px.push(x + Math.cos(an) * q); py.push(y + Math.sin(an) * q); }
    else { px.push(x + CO[i] * c[i]); py.push(y + SI[i] * c[i]); }
  }
  g.beginPath(); g.moveTo((px[n - 1] + px[0]) / 2, (py[n - 1] + py[0]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2); } g.closePath();
}

// ---------- bộ lông ----------
const skins = new Map();
const line = (g, col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); g.stroke(); };
const oval = (g, col, x, y, a, b, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
function blob(g, col, x, y, r, R) { g.fillStyle = col; g.beginPath(); const n = 7, p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (0.78 + R() * 0.45); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); p.forEach((a, i) => { const b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }); g.fill(); }
const lin = (g, y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
const rad = (g, x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
function skin(id, px) {
  const S = Math.min(640, Math.max(48, Math.ceil(px * 2.6 / 24) * 24)), key = id + S; let k = skins.get(key); if (k) return k;
  const c = BREED[id].c, C = cv(S, S), g = C.getContext('2d'), R = rng(id.length * 977 + id.charCodeAt(0) * 131 + id.charCodeAt(1)), P = c.p;
  g.translate(S / 2, S / 2); g.scale(S / 2.6, S / 2.6);
  const all = f => { g.fillStyle = f; g.fillRect(-1.3, -1.3, 2.6, 2.6); };
  all(lin(g, -1.1, 1.2, lite(c.b, 0.16), c.b, dark(c.b, 0.1)));
  const belly = (a = 0.62, b = 0.5) => oval(g, c.w, 0, 0.92, a, b);
  const muzz = () => { oval(g, c.w, -0.13, 0.16, 0.22, 0.17); oval(g, c.w, 0.13, 0.16, 0.22, 0.17); };
  const tab = (w, bold) => {
    line(g, c.d, w, [0, -1.1, 0, -0.8, 0, -0.56]); line(g, c.d, w, [-0.24, -1.05, -0.22, -0.8, -0.17, -0.62]); line(g, c.d, w, [0.24, -1.05, 0.22, -0.8, 0.17, -0.62]);
    for (const s of [-1, 1]) for (let i = 0; i < (bold ? 4 : 3); i++) { const y = -0.16 + i * 0.3; line(g, c.d, w * (bold ? 1.15 : 1), [s * 1.2, y - 0.1, s * 0.9, y - 0.02, s * (0.72 - (i === 0 ? -0.04 : i * 0.03)), y + 0.07]); }
  };
  if (P === 'solid') { belly(); muzz(); }
  if (P === 'tabby') { belly(); muzz(); tab(0.12); }
  if (P === 'bac') { all(lin(g, -1.1, 1.2, mix(c.b, c.d, 0.32), c.b, lite(c.b, 0.55), c.w)); for (const s of [-1, 1]) { oval(g, rad(g, s * 0.42, 0.28, 0.5, c.w, 'rgba(255,255,255,0)'), s * 0.42, 0.28, 0.5, 0.5); } belly(0.8, 0.62); muzz(); g.globalAlpha = 0.72; tab(0.085); g.globalAlpha = 1; }
  if (P === 'tiger') { belly(0.7, 0.55); muzz(); oval(g, c.w, -0.62, 0.16, 0.2, 0.17); oval(g, c.w, 0.62, 0.16, 0.2, 0.17); tab(0.13, 1); }
  if (P === 'cow') { blob(g, c.d, -0.72, -0.72, 0.52, R); blob(g, c.d, 0.95, 0.1, 0.42, R); blob(g, c.d, -0.5, 0.95, 0.36, R); blob(g, c.d, 0.3, -1.05, 0.22, R); }
  if (P === 'calico') { blob(g, c.d, -0.66, -0.66, 0.56, R); blob(g, '#40363c', 0.68, -0.78, 0.5, R); blob(g, '#40363c', -0.95, 0.5, 0.36, R); blob(g, c.d, 0.85, 0.62, 0.42, R); }
  if (P === 'tortie') { for (let i = 0; i < 26; i++) blob(g, R() < 0.6 ? c.d : lite(c.d, 0.3), (R() - 0.5) * 2.2, (R() - 0.5) * 2.2, 0.08 + R() * 0.15, R); belly(0.4, 0.3); }
  if (P === 'point' && c.mk) { const d0 = c.d + '00'; all(lin(g, -1.1, 1.2, mix(c.b, c.d, 0.16), c.b, lite(c.b, 0.12), c.b)); belly(0.7, 0.5); for (const [x, y, q, a, b] of [[-0.36, -0.05, 0.42, 1, 0.9], [0.36, -0.05, 0.42, 1, 0.9], [0, 0.12, 0.46, 1, 0.86], [0, 0.02, 0.4, 1, 0.8]]) { g.save(); g.translate(x, y); g.scale(a, b); g.fillStyle = rad(g, 0, 0, q, c.d, c.d, c.d + 'cc', d0); g.fillRect(-q, -q, q * 2, q * 2); g.restore(); } }
  else if (P === 'point') { all(rad(g, 0, 0.05, 1.3, c.d, mix(c.d, c.b, 0.55), c.b, c.b, dark(c.b, 0.06))); belly(0.55, 0.36); }
  if (P === 'panda') { oval(g, c.d, -0.4, -0.08, 0.27, 0.31, 0.5); oval(g, c.d, 0.4, -0.08, 0.27, 0.31, -0.5); g.fillStyle = c.d; g.beginPath(); g.ellipse(0, 1.3, 1.5, 0.72, 0, 0, TAU); g.fill(); oval(g, c.w, 0, 1.12, 0.5, 0.4); }
  if (P === 'tux') { g.fillStyle = c.w; g.beginPath(); g.moveTo(0, -0.42); g.quadraticCurveTo(0.12, -0.05, 0.42, 0.18); g.quadraticCurveTo(0.7, 0.6, 0.6, 1.3); g.lineTo(-0.6, 1.3); g.quadraticCurveTo(-0.7, 0.6, -0.42, 0.18); g.quadraticCurveTo(-0.12, -0.05, 0, -0.42); g.fill(); }
  if (P === 'mask') { g.fillStyle = c.w; g.beginPath(); g.ellipse(0, -0.1, 0.74, 0.25, 0, 0, TAU); g.fill(); line(g, c.d, 0.06, [-0.9, 0.5, 0, 0.72, 0.9, 0.5]); line(g, c.d, 0.06, [-0.8, 0.78, 0, 0.98, 0.8, 0.78]); }
  if (P === 'spots') { belly(); for (let i = 0; i < 40; i++) { const a = R() * TAU, d = 0.62 + R() * 0.55, x = Math.cos(a) * d, y = Math.sin(a) * d; if (y > 0.5 && Math.abs(x) < 0.5) continue; const s = 0.07 + R() * 0.05; g.strokeStyle = c.d; g.lineWidth = 0.05; g.fillStyle = mix(c.b, c.d, 0.3); g.beginPath(); g.ellipse(x, y, s, s * 0.8, a, 0.4, TAU - 0.5); g.fill(); g.stroke(); } muzz(); line(g, c.d, 0.07, [-0.12, -0.8, -0.1, -0.7, -0.1, -0.58]); line(g, c.d, 0.07, [0.12, -0.8, 0.1, -0.7, 0.1, -0.58]); }
  if (P === 'gold') { all(lin(g, -1, 1.1, '#fff4b8', c.b, c.d, '#ffd968')); belly(0.55, 0.4); muzz(); g.globalAlpha = 0.5; g.save(); g.rotate(-0.6); g.fillStyle = '#fff'; g.fillRect(-0.55, -1.6, 0.18, 3.2); g.fillRect(-0.28, -1.6, 0.07, 3.2); g.restore(); g.globalAlpha = 1; }
  if (P === 'pearl') { const q = g.createLinearGradient(-1, -1, 1, 1);['#ffffff', '#ffe3f1', '#e5e0ff', '#dcf6ff', '#ffffff'].forEach((s, i) => q.addColorStop(i / 4, s)); all(q); belly(0.5, 0.35); }
  if (P === 'ghost') { all(lin(g, -1, 1.2, '#f4faff', c.b, c.d)); for (let i = 0; i < 7; i++) oval(g, 'rgba(255,255,255,.55)', (R() - 0.5) * 1.8, 0.2 + R() * 0.9, 0.05 + R() * 0.06, 0.05 + R() * 0.06); }
  if (P === 'metal') { all(lin(g, -1, 1.1, '#f4f8fb', c.b, '#aab7c4', c.d)); line(g, c.d, 0.035, [-1.3, 0.42, 0, 0.56, 1.3, 0.42]); line(g, c.d, 0.035, [0, 0.5, 0, 0.9, 0, 1.3]); for (const x of [-0.75, -0.3, 0.3, 0.75]) oval(g, c.d, x, 0.68 - Math.abs(x) * 0.1, 0.045, 0.045); g.fillStyle = '#26323d'; g.beginPath(); g.roundRect(-0.66, -0.34, 1.32, 0.5, 0.22); g.fill(); }
  if (P === 'wave') { for (const [y, col] of [[0.3, lite(c.d, 0.35)], [0.55, c.d], [0.82, dark(c.d, 0.25)]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-1.3, 1.3); g.lineTo(-1.3, y); for (let x = -1.3; x < 1.3; x += 0.52) g.bezierCurveTo(x + 0.16, y - 0.2, x + 0.34, y - 0.12, x + 0.36, y + 0.02), g.quadraticCurveTo(x + 0.45, y + 0.1, x + 0.52, y); g.lineTo(1.3, 1.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.045; g.stroke(); } }
  if (P === 'candy') { all(lin(g, -1, 1, '#ff9fd0', '#ffd0e8', '#cdeaff', '#8fd6ff')); for (let i = 0; i < 22; i++) { g.fillStyle = ['#ffef8a', '#fff', '#b7f5cf', '#ff86b8'][i % 4]; g.save(); g.translate((R() - 0.5) * 2.1, (R() - 0.5) * 2.1); g.rotate(R() * 3); g.beginPath(); g.roundRect(-0.07, -0.022, 0.14, 0.044, 0.02); g.fill(); g.restore(); } belly(0.5, 0.35); }
  if (P === 'scale') { g.strokeStyle = c.d; g.lineWidth = 0.035; for (let y = -1.1; y < 1.2; y += 0.2) for (let x = -1.3 + (Math.round(y * 5) & 1 ? 0.14 : 0); x < 1.3; x += 0.28) { g.beginPath(); g.arc(x, y, 0.15, 0.1, Math.PI - 0.1); g.stroke(); } g.fillStyle = c.w; g.beginPath(); g.ellipse(0, 1.05, 0.58, 0.72, 0, 0, TAU); g.fill(); for (let y = 0.5; y < 1.2; y += 0.17) line(g, dark(c.w, 0.18), 0.03, [-0.5, y, 0, y + 0.07, 0.5, y]); muzz(); }
  if (P === 'bread') { all(lin(g, -1.1, 1.2, '#eab068', c.b, c.d)); for (const x of [-0.5, 0, 0.5]) { g.save(); g.translate(x, -0.72 + Math.abs(x) * 0.2); g.rotate(0.45); oval(g, c.w, 0, 0, 0.1, 0.25); g.restore(); } belly(0.6, 0.36); g.globalAlpha = 0.5; for (let i = 0; i < 26; i++) oval(g, '#ffe9bf', (R() - 0.5) * 2.2, (R() - 0.5) * 2.2, 0.02, 0.02); g.globalAlpha = 1; }
  if (P === 'lava') { for (let i = 0; i < 8; i++) { let a = i / 8 * TAU + 0.2, x = Math.cos(a) * 1.25, y = Math.sin(a) * 1.25; const p = [x, y]; for (let k = 0; k < 2; k++) { a += (R() - 0.5) * 0.9; p.push(x - Math.cos(a) * 0.13, y - Math.sin(a) * 0.1); x -= Math.cos(a) * 0.27; y -= Math.sin(a) * 0.25; p.push(x, y); } line(g, '#c93a1e', 0.12, p); line(g, '#ff8b2e', 0.07, p); line(g, '#ffe07a', 0.025, p); } }
  if (P === 'moon') { all(rad(g, -0.4, -0.5, 2, '#fffdf0', c.b, c.d)); for (const [x, y, r] of [[-0.7, -0.6, 0.17], [0.75, -0.5, 0.12], [0.62, 0.68, 0.21], [-0.72, 0.6, 0.13], [0.1, 0.86, 0.1], [0.05, -0.86, 0.1]]) { oval(g, c.d, x, y, r, r * 0.9); oval(g, mix(c.d, c.b, 0.55), x + 0.025, y + 0.03, r * 0.8, r * 0.7); } }
  if (P === 'galaxy') { const q = g.createLinearGradient(-1, -1, 1, 1);['#231a5e', '#4a35a8', '#b04cc0', '#ff7fae'].forEach((s, i) => q.addColorStop(i / 3, s)); all(q); g.globalAlpha = 0.5; for (let i = 0; i < 90; i++) { const t = i / 90, a = t * 9, d = t * 1.25; for (const s of [0, Math.PI]) oval(g, i % 3 ? '#ffd1f2' : '#8ff0ff', Math.cos(a + s) * d + (R() - 0.5) * 0.12, Math.sin(a + s) * d * 0.7 + (R() - 0.5) * 0.12, 0.035, 0.03); } g.globalAlpha = 1; for (let i = 0; i < 46; i++) { const s = 0.008 + R() * 0.02; oval(g, '#fff', (R() - 0.5) * 2.4, (R() - 0.5) * 2.4, s, s); } }
  if (P === 'rainbow') { ['#ff6b81', '#ffa04d', '#ffdf57', '#7fd97a', '#5cbcff', '#a98bff'].forEach((s, i) => { g.strokeStyle = s; g.lineWidth = 0.135; g.beginPath(); g.arc(0, 0.62, 1.72 - i * 0.13, Math.PI, TAU); g.stroke(); }); for (const s of [-1, 1]) { oval(g, '#fff', s * 0.92, 0.72, 0.36, 0.26); oval(g, '#fff', s * 0.6, 0.86, 0.34, 0.26); } }
  if (P === 'sun') { all(rad(g, 0, 0, 1.35, '#fff3b0', '#ffdc5c', c.b, c.d)); belly(0.5, 0.3); }
  if (P === 'hole') { all(rad(g, 0, 0, 1.3, '#0d0914', '#1d1630', '#2f2148')); g.save(); g.rotate(-0.25); for (const [w, col] of [[0.34, 'rgba(255,110,60,.55)'], [0.2, '#ff9a3c'], [0.08, '#fff0b8']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0.5, 1.35, 0.3, 0, 0, TAU); g.stroke(); } g.restore(); for (let i = 0; i < 24; i++) oval(g, '#fff', (R() - 0.5) * 2.3, -0.3 - R() * 0.8, 0.013, 0.013); }
  // khối sáng tối: ánh sáng từ trên trái
  g.fillStyle = lin(g, 0.1, 1.15, 'rgba(60,20,80,0)', 'rgba(60,20,80,.2)'); g.fillRect(-1.3, -1.3, 2.6, 2.6);
  const q = g.createRadialGradient(-0.45, -0.62, 0.02, -0.45, -0.62, 0.62); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1.3, -1.3, 2.6, 2.6);
  skins.set(key, C); return C;
}

// ---------- vẽ một bé ----------
// o: {b giống, x, y, r, c viền, mood, look:[x,y], gold, num, tail, scale(px mỗi đơn vị), t}
const LOAF = new Float32Array(NV).map((_, i) => { const y = SI[i]; return y > 0.5 ? Math.min(1.04, 0.86 / y) : 1; });
export function drawCat(g, o) {
  const B = BREED[o.b], c = B.c, r = o.r, x = o.x, y = o.y, t = o.t || 0, px = r * (o.scale || 1);
  let C = o.c; if (!C) { C = tm2; for (let i = 0; i < NV; i++) C[i] = LOAF[i] * r; }
  const at = a => { const f = ((a / TAU * NV) % NV + NV) % NV, i = f | 0, k = f - i; return C[i] * (1 - k) + C[(i + 1) % NV] * k; };
  const up = at(-Math.PI / 2), dn = at(Math.PI / 2), rt = at(0), lf = at(Math.PI), lw = Math.max(1.3, Math.min(r * 0.062, 4.6)), out = c.dk ? '#1d1024' : INK;
  const sx = (rt + lf) / 2 / r, sy = (up + dn) / 2 / r, cx = x + (rt - lf) / 2, cy = y + (dn - up) / 2;
  g.save(); if (c.p === 'ghost') g.globalAlpha *= 0.86; g.lineJoin = 'round'; g.lineCap = 'round';
  if (c.a === 'rays') { g.fillStyle = '#ffb02e'; g.strokeStyle = out; g.lineWidth = lw * 0.8; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.25, q = at(a); g.beginPath(); g.moveTo(x + Math.cos(a - 0.13) * q * 0.96, y + Math.sin(a - 0.13) * q * 0.96); g.lineTo(x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q * 1.15); g.lineTo(x + Math.cos(a + 0.13) * q * 0.96, y + Math.sin(a + 0.13) * q * 0.96); g.stroke(); g.fill(); } }
  // đuôi (khi ở nhà)
  if (o.tail) { const s = o.flip ? -1 : 1, sw = Math.sin(t * 2 + (o.seed || 0) * 9) * r * 0.22, bx = x + s * r * 0.75, by = y + dn * 0.72; for (const [w, col] of [[r * 0.3 + lw * 2, out], [r * 0.3, c.p === 'point' || c.p === 'panda' || c.p === 'cow' ? c.d : c.b]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(bx + s * r * 0.75, by, bx + s * r * 0.45 + sw * 0.4, by - r * 0.95, bx + s * r * 0.8 + sw, by - r * 1.15); g.stroke(); } if (c.p === 'tabby' || c.p === 'tiger' || c.p === 'bac') { g.strokeStyle = c.d; g.lineWidth = r * 0.3; g.lineCap = 'butt'; g.beginPath(); g.moveTo(bx + s * r * 0.8 + sw, by - r * 1.22); g.lineTo(bx + s * r * 0.71 + sw * 0.85, by - r * 0.98); g.stroke(); g.lineCap = 'round'; } }
  // tai
  const earC = c.p === 'point' || c.p === 'panda' || c.p === 'cow' ? c.d : c.p === 'calico' ? null : c.p === 'metal' ? '#9fadba' : c.p === 'galaxy' ? '#33267d' : c.p === 'candy' ? '#ff9fd0' : c.p === 'rainbow' ? '#ff6b81' : c.p === 'hole' ? '#1d1630' : c.p === 'bread' ? '#dd9c54' : c.b;
  const er = c.p === 'panda';
  if (!c.tc) for (const s of [-1, 1]) {
    const a = -Math.PI / 2 + s * 0.64, a1 = a - 0.36, a2 = a + 0.36, q = at(a), sq = Math.min(1, q / r), tip = q + r * (0.54 * sq - 0.06) * (o.mood === 'wow' ? 1.12 : 1), ta = a + s * (0.02 + (1 - sq) * 0.6) + (o.look ? o.look[0] * 0.03 : 0);
    const X = (an, d) => x + Math.cos(an) * d, Y = (an, d) => y + Math.sin(an) * d, col = earC || (s < 0 ? c.d : '#40363c');
    g.beginPath();
    if (er) g.arc(X(a, q * 1.02), Y(a, q * 1.02), r * 0.27, 0, TAU);
    else { g.moveTo(X(a1, at(a1) * 0.9), Y(a1, at(a1) * 0.9)); const e = r * 0.045, cq = q + (tip - q) * 0.42; g.quadraticCurveTo(X(a1 + 0.06, cq), Y(a1 + 0.06, cq), X(ta - 0.03, tip - e), Y(ta - 0.03, tip - e)); g.quadraticCurveTo(X(ta, tip), Y(ta, tip), X(ta + 0.03, tip - e), Y(ta + 0.03, tip - e)); g.quadraticCurveTo(X(a2 - 0.06, cq), Y(a2 - 0.06, cq), X(a2, at(a2) * 0.9), Y(a2, at(a2) * 0.9)); }
    g.fillStyle = col; g.strokeStyle = out; g.lineWidth = lw * 2; g.stroke(); g.fill();
    if (!er && px > 11) { g.fillStyle = c.dk ? '#a8697f' : c.p === 'metal' ? '#2fe0d0' : '#ff9fa8'; g.beginPath(); const i1 = a - 0.17, i2 = a + 0.17; g.moveTo(X(i1, q * 0.95), Y(i1, q * 0.95)); const iq = q + (tip - q) * 0.72, ic = q + (tip - q) * 0.3; g.quadraticCurveTo(X(i1 + 0.03, ic), Y(i1 + 0.03, ic), X(ta, iq), Y(ta, iq)); g.quadraticCurveTo(X(i2 - 0.03, ic), Y(i2 - 0.03, ic), X(i2, q * 0.95), Y(i2, q * 0.95)); g.fill(); }
  }
  if (c.a === 'horn') for (const s of [-1, 1]) { const a = -Math.PI / 2 + s * 0.28, q = at(a); g.beginPath(); g.moveTo(x + Math.cos(a - 0.09) * q * 0.95, y + Math.sin(a - 0.09) * q * 0.95); g.quadraticCurveTo(x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q * 1.25, x + Math.cos(a + s * 0.12) * q * 1.32, y + Math.sin(a + s * 0.12) * q * 1.34); g.quadraticCurveTo(x + Math.cos(a + 0.1) * q * 1.12, y + Math.sin(a + 0.1) * q * 1.12, x + Math.cos(a + 0.1) * q * 0.95, y + Math.sin(a + 0.1) * q * 0.95); g.fillStyle = '#ffe08a'; g.strokeStyle = out; g.lineWidth = lw * 1.6; g.stroke(); g.fill(); }
  if (c.a === 'antenna') { const q = at(-Math.PI / 2); g.strokeStyle = out; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x, y - q - r * 0.2); g.stroke(); g.beginPath(); g.arc(x, y - q - r * 0.26, r * 0.085, 0, TAU); g.fillStyle = Math.sin(t * 4) > 0 ? '#ff4f6b' : '#ffd25e'; g.stroke(); g.fill(); }
  if (c.a === 'mane') { g.fillStyle = c.d; g.strokeStyle = out; g.lineWidth = lw * 2; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = at(a) * 1.03; g.moveTo(x + Math.cos(a) * q + r * 0.13, y + Math.sin(a) * q); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.13, 0, TAU); } g.stroke(); g.fill(); }
  // thân
  pathOf(g, x, y, C, r, c.f && px > 24);
  g.save(); g.clip(); const S = skin(o.b, px), w = r * 2.6 * sx, h = r * 2.6 * sy; g.drawImage(S, cx - w / 2, cy - h / 2, w, h);
  if (c.a === 'ao') shirt(g, cx, cy, r * sx, r * sy, px, out, lw);
  if (c.a === 'mane') { oval(g, c.b, x, y + r * 0.02, r * 0.78 * sx, r * 0.72 * sy); oval(g, c.w, x, y + r * 0.2, r * 0.36, r * 0.22); g.globalAlpha = 0.25; oval(g, '#fff', x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.16, -0.5); g.globalAlpha = 1; }
  if (o.gold) { const k = ((t * 0.7 + (o.seed || 0) * 3) % 2.2) - 0.6; g.globalAlpha = 0.34; g.fillStyle = '#ffd32e'; g.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); g.globalAlpha = 0.75; g.translate(x + (k * 2 - 1) * r * 1.2, y); g.rotate(0.5); g.fillStyle = '#fff'; g.fillRect(-r * 0.13, -r * 2, r * 0.26, r * 4); g.fillRect(r * 0.2, -r * 2, r * 0.07, r * 4); }
  g.restore();
  // chân trước
  if (px > 15) { const py = y + dn - r * 0.1, pc = c.p === 'point' || c.p === 'panda' ? c.d : c.p === 'tux' || c.p === 'tabby' || c.p === 'calico' || c.p === 'bac' ? c.w : lite(c.b, 0.18); g.lineWidth = lw * 0.9; g.strokeStyle = out; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.27, py, r * 0.17, r * 0.115, 0, Math.PI * 0.98, TAU * 1.01); g.fillStyle = pc; g.fill(); g.stroke(); } }
  g.strokeStyle = o.gold ? '#8a5200' : out; g.lineWidth = lw; pathOf(g, x, y, C, r, c.f && px > 24); g.stroke();
  if (c.tc) for (const s of [-1, 1]) { // tai cụp: vành gập xuống trước trán
    const a = -Math.PI / 2 + s * 0.67, q = at(a), up2 = o.mood === 'wow' ? 1.3 : 1.2, X = (an, d) => x + Math.cos(an) * d, Y = (an, d) => y + Math.sin(an) * d, w = 0.31, tp = a + s * 0.07, col = c.p === 'point' ? c.d : mix(c.b, c.d, 0.3);
    const flap = () => { g.beginPath(); g.moveTo(X(a - w, q * 0.96), Y(a - w, q * 0.96)); g.bezierCurveTo(X(a - w * 0.75, q * up2), Y(a - w * 0.75, q * up2), X(a + w * 0.75, q * up2), Y(a + w * 0.75, q * up2), X(a + w, q * 0.96), Y(a + w, q * 0.96)); g.quadraticCurveTo(X(a + w * 0.62, q * 0.84), Y(a + w * 0.62, q * 0.84), X(tp + 0.05, q * 0.765), Y(tp + 0.05, q * 0.765)); g.quadraticCurveTo(X(tp, q * 0.735), Y(tp, q * 0.735), X(tp - 0.05, q * 0.765), Y(tp - 0.05, q * 0.765)); g.quadraticCurveTo(X(a - w * 0.62, q * 0.84), Y(a - w * 0.62, q * 0.84), X(a - w, q * 0.96), Y(a - w, q * 0.96)); g.closePath(); };
    flap(); g.fillStyle = col; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.26)'; g.beginPath(); g.ellipse(X(a, q * 1.06), Y(a, q * 1.06), r * 0.24, r * 0.075, a + Math.PI / 2, 0, TAU); g.fill(); g.restore(); flap(); g.strokeStyle = o.gold ? '#8a5200' : out; g.lineWidth = lw; g.stroke();
  }
  // mặt
  const L = o.look || [0, 0], fx = x + L[0] * r * 0.07 + (rt - lf) * 0.12, fy = y + L[1] * r * 0.05 + (dn - up) * 0.2, k = Math.min(1.06, Math.max(0.8, (sx + sy) / 2)) * (c.a === 'mane' ? 0.86 : 1), F = r * k, ink = c.dk ? '#fff1dd' : out, m = o.mood || 'open';
  g.translate(fx, fy - (c.p === 'point' ? 0 : 0)); g.scale(F, F);
  const ex = 0.37, ey = -0.07; g.lineCap = 'round';
  if (px > 8) { g.globalAlpha *= 0.55; oval(g, '#ff7d8d', -0.6, 0.15, 0.14, 0.085); oval(g, '#ff7d8d', 0.6, 0.15, 0.14, 0.085); g.globalAlpha /= 0.55; }
  const closed = c.p === 'metal' ? '#2fe0d0' : c.p === 'mask' ? '#2a1236' : c.p === 'panda' || c.p === 'point' ? '#fff1dd' : ink;
  if (m === 'happy' || m === 'sleep' || o.blink) {
    g.strokeStyle = closed; g.lineWidth = 0.085; for (const s of [-1, 1]) { g.beginPath(); if (m === 'happy') g.arc(s * ex, ey + 0.08, 0.14, Math.PI * 1.1, Math.PI * 1.9); else g.arc(s * ex, ey - 0.03, 0.14, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); }
  } else if (m === 'squish') {
    g.strokeStyle = closed; g.lineWidth = 0.085; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * (ex + 0.1), ey - 0.11); g.lineTo(s * (ex - 0.1), ey); g.lineTo(s * (ex + 0.1), ey + 0.11); g.stroke(); }
  } else {
    const big = c.e, wow = m === 'wow', eh = wow ? 0.22 : 0.2;
    for (const s of [-1, 1]) {
      const X = s * ex, iris = big || '#4a2f52';
      if (px > 10 || c.dk) { oval(g, c.p === 'metal' ? '#0f1a22' : out, X, ey, 0.185, eh + 0.03); oval(g, iris, X, ey, 0.155, eh); }
      const pw = big ? (wow ? 0.06 : 0.105) : 0.13; oval(g, c.p === 'metal' ? '#d9fffb' : '#1b0f22', X + L[0] * 0.035, ey + L[1] * 0.04, pw, eh * (wow ? 0.5 : 0.84));
      oval(g, '#fff', X - 0.05 + L[0] * 0.02, ey - 0.08, 0.052, 0.06); if (px > 20) oval(g, '#fff', X + 0.055, ey + 0.07, 0.026, 0.028);
      if (c.lim && m === 'open') { g.save(); g.beginPath(); g.ellipse(X, ey, 0.192, eh + 0.037, 0, 0, TAU); g.clip(); g.translate(X, ey - eh + eh * 2 * c.lim); g.rotate(s * (c.xeo || 0)); g.fillStyle = c.p === 'point' ? lite(c.d, 0.13) : mix(c.b, c.d, 0.18); g.fillRect(-0.3, -0.5, 0.6, 0.5); g.strokeStyle = out; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.3, 0); g.lineTo(0.3, 0); g.stroke(); g.restore(); }
    }
  }
  const lx = c.p === 'tux' || c.p === 'mask' ? '#2a1236' : c.p === 'panda' || c.p === 'point' ? (c.p === 'panda' ? out : '#fff1dd') : ink;
  if (c.p === 'mask') { /* ninja che miệng */ } else {
    g.fillStyle = c.p === 'metal' ? '#26323d' : c.dk || c.p === 'point' ? '#ffa3ad' : '#e8566e'; g.beginPath(); g.moveTo(-0.065, 0.105); g.quadraticCurveTo(0, 0.075, 0.065, 0.105); g.quadraticCurveTo(0.03, 0.175, 0, 0.175); g.quadraticCurveTo(-0.03, 0.175, -0.065, 0.105); g.fill();
    if (m === 'wow') { oval(g, '#7a2a3e', 0, 0.29, 0.075, 0.095); oval(g, '#ff8fa0', 0, 0.335, 0.05, 0.04); }
    else if (m === 'happy' && px > 14) { g.fillStyle = '#7a2a3e'; g.beginPath(); g.moveTo(-0.13, 0.2); g.quadraticCurveTo(0, 0.26, 0.13, 0.2); g.quadraticCurveTo(0.1, 0.4, 0, 0.4); g.quadraticCurveTo(-0.1, 0.4, -0.13, 0.2); g.fill(); oval(g, '#ff8fa0', 0, 0.35, 0.06, 0.035); }
    else { g.strokeStyle = lx; g.lineWidth = 0.055; g.beginPath(); g.arc(-0.075, 0.185, 0.075, 0.1, Math.PI * 0.95); g.moveTo(0.15, 0.19); g.arc(0.075, 0.185, 0.075, 0.05, Math.PI * 0.9); g.stroke(); }
    if (px > 17 && c.p !== 'metal') { g.strokeStyle = lx; g.globalAlpha *= 0.6; g.lineWidth = 0.028; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 0.55, 0.17); g.lineTo(s * 0.93, 0.1); g.moveTo(s * 0.55, 0.25); g.lineTo(s * 0.92, 0.29); } g.stroke(); g.globalAlpha /= 0.6; }
  }
  g.scale(1 / F, 1 / F); g.translate(-fx, -fy);
  accessory(g, c, x, y, r, up, dn, rt, lf, lw, out, fx, fy, t);
  if (m === 'sleep' && px > 12) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = lw; g.font = `800 ${r * 0.3}px "Baloo 2",sans-serif`; const p = (t * 0.5 + (o.seed || 0)) % 1; g.globalAlpha = Math.sin(p * Math.PI); g.strokeText('z', x + r * 0.62 + p * r * 0.2, y - r * 0.6 - p * r * 0.5); g.fillText('z', x + r * 0.62 + p * r * 0.2, y - r * 0.6 - p * r * 0.5); g.globalAlpha = 1; }
  if (o.num) { const q = Math.max(6.5, r * 0.22), ny = y + dn - q * 0.9; g.beginPath(); g.arc(x, ny, q, 0, TAU); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = Math.max(1, lw * 0.8); g.fill(); g.stroke(); g.fillStyle = INK; g.font = `800 ${q * 1.35}px "Baloo 2",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(B.t + 1, x, ny + q * 0.1); }
  g.restore();
}
function shirt(g, x, y, a, b, px, out, lw) { // áo Tết đỏ viền vàng, hoa mai trước ngực
  const X = v => x + v * a, Y = v => y + v * b, neck = d => { g.moveTo(X(-1.35), Y(0.2 + d)); g.quadraticCurveTo(X(0), Y(0.8 + d), X(1.35), Y(0.2 + d)); };
  g.save(); g.beginPath(); neck(0); g.lineTo(X(1.35), Y(1.35)); g.lineTo(X(-1.35), Y(1.35)); g.closePath(); g.fillStyle = lin(g, Y(0.4), Y(1.1), '#f0414a', '#d3202f', '#a91328'); g.fill();
  g.lineCap = 'butt'; g.strokeStyle = out; g.lineWidth = b * 0.1 + lw * 1.7; g.beginPath(); neck(0.015); g.stroke(); g.strokeStyle = '#ffd25e'; g.lineWidth = b * 0.1; g.stroke();
  if (px > 13) { const s = Math.min(a, b) * 0.085, fy = Y(0.705); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU - Math.PI / 2; oval(g, '#ffdc4f', X(0) + Math.cos(q) * s * 0.95, fy + Math.sin(q) * s * 0.95, s * 0.78, s * 0.78); } oval(g, '#f0862a', X(0), fy, s * 0.45, s * 0.45); }
  g.restore();
}
function accessory(g, c, x, y, r, up, dn, rt, lf, lw, out, fx, fy, t) {
  const a = c.a; if (!a) return; g.strokeStyle = out; g.lineWidth = lw;
  const S = f => { g.fillStyle = f; g.fill(); g.stroke(); };
  if (a === 'crown') { const y0 = y - up * 0.93, w = r * 0.36, h = r * 0.36; g.beginPath(); g.moveTo(x - w, y0); g.lineTo(x - w * 1.12, y0 - h * 0.8); g.lineTo(x - w * 0.5, y0 - h * 0.42); g.lineTo(x, y0 - h * 1.1); g.lineTo(x + w * 0.5, y0 - h * 0.42); g.lineTo(x + w * 1.12, y0 - h * 0.8); g.lineTo(x + w, y0); g.quadraticCurveTo(x, y0 + h * 0.2, x - w, y0); S('#ffe14d'); oval(g, '#ff4f6b', x, y0 - h * 0.22, r * 0.055, r * 0.055); }
  if (a === 'bow' || a === 'ribbon') { const top = a === 'ribbon', X = top ? x + r * 0.42 : x, Y = top ? y - up * 0.78 : y + r * 0.58, w = r * (top ? 0.28 : 0.25), col = top ? '#ff6f91' : '#ff4f6b'; g.save(); g.translate(X, Y); if (top) g.rotate(0.35); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * w * 0.6, -w * 0.85, s * w * 1.15, -w * 0.6); g.quadraticCurveTo(s * w * 1.35, 0, s * w * 1.15, w * 0.6); g.quadraticCurveTo(s * w * 0.6, w * 0.85, 0, 0); S(col); } g.beginPath(); g.arc(0, 0, w * 0.32, 0, TAU); S(lite(col, 0.25)); g.restore(); }
  if (a === 'bell' || a === 'bigbell') { const b = a === 'bigbell' ? 0.2 : 0.14, Y = y + r * 0.6; g.strokeStyle = out; g.lineWidth = r * 0.13 + lw; g.beginPath(); g.moveTo(x - lf * 0.74, y + r * 0.42); g.quadraticCurveTo(x, y + r * 0.72, x + rt * 0.74, y + r * 0.42); g.stroke(); g.strokeStyle = '#ff4f6b'; g.lineWidth = r * 0.13 - lw * 0.3; g.stroke(); g.strokeStyle = out; g.lineWidth = lw; g.beginPath(); g.arc(x, Y + r * 0.08, r * b, 0, TAU); S('#ffd235'); g.beginPath(); g.moveTo(x - r * b * 0.9, Y + r * 0.07); g.lineTo(x + r * b * 0.9, Y + r * 0.07); g.moveTo(x, Y + r * 0.1); g.lineTo(x, Y + r * (0.08 + b * 0.8)); g.stroke(); }
  if (a === 'flower') { const X = x + r * 0.5, Y = y - up * 0.72; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + 0.3; g.beginPath(); g.ellipse(X + Math.cos(q) * r * 0.14, Y + Math.sin(q) * r * 0.14, r * 0.13, r * 0.1, q, 0, TAU); S('#fff'); } g.beginPath(); g.arc(X, Y, r * 0.075, 0, TAU); S('#ffd235'); }
  if (a === 'scarf') { g.lineCap = 'round'; const p = () => { g.beginPath(); g.moveTo(x - lf * 0.8, y + r * 0.42); g.quadraticCurveTo(x, y + r * 0.78, x + rt * 0.8, y + r * 0.42); g.stroke(); }; g.lineWidth = r * 0.24 + lw * 1.6; g.strokeStyle = out; p(); g.lineWidth = r * 0.24; g.strokeStyle = '#ffe08a'; p(); g.strokeStyle = out; g.lineWidth = lw; g.beginPath(); g.roundRect(x + r * 0.16, y + r * 0.56, r * 0.24, r * 0.34, r * 0.06); S('#ffd05e'); }
  const hy = y - up * 0.84, HB = w => { g.beginPath(); g.roundRect(x - r * w, hy - r * 0.13, r * w * 2, r * 0.24, r * 0.1); }; // mũ
  if (a === 'chef') { g.beginPath(); g.moveTo(x - r * 0.42, hy); g.lineTo(x - r * 0.44, hy - r * 0.3); g.bezierCurveTo(x - r * 0.86, hy - r * 0.44, x - r * 0.56, hy - r * 0.98, x - r * 0.24, hy - r * 0.76); g.bezierCurveTo(x - r * 0.12, hy - r * 1.08, x + r * 0.22, hy - r * 1.06, x + r * 0.28, hy - r * 0.76); g.bezierCurveTo(x + r * 0.62, hy - r * 0.94, x + r * 0.82, hy - r * 0.42, x + r * 0.44, hy - r * 0.3); g.lineTo(x + r * 0.42, hy); g.closePath(); S('#ffffff'); HB(0.45); S('#ff5a68'); }
  if (a === 'nonla') { g.beginPath(); g.moveTo(x - r * 1.0, hy + r * 0.2); g.quadraticCurveTo(x - r * 0.3, hy - r * 0.34, x, hy - r * 0.68); g.quadraticCurveTo(x + r * 0.3, hy - r * 0.34, x + r * 1.0, hy + r * 0.2); g.quadraticCurveTo(x, hy + r * 0.44, x - r * 1.0, hy + r * 0.2); S('#f2dfa6'); g.save(); g.clip(); g.strokeStyle = 'rgba(150,110,50,.6)'; g.lineWidth = lw * 0.6; for (const k of [0.25, 0.5, 0.78]) { g.beginPath(); g.ellipse(x, hy - r * 0.7 + r * k * 1.15, r * k * 1.05, r * k * 0.24, 0, 0, Math.PI); g.stroke(); } g.restore(); }
  if (a === 'beanie' || a === 'pompom') { const c1 = a === 'beanie' ? '#4f9fe0' : '#ff7db0', c2 = a === 'beanie' ? '#ffffff' : '#ffe08a'; g.beginPath(); g.moveTo(x - r * 0.6, hy + r * 0.04); g.bezierCurveTo(x - r * 0.6, hy - r * 0.72, x + r * 0.6, hy - r * 0.72, x + r * 0.6, hy + r * 0.04); g.closePath(); S(c1); g.save(); g.clip(); g.strokeStyle = c2; g.lineWidth = r * 0.09; g.beginPath(); for (let i = -6; i <= 6; i++) g.lineTo(x + i * r * 0.1, hy - r * 0.24 + (i & 1 ? r * 0.09 : 0)); g.stroke(); g.restore(); g.strokeStyle = out; g.lineWidth = lw; HB(0.66); S(c2); g.beginPath(); g.arc(x, hy - r * 0.6, r * 0.18, 0, TAU); S(c2); }
  if (a === 'captain') { g.beginPath(); g.moveTo(x - r * 0.5, hy - r * 0.05); g.lineTo(x - r * 0.68, hy - r * 0.4); g.quadraticCurveTo(x, hy - r * 0.78, x + r * 0.68, hy - r * 0.4); g.lineTo(x + r * 0.5, hy - r * 0.05); g.closePath(); S('#ffffff'); HB(0.53); S('#2c3e73'); g.beginPath(); g.ellipse(x, hy + r * 0.12, r * 0.5, r * 0.12, 0, 0, Math.PI); g.closePath(); S('#22304f'); g.beginPath(); g.arc(x, hy - r * 0.3, r * 0.12, 0, TAU); S('#ffd235'); }
  if (a === 'ninja') { const w = r * 0.26; for (const [lw2, col] of [[w + lw * 1.6, out], [w, '#3b3570']]) { g.lineWidth = lw2; g.strokeStyle = col; g.beginPath(); g.moveTo(x - lf * 0.9, y - r * 0.4); g.quadraticCurveTo(x, y - r * 0.62, x + rt * 0.9, y - r * 0.4); g.stroke(); } g.strokeStyle = out; g.lineWidth = lw; for (const k of [0, 0.35]) { g.beginPath(); g.moveTo(x + rt * 0.9, y - r * 0.42); g.lineTo(x + rt * 0.9 + r * 0.42, y - r * (0.66 - k)); g.lineTo(x + rt * 0.9 + r * 0.36, y - r * (0.42 - k)); g.closePath(); S('#3b3570'); } g.beginPath(); g.roundRect(x - r * 0.2, y - r * 0.63, r * 0.4, r * 0.19, r * 0.05); S('#dbe3ea'); oval(g, '#ff4f6b', x, y - r * 0.535, r * 0.06, r * 0.06); }
  if (a === 'laf') { g.beginPath(); g.moveTo(x, hy + r * 0.05); g.quadraticCurveTo(x - r * 0.02, hy - r * 0.2, x + r * 0.04, hy - r * 0.3); g.stroke(); for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + r * 0.03, hy - r * 0.26); g.bezierCurveTo(x + k * r * 0.14, hy - r * 0.72, x + k * r * 0.62, hy - r * 0.68, x + k * r * 0.68, hy - r * 0.36); g.bezierCurveTo(x + k * r * 0.46, hy - r * 0.1, x + k * r * 0.16, hy - r * 0.14, x + r * 0.03, hy - r * 0.26); S(k < 0 ? '#63c05a' : '#86d870'); } }
  if (a === 'helmet') { g.beginPath(); g.ellipse(x, y - r * 0.02, Math.max(lf, rt) * 1.13, (up + dn) * 0.56, 0, 0, TAU); g.fillStyle = 'rgba(190,232,255,.24)'; g.fill(); g.lineWidth = lw * 2.6; g.strokeStyle = out; g.stroke(); g.lineWidth = lw * 1.5; g.strokeStyle = '#f2f5fb'; g.stroke(); g.strokeStyle = out; g.lineWidth = lw; oval(g, 'rgba(255,255,255,.75)', x - r * 0.62, y - r * 0.58, r * 0.2, r * 0.1, -0.8); g.beginPath(); g.moveTo(x + r * 0.7, y - up * 0.86); g.lineTo(x + r * 0.86, y - up * 1.2); g.stroke(); g.beginPath(); g.arc(x + r * 0.88, y - up * 1.24, r * 0.1, 0, TAU); S('#ff4f6b'); }
  if (a === 'band') { const w = r * 0.17; g.lineWidth = w + lw * 1.6; g.strokeStyle = out; const p = () => { g.beginPath(); g.moveTo(x - lf * 0.88, y - r * 0.36); g.quadraticCurveTo(x, y - r * 0.6, x + rt * 0.88, y - r * 0.36); g.stroke(); }; p(); g.lineWidth = w; g.strokeStyle = '#ff4f6b'; p(); g.lineWidth = lw * 0.8; g.strokeStyle = out; g.beginPath(); g.roundRect(x - r * 0.17, y - r * 0.57, r * 0.34, r * 0.16, r * 0.04); S('#dbe3ea'); }
}
export function drawCuc(g, x, y, r, hp, t) { g.save(); g.translate(x, y); g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = '#2f8f3f'; g.fill(); g.stroke(); oval(g, '#d9f2a6', 0, 0, r * 0.82, r * 0.82); oval(g, '#c1e58a', 0, 0, r * 0.5, r * 0.5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; oval(g, '#fff8d6', Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.1, r * 0.05, a); } g.globalAlpha = 0.5; oval(g, '#fff', -r * 0.35, -r * 0.5, r * 0.2, r * 0.09, -0.6); g.globalAlpha = 1; if (hp < 2) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(-r * 0.7, -r * 0.4); g.lineTo(-r * 0.2, -r * 0.1); g.lineTo(-r * 0.3, r * 0.3); g.lineTo(r * 0.3, r * 0.5); g.stroke(); } g.restore(); }

// ---------- hộp ----------
function innerPath(g, b, e = 0) { const W = b.W, H = b.H; g.beginPath(); g.moveTo(0, -e); if (b.bowl) { const q = W / 2; g.lineTo(0, H - q); g.arc(q, H - q, q, Math.PI, 0, true); g.lineTo(W, -e); } else { const s = b.slant || 0, r = 16; g.lineTo(0, 0); g.lineTo(s * (1 - r / H), H - r); g.quadraticCurveTo(s, H, s + r, H); g.lineTo(W - s - r, H); g.quadraticCurveTo(W - s, H, W - s * (1 - r / H), H - r); g.lineTo(W, 0); g.lineTo(W, -e); } }
export function drawBox(g, b, front) {
  const W = b.W, H = b.H, id = b.skin || b.id, R = rng(7); if (id === 'hanh') return; g.save(); g.lineJoin = 'round';
  const sh = { carton: ['#d79a5b', '#b77a3e', '#8f5a30', '#a56c3c'], gio: ['#e2b06a', '#b98242', '#8a5a34', '#a8733f'], giay: ['#f05a6a', '#c93a52', '#6b2c45', '#8a3d56'], lavabo: ['#ffffff', '#cfe0ee', '#9fbdd6', '#c3d8e8'], chau: ['#e07a4f', '#b9552f', '#7d3a2a', '#96492f'], balo: ['#ffd04a', '#e5a01c', '#4d6fae', '#7fa3d8'],
    go: ['#b98a5a', '#8d6238', '#5d4630', '#7a5f42'], da: ['#d8f3ff', '#8ecbee', '#5f9fd0', '#9ad0ee'], tau: ['#c9773f', '#8f4d26', '#6a3a22', '#8f5836'], may: ['#c88ad0', '#8f5aa6', '#553a70', '#7a5896'], long: ['#e8484f', '#a82438', '#5c2040', '#7d3450'], tre: ['#a9cf6a', '#6fa043', '#4d6b3a', '#6f8f52'], tram: ['#b9c0e0', '#7e86b4', '#262a5c', '#3d4383'] }[id];
  if (!front) {
    if (id === 'carton' || id === 'giay') { // nắp mở hai bên
      for (const s of [-1, 1]) { g.save(); g.translate(s < 0 ? 0 : W, 0); g.scale(s, 1); g.beginPath(); g.moveTo(-6, 4); g.lineTo(58, -34); g.quadraticCurveTo(64, -36, 66, -30); g.lineTo(76, 22); g.quadraticCurveTo(76, 28, 70, 28); g.lineTo(10, 40); g.closePath(); g.fillStyle = lin(g, -34, 40, lite(sh[0], 0.18), sh[1]); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 0); g.lineTo(56, -28); g.stroke(); g.restore(); }
    }
    if (id === 'lavabo') { g.fillStyle = '#e9f1f7'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(-44, -12, W + 88, 34, 16); g.fill(); g.stroke(); }
    if (id === 'chau') { g.fillStyle = lin(g, -20, 30, lite(sh[0], 0.2), sh[1]); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(-34, -18, W + 68, 44, 12); g.fill(); g.stroke(); }
    if (id === 'balo') { g.strokeStyle = INK; for (const [w, col] of [[30, INK], [22, '#e0435c']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(W * 0.3, 0); g.bezierCurveTo(W * 0.3, -46, W * 0.7, -46, W * 0.7, 0); if (w < 0) g.stroke(); } }
    innerPath(g, b); g.strokeStyle = INK; g.lineWidth = 52; g.lineCap = 'butt'; g.stroke(); g.lineWidth = 44; g.strokeStyle = lin(g, 0, H, sh[0], sh[1]); g.stroke();
    if (id === 'gio') { g.save(); innerPath(g, b); g.lineWidth = 44; g.setLineDash([10, 7]); g.strokeStyle = 'rgba(110,66,28,.5)'; g.stroke(); g.setLineDash([]); g.lineWidth = 16; g.strokeStyle = 'rgba(255,226,170,.55)'; g.setLineDash([17, 17]); g.stroke(); g.restore(); }
    if (id === 'carton') { g.lineWidth = 2; g.strokeStyle = 'rgba(120,72,30,.45)'; innerPath(g, b); g.save(); g.translate(0, 0); g.lineWidth = 26; g.setLineDash([2, 9]); g.stroke(); g.restore(); }
    if (id === 'lavabo' || id === 'balo') { g.save(); innerPath(g, b); g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.7)'; g.translate(-9, -2); g.stroke(); g.restore(); }
    innerPath(g, b); g.closePath(); g.fillStyle = lin(g, 0, H, sh[2], sh[3]); g.fill();
    g.save(); g.clip();
    if (id === 'carton' || id === 'giay') { g.globalAlpha = 0.13; g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (let x = 8; x < W; x += 11) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.save(); g.translate(W / 2, H * 0.5); paw(g, 64); g.restore(); }
    if (id === 'gio') { g.globalAlpha = 0.28; for (let y = 0; y < H; y += 22) for (let x = (y / 22 & 1) * 20 - 20; x < W; x += 40) { g.fillStyle = '#f3c988'; g.beginPath(); g.roundRect(x + 2, y + 4, 34, 13, 6); g.fill(); } }
    if (id === 'chau') { g.globalAlpha = 0.18; for (let i = 0; i < 80; i++) oval(g, '#ffd3b0', R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); }
    if (id === 'lavabo') { g.globalAlpha = 0.5; oval(g, '#fff', W * 0.24, H * 0.42, 26, 120, 0.12); g.globalAlpha = 1; g.strokeStyle = '#7f9fba'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H - 34, 17, 0, TAU); g.fillStyle = '#b5cbdc'; g.fill(); g.stroke(); }
    if (id === 'go' || id === 'tau') { g.globalAlpha = 0.25; g.strokeStyle = '#2a1408'; g.lineWidth = 2; for (let y = 34; y < H; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 46 & 1) * 70 + 50; x < W; x += 140) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 46); g.stroke(); } } g.globalAlpha = 0.14; g.fillStyle = '#fff'; g.save(); g.translate(W / 2, H * 0.5); paw(g, 60); g.restore(); }
    if (id === 'da') { g.globalAlpha = 0.4; g.strokeStyle = '#fff'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { const x = R() * W, y = 60 + R() * (H - 120), s = 20 + R() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y - s); g.moveTo(x + 16, y + 8); g.lineTo(x + 16 + s * 0.6, y + 8 - s * 0.6); g.stroke(); } }
    if (id === 'may') { g.globalAlpha = 0.16; g.strokeStyle = '#fff'; g.lineWidth = 3; for (let y = 30; y < H; y += 30) { g.beginPath(); for (let x = 0; x <= W; x += 15) g.lineTo(x, y + (x / 15 & 1) * 11); g.stroke(); } }
    if (id === 'long') { g.globalAlpha = 0.2; g.strokeStyle = '#ffb36b'; g.lineWidth = 3; for (let x = 20; x < W; x += 52) for (let y = 24; y < H; y += 52) { g.beginPath(); g.arc(x, y, 18, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, TAU); g.stroke(); } }
    if (id === 'tre') { g.globalAlpha = 0.25; for (let x = 0; x < W; x += 24) { g.strokeStyle = '#d9f0a8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = '#d9f0a8'; for (let y = (x * 7) % 90; y < H; y += 96) g.fillRect(x, y, 24, 4); } }
    if (id === 'tram') { for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + R() * 0.6; const s = 0.7 + R() * 1.8; oval(g, '#fff', R() * W, R() * H, s, s); } g.globalAlpha = 0.18; g.strokeStyle = '#8fd0ff'; g.lineWidth = 2; for (let y = 50; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    if (id === 'balo') { for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + R() * 0.5; const s = 0.8 + R() * 1.8; oval(g, '#fff', R() * W, R() * H, s, s); } }
    g.globalAlpha = 1; g.fillStyle = lin(g, 0, 90, 'rgba(30,8,40,.42)', 'rgba(30,8,40,0)'); g.fillRect(0, 0, W, 90);
    const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgba(30,8,40,.3)'); q.addColorStop(0.12, 'rgba(30,8,40,0)'); q.addColorStop(0.9, 'rgba(255,240,200,0)'); q.addColorStop(1, 'rgba(255,240,200,.14)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
  } else {
    innerPath(g, b); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
    if (id !== 'lavabo' && id !== 'chau') for (const X of [-27, W + 1]) { g.beginPath(); g.roundRect(X, -7, 26, 14, 5); g.fillStyle = lite(sh[0], 0.25); g.fill(); g.stroke(); }
    if (id === 'chau') { g.fillStyle = lin(g, -18, 26, lite(sh[0], 0.25), sh[1]); for (const X of [-34, W - 3]) { g.beginPath(); g.roundRect(X, -18, 37, 44, 10); g.fill(); g.stroke(); } }
    if (id === 'lavabo') { g.fillStyle = '#f4f9fc'; for (const X of [-44, W - 3]) { g.beginPath(); g.roundRect(X, -12, 47, 26, 12); g.fill(); g.stroke(); } }
    if (id === 'carton') { g.save(); g.fillStyle = '#5e3413'; g.font = '800 15px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HÀNG DỄ CHẢY · XIN NHẸ TAY', W / 2, H + 12); g.restore(); }
    const TX = { go: ['BỒN CÂY CỦA MÈO', '#3a2412'], da: ['COI CHỪNG LẠNH CHÂN', '#1f5c8c'], tau: ['TÀU CÁ SỐ 9', '#ffe0b0'], may: ['LEN NHÀ LÀM', '#fff'], long: ['CHỢ ĐÊM', '#ffe08a'], tre: ['GIÓ TO, BÁM CHẮC', '#25401a'], tram: ['KHOANG MÈO 07', '#232856'] }[id]; if (TX && !b.bowl) { g.fillStyle = TX[1]; g.font = '800 15px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TX[0], W / 2, H + 12); }
    if (id === 'giay') { g.fillStyle = '#fff'; g.font = '800 15px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CỠ GIÀY: MÈO', W / 2, H + 12); }
    if (id === 'balo') { g.globalAlpha = 0.22; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(46, H * 0.36, 16, 130, 0.08, 0, TAU); g.fill(); g.beginPath(); g.ellipse(76, H * 0.2, 6, 46, 0.1, 0, TAU); g.fill(); }
  }
  g.restore();
}
export function paw(g, s) { g.beginPath(); g.ellipse(0, s * 0.22, s * 0.5, s * 0.42, 0, 0, TAU); for (const [x, y, a] of [[-0.62, -0.2, -0.4], [-0.24, -0.58, -0.12], [0.24, -0.58, 0.12], [0.62, -0.2, 0.4]]) { g.moveTo(s * x + s * 0.2, s * y); g.ellipse(s * x, s * y, s * 0.19, s * 0.26, a, 0, TAU); } g.fill(); }

export function balloon(g, x, y, r, t, col = '#ff4f6b') { // bóng bay giữ bé đang cầm
  g.save(); const by = y - r - 42, sw = Math.sin(t * 2.2) * 4; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - r * 0.9); g.quadraticCurveTo(x + sw, y - r - 14, x + sw, by + 27); g.stroke(); g.translate(x + sw, by); g.rotate(sw * 0.015); g.scale(0.86, 0.86);
  g.beginPath(); g.moveTo(0, 29); g.bezierCurveTo(-34, 12, -30, -28, 0, -28); g.bezierCurveTo(30, -28, 34, 12, 0, 29); const q = g.createRadialGradient(-9, -12, 2, 0, 0, 34); q.addColorStop(0, lite(col, 0.6)); q.addColorStop(0.45, col); q.addColorStop(1, dark(col, 0.25)); g.fillStyle = q; g.fill(); g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(-5, 33); g.lineTo(0, 27); g.lineTo(5, 33); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); g.globalAlpha = 0.8; oval(g, '#fff', -11, -13, 4, 7, 0.5); g.restore();
}

// ---------- căn nhà ----------
export function sky(h) { // màu trời theo giờ thật
  if (h < 5 || h >= 19) return ['#141a4d', '#3a3f8f', '#7a6fc0', 1]; if (h < 7) return ['#5a7bd0', '#ffb59a', '#ffe0b0', 0.35]; if (h < 16.5) return ['#4db4f2', '#9fdcff', '#e3f7ff', 0]; return ['#5c5ab8', '#ff8d6b', '#ffd27a', 0.35];
}
export function drawRoom(g, W, H, fl, decor, hour, top = 40) { // W,H kích thước phòng, fl: đường chân tường
  const [s0, s1, s2, nt] = sky(hour), R = rng(3), O = (col, w = 3.5) => { g.strokeStyle = INK; g.lineWidth = w; if (col) { g.fillStyle = col; g.fill(); } g.stroke(); };
  const rr = (x, y, w, h, r, col, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); O(col, lw); };
  // tường
  g.fillStyle = lin(g, 0, fl, '#2f8fd6', '#54aee6'); g.fillRect(0, 0, W, fl);
  g.globalAlpha = 0.13; g.fillStyle = '#fff'; for (let y = 26, k = 0; y < fl - 90; y += 58, k++) for (let x = (k & 1) * 42 + 20; x < W; x += 84) { g.save(); g.translate(x, y); g.rotate(-0.25); paw(g, 11); g.restore(); } g.globalAlpha = 1;
  const wy = fl - 84; g.fillStyle = lin(g, wy, fl, '#f8fbff', '#cfe3f4'); g.fillRect(0, wy, W, 84); g.fillStyle = '#fff'; g.fillRect(0, wy, W, 10); g.fillStyle = 'rgba(40,60,120,.18)'; g.fillRect(0, wy + 10, W, 4); for (let x = 12; x < W; x += 66) { g.strokeStyle = 'rgba(70,110,170,.3)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, wy + 22, 54, 44, 6); g.stroke(); } g.fillStyle = '#e3eff9'; g.fillRect(0, fl - 12, W, 12);
  // sàn
  g.fillStyle = lin(g, fl, H, '#e39a57', '#b96a35'); g.fillRect(0, fl, W, H - fl); g.strokeStyle = 'rgba(110,50,20,.32)'; g.lineWidth = 2; for (let y = fl, k = 0, h = 20; y < H; y += h, h *= 1.22, k++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (k * 97) % 160; x < W; x += 170 + k * 12) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.stroke(); } } g.fillStyle = lin(g, fl, fl + 26, 'rgba(60,20,40,.35)', 'rgba(60,20,40,0)'); g.fillRect(0, fl, W, 26);
  // cửa sổ
  const cx = W / 2, wx = cx - 92, wh = Math.max(96, Math.min(190, wy - 26 - top)), w0 = wy - wh - 26; g.save(); g.beginPath(); g.roundRect(wx, w0, 184, wh, 14); g.save(); g.clip(); g.fillStyle = lin(g, w0, w0 + wh, s0, s1, s2); g.fillRect(wx, w0, 184, wh);
  if (nt === 1) { for (let i = 0; i < 40; i++) { const s = 0.7 + R() * 1.4; oval(g, '#fff', wx + R() * 184, w0 + R() * wh * 0.7, s, s); } oval(g, '#fff5c9', wx + 136, w0 + 42, 21, 21); oval(g, s0, wx + 127, w0 + 36, 18, 18); }
  else { oval(g, nt ? '#ffe9a0' : '#fff6c2', wx + (nt ? 60 : 140), w0 + (nt ? wh * 0.6 : 40), 24, 24); g.globalAlpha = 0.9; for (const [x, y, s] of [[40, 48, 1], [128, 80, 0.75]]) { oval(g, '#fff', wx + x, w0 + y, 26 * s, 11 * s); oval(g, '#fff', wx + x - 12 * s, w0 + y - 8 * s, 13 * s, 11 * s); oval(g, '#fff', wx + x + 8 * s, w0 + y - 11 * s, 16 * s, 14 * s); } g.globalAlpha = 1; }
  g.fillStyle = nt === 1 ? '#262a66' : '#3b7f5f'; g.beginPath(); g.moveTo(wx, w0 + wh); g.lineTo(wx, w0 + wh - 34); for (const [x, y] of [[20, 52], [44, 38], [66, 60], [96, 34], [122, 54], [150, 40], [184, 48]]) g.lineTo(wx + x, w0 + wh - y), g.lineTo(wx + x + 10, w0 + wh - y); g.lineTo(wx + 194, w0 + wh); g.fill(); g.fillStyle = nt === 1 ? '#ffd76a' : 'rgba(255,255,255,.5)'; for (let i = 0; i < 16; i++) g.fillRect(wx + 8 + i * 11.4, w0 + wh - 12 - (i * 7 % 22), 4, 5); g.restore(); g.beginPath(); g.roundRect(wx, w0, 184, wh, 14);
  g.lineWidth = 13; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = INK; for (const [x, y, w, h] of [[cx - 3.5, w0, 7, wh], [wx, w0 + wh * 0.45, 184, 7]]) { g.fillStyle = '#fff'; g.fillRect(x, y, w, h); } rr(wx - 16, w0 + wh - 2, 216, 15, 5, '#fff'); g.restore();
  for (const s of [-1, 1]) { const x = cx + s * 104; g.beginPath(); g.moveTo(x - s * 38, w0 - 12); g.quadraticCurveTo(x - s * 34, w0 + wh * 0.5, x + s * 14, w0 + wh * 0.72); g.quadraticCurveTo(x + s * 26, w0 + wh * 0.86, x + s * 22, w0 + wh + 24); g.lineTo(x + s * 44, w0 + wh + 24); g.lineTo(x + s * 44, w0 - 12); g.closePath(); O(lin(g, w0, w0 + wh, '#ff7a86', '#e8455f')); g.strokeStyle = 'rgba(120,10,50,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + s * 6, w0); g.quadraticCurveTo(x + s * 4, w0 + wh * 0.4, x + s * 28, w0 + wh * 0.66); g.moveTo(x + s * 26, w0); g.quadraticCurveTo(x + s * 26, w0 + wh * 0.4, x + s * 36, w0 + wh * 0.62); g.stroke(); }
  rr(cx - 160, w0 - 22, 320, 11, 5, '#ffd25e');
  if (nt < 1) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.75; g.fillStyle = lin(g, w0, H, '#fff6c8', 'rgba(255,246,200,0)'); g.beginPath(); g.moveTo(wx, w0); g.lineTo(wx + 184, w0); g.lineTo(cx + 260, H); g.lineTo(cx - 60, H); g.fill(); g.restore(); }
  // nội thất, đặt đối xứng quanh cửa sổ
  const has = id => decor[id] > 0, L = id => decor[id] || 0, shd = (x, y, a, b = 9) => oval(g, 'rgba(70,20,40,.3)', x, y, a, b);
  if (has('ke')) { const x = cx - 262, y = Math.max(70, w0 + 50); for (let i = 0; i < Math.min(3, 1 + (L('ke') >> 1)); i++) { const X = x + i * 18, Y = y + i * 48; rr(X, Y, 100, 11, 4, '#ffd9a0'); rr(X + 8, Y - 26, 15, 26, 3, '#ff6f7f'); rr(X + 24, Y - 31, 12, 31, 3, '#ffd25e'); rr(X + 37, Y - 23, 14, 23, 3, '#7fd0f5'); g.beginPath(); g.moveTo(X + 66, Y); g.lineTo(X + 69, Y - 15); g.lineTo(X + 87, Y - 15); g.lineTo(X + 90, Y); O('#e8703f'); g.fillStyle = '#5fb84f'; for (const q of [-9, 0, 9]) oval(g, '#5fb84f', X + 78 + q, Y - 23 - (q ? 0 : 6), 7, 10, q * 0.05); } }
  if (has('tranh')) { const x = cx + 176, y = Math.max(48, w0 + 14); rr(x, y, 84, 96, 5, '#ffd25e', 4); rr(x + 9, y + 9, 66, 78, 2, '#7a4fb8'); g.save(); g.beginPath(); g.rect(x + 9, y + 9, 66, 78); g.clip(); drawCat(g, { b: ['cam', 'bo', 'quy', 'hoang', 'vutru'][L('tranh') - 1], x: x + 42, y: y + 62, r: 30 }); g.restore(); }
  if (has('den')) for (let i = 0; i < Math.min(5, L('den') + 1); i++) { const x = cx - 340 + i * 170, l = 34 + (i & 1) * 26; if (Math.abs(x - cx) < 80) continue; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, l); g.stroke(); const q = g.createRadialGradient(x, l + 20, 4, x, l + 20, 80); q.addColorStop(0, 'rgba(255,220,120,.5)'); q.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = q; g.fillRect(x - 80, l - 60, 160, 160); g.beginPath(); g.ellipse(x, l + 20, 23, 20, 0, 0, TAU); O(rad(g, x, l + 20, 26, '#ffe9a0', '#ff9a4d', '#ef5a4a')); g.strokeStyle = 'rgba(140,30,30,.45)'; g.lineWidth = 2; for (const k of [-10, 0, 10]) { g.beginPath(); g.ellipse(x, l + 20, Math.abs(k) || 0.1, 20, 0, 0, TAU); g.stroke(); } rr(x - 9, l - 3, 18, 6, 2, '#ffd25e', 2.5); rr(x - 9, l + 37, 18, 6, 2, '#ffd25e', 2.5); g.beginPath(); g.moveTo(x, l + 43); g.lineTo(x, l + 58); g.stroke(); }
  if (has('lo')) { const x = cx - 250, y = fl + 6; shd(x + 66, y, 80); rr(x, y - 122, 132, 122, 6, '#c9584a'); g.save(); g.beginPath(); g.roundRect(x, y - 122, 132, 122, 6); g.clip(); g.fillStyle = '#e8837062'; g.strokeStyle = '#8f342f'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x, y - 122 + k * 18); g.lineTo(x + 132, y - 122 + k * 18); for (let q = (k & 1) * 17; q < 140; q += 34) { g.moveTo(x + q, y - 122 + k * 18); g.lineTo(x + q, y - 104 + k * 18); } g.stroke(); } g.restore(); rr(x - 9, y - 136, 150, 17, 5, '#fff'); g.beginPath(); g.moveTo(x + 28, y); g.lineTo(x + 28, y - 44); g.arc(x + 66, y - 44, 38, Math.PI, 0); g.lineTo(x + 104, y); O('#3a1c2c'); const f = 1 + L('lo') * 0.06; for (const [w, h, col] of [[26, 58, '#ff6b2b'], [18, 42, '#ffb02e'], [9, 25, '#fff0a0']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x + 66 - w, y - 5); g.quadraticCurveTo(x + 66 - w * 1.1, y - h * 0.5 * f, x + 66 - w * 0.2, y - h * f); g.quadraticCurveTo(x + 66 + w * 0.2, y - h * 0.6 * f, x + 66 + w * 0.55, y - h * 0.75 * f); g.quadraticCurveTo(x + 66 + w * 1.2, y - h * 0.3, x + 66 + w, y - 5); g.fill(); } rr(x + 34, y - 9, 64, 10, 5, '#8a5230'); }
  if (has('dan')) { const x = cx + 268, y = fl + 8; shd(x + 62, y, 78); rr(x, y - 104, 124, 104, 6, '#4b3a5e'); rr(x - 5, y - 114, 134, 13, 4, '#5f4b78'); rr(x + 12, y - 90, 100, 26, 4, '#5f4b78', 2.5); rr(x - 9, y - 56, 142, 17, 4, '#fff'); g.fillStyle = INK; for (let k = 0; k < 13; k++) if (k % 7 !== 2 && k % 7 !== 6) g.fillRect(x + k * 10.4 - 1, y - 56, 5, 10); g.strokeStyle = INK; g.lineWidth = 1; for (let k = 1; k < 14; k++) { g.beginPath(); g.moveTo(x - 9 + k * 10.2, y - 48); g.lineTo(x - 9 + k * 10.2, y - 40); g.stroke(); } rr(x + 4, y - 39, 12, 39, 2, '#5f4b78'); rr(x + 108, y - 39, 12, 39, 2, '#5f4b78'); for (let i = 0; i < L('dan'); i++) { g.fillStyle = '#ffd25e'; g.font = '700 20px sans-serif'; g.fillText('♪', x + 14 + i * 22, y - 122 - (i & 1) * 12); } }
  if (has('be')) { const x = cx + 160, y = fl + 14; shd(x + 46, y, 58); rr(x + 4, y - 40, 84, 40, 4, '#b8743f'); rr(x + 4, y - 40, 84, 9, 3, '#d99656', 2.5); g.beginPath(); g.roundRect(x, y - 102, 92, 62, 8); O(lin(g, y - 102, y - 40, '#d8f6ff', '#5cc4ee', '#2f9bd6')); g.save(); g.clip(); g.fillStyle = '#f7d9a0'; g.fillRect(x, y - 49, 92, 12); g.strokeStyle = '#46b06a'; g.lineWidth = 5; for (const q of [14, 24, 78]) { g.beginPath(); g.moveTo(x + q, y - 46); g.quadraticCurveTo(x + q - 8, y - 62, x + q + 3, y - 78); g.stroke(); } for (let i = 0; i < L('be'); i++) { const X = x + 22 + (i * 31) % 56, Y = y - 84 + (i * 13) % 30, col = ['#ff7a3c', '#ffd25e', '#ff5c8a', '#fff', '#a98bff'][i]; g.fillStyle = col; g.beginPath(); g.ellipse(X, Y, 9, 5.5, 0, 0, TAU); g.moveTo(X - 7, Y); g.lineTo(X - 15, Y - 6); g.lineTo(X - 15, Y + 6); g.fill(); oval(g, INK, X + 5, Y - 1, 1.3, 1.3); } g.restore(); g.globalAlpha = 0.6; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 10, y - 92); g.lineTo(x + 10, y - 66); g.stroke(); g.globalAlpha = 1; }
  if (has('cua')) { const x = cx - 384, y = fl + 2; rr(x, y - 82, 64, 82, 8, '#b8743f'); g.beginPath(); g.roundRect(x + 9, y - 70, 46, 62, 20); O('#5b3420'); g.beginPath(); g.roundRect(x + 13, y - 65, 38, 56, 17); O('#ffd9a0', 2.5); g.save(); g.translate(x + 32, y - 40); g.fillStyle = '#e8703f'; paw(g, 10); g.restore(); }
  if (has('sofa')) { const x = cx - 104, y = fl + 34, w = 176; shd(x + w / 2, y, w * 0.56, 12); rr(x + 12, y - 88, w - 24, 66, 22, '#ff8c6b'); rr(x + 18, y - 48, (w - 40) / 2, 28, 10, '#ffa487'); rr(x + 22 + (w - 40) / 2, y - 48, (w - 40) / 2, 28, 10, '#ffa487'); rr(x - 4, y - 62, 30, 56, 14, '#ff7a57'); rr(x + w - 26, y - 62, 30, 56, 14, '#ff7a57'); rr(x + 16, y - 24, w - 32, 18, 5, '#ef6a49'); if (L('sofa') > 1) { g.save(); g.translate(x + 46, y - 58); g.rotate(-0.2); rr(-15, -15, 30, 30, 8, '#ffd25e'); g.restore(); } if (L('sofa') > 3) { g.save(); g.translate(x + w - 48, y - 58); g.rotate(0.2); rr(-15, -15, 30, 30, 8, '#7fd0f5'); g.restore(); } rr(x + 10, y - 7, 11, 9, 2, '#7a4526', 2.5); rr(x + w - 21, y - 7, 11, 9, 2, '#7a4526', 2.5); }
  if (has('tham')) { const y = fl + (H - fl) * 0.5; g.beginPath(); g.ellipse(cx, y, 168, Math.min(46, (H - fl) * 0.22), 0, 0, TAU); O('#ff5f78'); for (const [k, col] of [[0.84, '#ffd25e'], [0.72, '#fff'], [0.5, '#ff8fa0']]) { g.beginPath(); g.ellipse(cx, y, 168 * k, Math.min(46, (H - fl) * 0.22) * k, 0, 0, TAU); g.fillStyle = col; g.fill(); } }
  if (has('cay')) { const x = cx - 282, y = fl + 50, n = Math.min(4, 2 + (L('cay') >> 1)); shd(x, y, 56, 11); rr(x - 48, y - 12, 96, 13, 6, '#8fd6f5'); rr(x - 7, y - 12 - n * 40, 14, n * 40, 3, '#e8c48f'); g.strokeStyle = '#b98c52'; g.lineWidth = 2; for (let k = 0; k < n * 40; k += 6) { g.beginPath(); g.moveTo(x - 6, y - 14 - k); g.lineTo(x + 6, y - 17 - k); g.stroke(); } for (let k = 1; k <= n; k++) { const s = k & 1 ? -1 : 1; rr(x + (s < 0 ? -46 : -14), y - 16 - k * 40, 60, 11, 5, '#8fd6f5'); if (k === 2) { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 38, y - 5 - k * 40); g.lineTo(x + 38, y + 16 - k * 40); g.stroke(); g.beginPath(); g.arc(x + 38, y + 21 - k * 40, 6, 0, TAU); O('#ff4f6b', 2); } } }
  if (has('tru')) { const x = cx + 152, y = fl + 52; shd(x, y, 34, 8); rr(x - 28, y - 10, 56, 11, 5, '#c9584a'); rr(x - 9, y - 70 - L('tru') * 5, 18, 62 + L('tru') * 5, 5, '#e8c48f'); g.strokeStyle = '#a87a42'; g.lineWidth = 2; for (let k = 0; k < 54 + L('tru') * 5; k += 6) { g.beginPath(); g.moveTo(x - 8, y - 14 - k); g.lineTo(x + 8, y - 17 - k); g.stroke(); } rr(x - 15, y - 78 - L('tru') * 5, 30, 12, 6, '#c9584a'); }
  if (has('bat')) { const y = fl + (H - fl) * 0.36; for (const [x, col] of [[cx + 214, '#ff4f6b'], [cx + 258, '#2f8fd6']]) { shd(x, y + 2, 24, 6); g.beginPath(); g.moveTo(x - 22, y); g.lineTo(x - 16, y - 15); g.lineTo(x + 16, y - 15); g.lineTo(x + 22, y); g.closePath(); O(col, 3); g.beginPath(); g.ellipse(x, y - 15, 17, 5, 0, 0, TAU); O(col === '#ff4f6b' ? '#b9713a' : '#c9f0ff', 2.5); } }
  if (nt) { g.fillStyle = `rgba(30,18,80,${nt * 0.3})`; g.globalCompositeOperation = 'multiply'; g.fillStyle = nt === 1 ? '#c3bdf0' : '#f3d8d0'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; if (nt === 1) { const q = g.createRadialGradient(cx, fl, 20, cx, fl, 420); q.addColorStop(0, 'rgba(255,214,130,.9)'); q.addColorStop(1, 'rgba(255,214,130,0)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; } }
}
export function drawPlayBg(g, W, H, base, hour) { // nền lúc chơi: tường và mặt bàn
  const nt = sky(hour)[3], a = nt === 1; g.fillStyle = lin(g, 0, base, a ? '#1f4f9a' : '#2b8bd4', a ? '#3570b8' : '#63b8ea'); g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.1; g.fillStyle = '#fff'; for (let y = 30, k = 0; y < base; y += 74, k++) for (let x = (k & 1) * 54 + 14; x < W + 40; x += 108) { g.save(); g.translate(x, y); g.rotate(-0.25); paw(g, 15); g.restore(); } g.restore();
  const q = g.createRadialGradient(W * 0.3, 0, 10, W * 0.3, 0, Math.max(W, H) * 0.75); q.addColorStop(0, a ? 'rgba(120,190,255,.5)' : 'rgba(255,255,255,.6)'); q.addColorStop(1, a ? 'rgba(120,190,255,0)' : 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = lin(g, base, H, a ? '#a8653c' : '#e09550', a ? '#7c4428' : '#b5652f'); g.fillRect(0, base, W, H - base); g.fillStyle = INK; g.fillRect(0, base - 2, W, 4); g.fillStyle = 'rgba(255,230,180,.45)'; g.fillRect(0, base + 2, W, 5); g.strokeStyle = 'rgba(110,50,20,.3)'; g.lineWidth = 2; for (let y = base + 26, k = 0; y < H; y += 30 + k * 6, k++) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + 5, W * 0.6, y - 5, W, y + 2); g.stroke(); }
}

// ---------- biểu tượng (SVG) ----------
const IC = {
  leaf: '<path d="M12 21V11"/><path class="f" d="M12 13C4 13 3 7 3 4c5 0 9 2 9 9Zm0-2c0-6 4-8 9-8 0 5-2 9-9 9"/>',
  can: '<path class="f" d="M4 8v8c0 2 4 3.5 8 3.5s8-1.5 8-3.500V8"/><ellipse class="f" cx="12" cy="8" rx="8" ry="3.5"/><path d="M12 8h3"/>',
  bell: '<path class="f" d="M12 3a6 6 0 0 1 6 6c0 5 2 6 2 8H4c0-2 2-3 2-8a6 6 0 0 1 6-6Z"/><path d="M10 20.500h4"/>',
  yarn: '<circle class="f" cx="11" cy="12" r="8"/><path d="M5 8c5 0 10 4 12 9M4 13c4-1 8 2 9 6.500M9 4.500c4 1 8 4 9.5 7M17 18c2 2 4 1 5 2"/>',
  bowl: '<path class="f" d="M3 12h18l-2.5 7h-13Z"/><path class="f" d="M6 12c1-4 3.5-6 6-6s5 2 6 6"/>',
  hand: '<path class="f" d="M7 12V6a1.6 1.6 0 0 1 3.2 0V4.500a1.6 1.6 0 0 1 3.2 0V6a1.6 1.6 0 0 1 3.2 0v7c0 5-2 8-5.6 8S5.5 18 3.5 14c-1-2 1-3 2-1.800L7 14Z"/>',
  pillow: '<path class="f" d="M4 6c3 1.5 13 1.5 16 0 1.5 3 1.5 9 0 12-3-1.5-13-1.5-16 0-1.5-3-1.5-9 0-12Z"/>',
  comb: '<path class="f" d="M3 5h18v6H3Z"/><path d="M5 11v8M8.5 11v8M12 11v8M15.5 11v8M19 11v8"/>',
  fish: '<path class="f" d="M2.5 12C5 7.5 9 6 12.5 6c3 0 5 2 6.5 4l3-3v10l-3-3c-1.5 2-3.5 4-6.5 4C9 18 5 16.5 2.5 12Z"/><circle class="k" cx="7.5" cy="11" r="1.2"/>',
  mirror: '<ellipse class="f" cx="12" cy="9.5" rx="6.5" ry="7.5"/><path d="M12 17v5M9 8.500l3-3"/>',
  eye: '<path class="f" d="M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7S5 17 2 12Z"/><ellipse class="k" cx="12" cy="12" rx="2" ry="5"/>',
  magnet: '<path class="f" d="M5 4h4.500v8a2.5 2.5 0 0 0 5 0V4H19v8a7 7 0 0 1-14 0Z"/><path d="M5 8h4.500M14.5 8H19"/>',
  dna: '<path d="M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8.5 6h7M8.5 18h7M10 9.500h4"/>',
  paw: '<ellipse class="f" cx="12" cy="15.5" rx="5" ry="4.3"/><ellipse class="f" cx="5" cy="11" rx="2" ry="2.6"/><ellipse class="f" cx="9.3" cy="6.5" rx="2" ry="2.8"/><ellipse class="f" cx="14.7" cy="6.5" rx="2" ry="2.8"/><ellipse class="f" cx="19" cy="11" rx="2" ry="2.6"/>',
  flame: '<path class="f" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4 2.5-6 .5 1.5 1 2 2 2.500C11 8 10.5 5 12 2Z"/>',
  milk: '<path class="f" d="M6 9l3-5h6l3 5v12H6Z"/><path d="M6 9h12M9 4l3 5"/>',
  clock: '<circle class="f" cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  heart: '<path class="f" d="M12 20.500C5 15.5 2.5 12 2.5 8.500a4.7 4.7 0 0 1 9.5-1.5 4.7 4.7 0 0 1 9.5 1.500c0 3.5-2.5 7-9.5 12Z"/>',
  scale: '<rect class="f" x="4" y="5" width="16" height="15" rx="4"/><path d="M8 11a4 4 0 0 1 8 0ZM12 11l1.5-2"/>',
  nine: '<path class="f" d="M12 20.500C5 15.5 2.5 12 2.5 8.500a4.7 4.7 0 0 1 9.5-1.5 4.7 4.7 0 0 1 9.5 1.500c0 3.5-2.5 7-9.5 12Z"/><path d="M12 9v6M9 12h6"/>',
  twin: '<circle class="f" cx="8" cy="13" r="5.5"/><circle class="f" cx="16" cy="13" r="5.5"/><path d="M4 9V5l3 2.500M20 9V5l-3 2.5"/>',
  dice: '<rect class="f" x="4" y="4" width="16" height="16" rx="4"/><circle class="k" cx="8.5" cy="8.5" r="1.3"/><circle class="k" cx="15.5" cy="15.5" r="1.3"/><circle class="k" cx="12" cy="12" r="1.3"/>',
  crowd: '<circle class="f" cx="12" cy="8" r="4.5"/><circle class="f" cx="6.5" cy="15.5" r="4.5"/><circle class="f" cx="17.5" cy="15.5" r="4.5"/>',
  ring: '<circle class="f" cx="12" cy="10" r="7"/><circle class="w" cx="12" cy="10" r="3.5"/><circle class="f" cx="12" cy="19" r="2.5"/>',
  moon: '<path class="f" d="M20 14.500A8.5 8.5 0 1 1 10 3.500a7 7 0 0 0 10 11Z"/>',
  tails: '<path d="M12 21V9M12 21C9 17 7 14 7 8M12 21c3-4 5-7 5-13M12 21c-5-2-8-5-9-9M12 21c5-2 8-5 9-9"/><circle class="f" cx="12" cy="6" r="2.5"/><circle class="f" cx="7" cy="6" r="2"/><circle class="f" cx="17" cy="6" r="2"/><circle class="f" cx="3" cy="11" r="1.8"/><circle class="f" cx="21" cy="11" r="1.8"/>',
  bolt: '<path class="f" d="M14 2 4.5 13.500H11L9.5 22 19.5 10H13Z"/>',
  crown: '<path class="f" d="M3 8l4.5 4L12 4.5 16.5 12 21 8l-2 11H5Z"/>',
  box: '<path class="f" d="M3 9h18v11H3Z"/><path class="f" d="M3 9l3-5 6 5 6-5 3 5"/><path d="M10 14h4"/>',
  drop: '<path class="f" d="M12 2.500c4 5.5 7 8.5 7 12a7 7 0 0 1-14 0c0-3.5 3-6.5 7-12Z"/><path d="M8.5 15a3.5 3.5 0 0 0 3 3"/>',
  tri: '<path class="f" d="M12 3 22 20H2Z"/><path d="M8 13.500h8"/>',
  pig: '<ellipse class="f" cx="11.5" cy="13" rx="8" ry="6"/><path class="f" d="M18 10h3v5h-3"/><path d="M7.5 18.500V21M15 18.500V21M10 10h4"/><circle class="k" cx="16" cy="11.5" r="1"/>',
  star: '<path class="f" d="m12 2.5 2.9 6.2 6.6.8-4.9 4.6 1.3 6.700L12 17.500l-5.9 3.3 1.3-6.700L2.5 9.500l6.6-.8Z"/>',
  gear: '<path class="f" d="M10 2.500h4l.6 2.8 2.4 1.4 2.7-.9 2 3.4-2.1 1.900v2.800l2.1 1.9-2 3.4-2.7-.9-2.4 1.4-.6 2.800h-4l-.6-2.800L7 18.300l-2.7.9-2-3.4 2.1-1.900v-2.800L2.3 9.200l2-3.4 2.7.9 2.4-1.400Z"/><circle class="w" cx="12" cy="12.5" r="3"/>',
  door: '<path class="f" d="M5 21V8a7 7 0 0 1 14 0v13Z"/><circle class="k" cx="15.5" cy="14" r="1.2"/>',
  sofa: '<path class="f" d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path class="f" d="M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v7H3Z"/><path d="M5 18v2.500M19 18v2.5"/>',
  cup: '<path class="f" d="M7 3h10v7a5 5 0 0 1-10 0Z"/><path d="M7 5H3.500c0 4 1.5 5.5 3.8 5.500M17 5h3.500c0 4-1.5 5.5-3.8 5.500M12 15v5M8 20.500h8"/>',
  pause: '<path class="f" d="M6 4h4v16H6ZM14 4h4v16h-4Z"/>',
  shake: '<path class="f" d="M7 8h10v10H7Z"/><path d="M3.5 9.5 2 12l1.5 2.500M20.5 9.5 22 12l-1.5 2.500M9 5l3-2 3 2"/>',
  swap: '<path d="M4 9h14l-4-4.500M20 15H6l4 4.5"/>',
  home: '<path class="f" d="M3 11.5 12 3.500l9 8V21H3Z"/><path d="M10 21v-6h4v6"/>',
  play: '<path class="f" d="M6 3.500v17L20.5 12Z"/>',
  list: '<rect class="f" x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  sun: '<circle class="f" cx="12" cy="12" r="5"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.5 12H22M5 5l1.8 1.800M17.2 17.2 19 19M5 19l1.8-1.800M17.2 6.8 19 5"/>',
  cat: '<path class="f" d="M4 20V5l4.5 3.500h7L20 5v15c-3 1.5-13 1.5-16 0Z"/><circle class="k" cx="9" cy="13" r="1.3"/><circle class="k" cx="15" cy="13" r="1.3"/><path d="M10.5 16.500c.5.7 1.5.7 1.5 0 0 .7 1 .7 1.5 0"/>',
};
export const icon = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.paw}</svg>`;
export function catURL(id, size = 72, o = {}) { const d = Math.min(2, devicePixelRatio || 1), c = cv(size * d, size * d), g = c.getContext('2d'); c.style.width = c.style.height = size + 'px'; g.scale(d, d); drawCat(g, { b: id, x: size / 2, y: size * 0.57, r: size * 0.345, scale: d, ...o }); return c; }
