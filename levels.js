// Phiêu lưu: 8 vùng, mỗi vùng 15 màn, rồi Vùng Vô Tận. Số lượt và mốc sao nằm trong cal.js (bot chơi thử mà ra).
import { rng } from './run.js';
import { CAL } from './cal.js';
const B = (W, H, skin, o = {}) => ({ W, H, skin, ...o }), bar = (x1, y1, x2, y2, mv) => ({ x1, y1, x2, y2, r: 9, mv });
export const LV = 15;
export const WORLDS = [
  { id: 'bep', n: 'Bếp Nhà', d: 'Thùng gỗ chắn lối. Ghép ngay cạnh để đập vỡ.', boss: 'Chuột Trưởng', bd: 'Cứ 5 lượt thả, nó ném một thùng gỗ vào hộp.', cat: 'daubep', c: '#f2a65a' },
  { id: 'vuon', n: 'Vườn Sau', d: 'Chậu cây đứng yên giữa hộp, và lũ chuột nhắt chạy lung tung.', boss: 'Dưa Leo Tướng', bd: 'Cứ 5 lượt thả, một lát dưa leo dày rơi xuống.', cat: 'nonla', c: '#7cc45a' },
  { id: 'tuyet', n: 'Xứ Tuyết', d: 'Các bé bị đóng băng. Ghép sát bên để rã băng.', boss: 'Người Tuyết Cau Có', bd: 'Cứ 5 lượt thả, hai bé bị đóng băng.', cat: 'lentuyet', c: '#8fd3ee' },
  { id: 'tau', n: 'Tàu Đánh Cá', d: 'Con tàu chòng chành, có khoang ngập nước.', boss: 'Bạch Tuộc Mực', bd: 'Cứ 6 lượt thả, nó xô tàu và phun mực đen kịt.', cat: 'thuyen', c: '#3f8fd0' },
  { id: 'xuong', n: 'Xưởng Len', d: 'Kệ trượt qua lại, sàn băng chuyền, và len quấn rối.', boss: 'Máy Dệt Điên', bd: 'Cứ 5 lượt thả, nó quấn len hai bé.', cat: 'muilen', c: '#d77fb5' },
  { id: 'cho', n: 'Chợ Đêm', d: 'Khách đặt bé theo cỡ. Canh chừng đồng hồ báo thức!', boss: 'Chó Bun Ồn Ào', bd: 'Cứ 4 lượt thả, nó sủa làm cả đàn nhảy dựng.', cat: 'ninja', c: '#8a5bd0' },
  { id: 'nui', n: 'Núi Gió', d: 'Gió đổi chiều liên tục. Có bé mắc kẹt trong bong bóng.', boss: 'Quạ Gió', bd: 'Cứ 5 lượt thả, nó thổi bạt cả đàn và thả lại bé trên cùng.', cat: 'mamoi', c: '#5fb8a0' },
  { id: 'vutru', n: 'Trạm Vũ Trụ', d: 'Trọng lực yếu, có hai hố dịch chuyển thông nhau.', boss: 'Chuột Vũ Trụ', bd: 'Cứ 5 lượt thả, tia của nó làm hai bé co lại một cỡ.', cat: 'phihanh', c: '#4b57c8' },
];
export const BOSSID = ['chuot', 'dua', 'tuyet', 'muc', 'may', 'cho', 'qua', 'ufo'];
const box = {
  bep: B(400, 500, 'carton'), gio: B(440, 430, 'gio'), giay: B(344, 500, 'giay'),
  v1: B(420, 500, 'go', { pegs: [[210, 300, 26]] }), v2: B(420, 500, 'go', { pegs: [[120, 290, 22], [300, 290, 22]] }), v3: B(440, 510, 'chau', { slant: 50, pegs: [[220, 250, 24]] }), v4: B(430, 510, 'go', { pegs: [[108, 220, 18], [215, 300, 20], [322, 220, 18]] }),
  t1: B(400, 490, 'da'), t2: B(410, 510, 'da', { bowl: 1 }), t3: B(360, 500, 'da'),
  s1: B(410, 480, 'tau', { tilt: [0.16, 6] }), s2: B(400, 500, 'tau', { water: 230 }), s3: B(410, 490, 'tau', { tilt: [0.26, 5] }), s4: B(410, 500, 'tau', { tilt: [0.15, 6.5], water: 300 }),
  x1: B(420, 500, 'may', { bars: [bar(150, 290, 270, 290, [95, 0, 6])] }), x2: B(410, 490, 'may', { belt: [70, 0] }), x3: B(420, 510, 'may', { bars: [bar(40, 250, 130, 280), bar(290, 280, 380, 250)] }), x4: B(420, 510, 'may', { belt: [85, 9], bars: [bar(165, 300, 255, 300, [110, 0, 7])] }), x5: B(430, 510, 'may', { bars: [bar(90, 230, 170, 230, [0, 60, 7]), bar(260, 300, 340, 300, [0, 60, 7, 3.1])] }),
  c1: B(400, 490, 'long'), c2: B(440, 440, 'long'), c3: B(350, 500, 'long'), c4: B(410, 510, 'long', { bowl: 1 }),
  n1: B(410, 490, 'tre', { wind: [420, 6] }), n2: B(420, 500, 'tre', { wind: [560, 5] }), n3: B(430, 500, 'tre', { slant: 50, wind: [380, 7] }), n4: B(420, 500, 'tre', { wind: [420, 6], pegs: [[210, 290, 22]] }),
  u1: B(410, 510, 'tram', { g: 0.4 }), u2: B(420, 510, 'tram', { g: 0.6, por: [60, 300, 360, 170] }), u3: B(420, 510, 'tram', { g: 0.45, pegs: [[120, 280, 20], [300, 280, 20]] }), u4: B(420, 510, 'tram', { por: [210, 420, 210, 120], g: 0.7 }), u5: B(420, 510, 'tram', { g: 0.5, tilt: [0.25, 8] }),
};
const M = (t, n) => ['make', t - 1, n], K = (s, n) => ['break', s, n], V = (...a) => ['serve', a.map(x => x - 1)], S = ['score', 0], C = n => ['clean', n], MO = n => ['mouse', n], BOSS = ['boss', 0], HOLD = ['hold', 0];
// [hộp, mục tiêu, thêm]. Cỡ viết theo số người chơi thấy (1 tới 11).
const SPEC = [
  // Bếp Nhà
  [['bep', [M(4, 2)], { dm: 2 }], ['bep', [M(5, 2)], { dm: 2 }], ['bep', [K('hop', 3)], { pre: [['hop', 3, 1]] }], ['bep', [S], { drops: 18 }], ['bep', [M(6, 1)]], ['bep', [V(4, 5, 5)]], ['bep', [C(3)], { pre: [['cat', 4, 0], ['cat', 3, 1], ['cat', 2, 2]], seq: [2, 2, 1, 1, 0, 0] }], ['gio', [K('hop', 5)], { pre: [['hop', 5, 1, 1]] }], ['bep', [M(6, 1)], { seq: [4, 1, 3, 1, 2, 4, 3] }], ['gio', [M(6, 2)]], ['bep', [S], { time: 45 }], ['bep', [V(5, 5, 6, 5)]], ['giay', [C(3)], { pre: [['cat', 4, 1], ['cat', 2, 2], ['cat', 1, 3]], seq: [4, 3, 2, 2, 1, 1, 1, 1] }], ['bep', [K('hop', 6), M(6, 1)], { pre: [['hop', 6, 2, 2]] }], ['bep', [BOSS]]],
  // Vườn Sau
  [['v1', [M(6, 1)]], ['bep', [MO(3)], { pre: [['chuot', 3]] }], ['v1', [S], { drops: 20 }], ['v2', [K('dua', 4)], { pre: [['dua', 4, 2]] }], ['v1', [V(4, 5, 6)]], ['v2', [S], { time: 45 }], ['v2', [MO(5)], { pre: [['chuot', 5]] }], ['v1', [M(6, 1)], { seq: [2, 4, 2, 3, 4, 1, 0, 0] }], ['gio', [HOLD], { time: 40, rain: 2.6 }], ['v4', [M(6, 2)]], ['v1', [C(3)], { pre: [['cat', 4, 0], ['cat', 4, 1], ['cat', 4, 2]], seq: [4, 3, 2, 2, 1, 1] }], ['v3', [MO(4), M(6, 1)], { pre: [['chuot', 4]] }], ['v4', [V(5, 6, 5, 6)]], ['v3', [K('dua', 6), S], { pre: [['dua', 6, 2]], sc: 1 }], ['v1', [BOSS]]],
  // Xứ Tuyết
  [['t1', [K('bang', 4)], { pre: [['bang', 4, 1, 2]] }], ['t1', [M(6, 1)], { pre: [['bang', 4, 1, 3]] }], ['t2', [K('bang', 5)], { pre: [['bang', 5, 1, 2]] }], ['t2', [S], { drops: 20, pre: [['bang', 5, 1, 3]] }], ['t1', [K('bang', 4)], { pre: [['bang', 4, 2, 3]] }], ['t3', [V(5, 5, 6)], { pre: [['bang', 3, 1, 3]] }], ['t1', [M(6, 1)], { seq: [3, 3, 4, 2, 1, 1, 2], pre: [['bang', 1, 1, 2]] }], ['t2', [S], { time: 50, pre: [['bang', 5, 1, 2]] }], ['t1', [K('bang', 5), K('hop', 3)], { pre: [['bang', 5, 1, 3], ['hop', 3, 2, 1]] }], ['t2', [M(7, 1)], { pre: [['bang', 3, 1, 4]] }], ['t3', [C(3)], { pre: [['bang', 3, 1, 1], ['cat', 4, 1], ['cat', 3, 2]], seq: [4, 3, 3, 1, 1, 0, 0] }], ['t1', [HOLD], { time: 45, rain: 2.5, pre: [['bang', 4, 1, 1]] }], ['t2', [K('bang', 8)], { pre: [['bang', 8, 1, 2]] }], ['t1', [K('bang', 5), M(7, 1)], { pre: [['bang', 5, 2, 3]] }], ['t1', [BOSS]]],
  // Tàu Đánh Cá
  [['s1', [M(6, 1)]], ['s2', [M(6, 1)]], ['s1', [MO(4)], { pre: [['chuot', 4]] }], ['s2', [S], { drops: 20 }], ['s1', [V(5, 6, 5)]], ['s2', [K('hop', 5)], { pre: [['hop', 5, 1, 2]] }], ['s3', [S], { time: 50 }], ['s1', [M(6, 1)], { seq: [4, 2, 3, 2, 3, 1, 1, 0] }], ['s4', [M(6, 2)]], ['s2', [C(3)], { pre: [['cat', 5, 1], ['cat', 4, 2], ['cat', 2, 3]], seq: [3, 3, 2, 1] }], ['s3', [K('hop', 6)], { pre: [['hop', 6, 2, 1]] }], ['s2', [HOLD], { time: 45, rain: 2.4 }], ['s4', [V(5, 6, 6, 5)]], ['s3', [MO(5), M(7, 1)], { pre: [['chuot', 5]] }], ['s1', [BOSS]]],
  // Xưởng Len
  [['x1', [M(6, 1)]], ['x2', [M(6, 1)]], ['bep', [K('len', 4)], { pre: [['len', 4, 1, 3]] }], ['x1', [S], { drops: 20 }], ['x2', [K('len', 5)], { pre: [['len', 5, 1, 2]] }], ['x3', [V(5, 6, 5)]], ['x1', [S], { time: 50 }], ['x2', [M(6, 1)], { seq: [3, 2, 4, 1, 3, 1, 2] }], ['x3', [M(6, 2)]], ['x4', [MO(5)], { pre: [['chuot', 5]] }], ['x1', [C(3)], { pre: [['len', 2, 1, 2], ['cat', 4, 1], ['cat', 4, 2]], seq: [4, 3, 2, 1, 1] }], ['x5', [M(7, 1)]], ['x2', [HOLD], { time: 50, rain: 2.4 }], ['x4', [K('len', 6), M(6, 1)], { pre: [['len', 6, 1, 3]] }], ['x1', [BOSS]]],
  // Chợ Đêm
  [['c1', [V(4, 5, 5, 6)], { vis: 2 }], ['c1', [K('gio', 3)], { pre: [['gio', 3, 7]] }], ['c2', [V(5, 6, 5, 6)], { vis: 2 }], ['c1', [S], { drops: 22, rule: 'dien' }], ['c4', [K('gio', 3), M(6, 1)], { pre: [['gio', 3, 8]] }], ['c3', [V(5, 5, 6, 6)], { vis: 2 }], ['c1', [S], { time: 50, pre: [['gio', 2, 9]] }], ['c1', [M(7, 1)], { rule: 'dien' }], ['c4', [V(6, 5, 7)], { vis: 2 }], ['c2', [MO(6)], { pre: [['chuot', 6]], rule: 'dien' }], ['c3', [M(6, 1)], { seq: [2, 3, 1, 4, 3, 1, 2] }], ['c1', [C(3)], { pre: [['cat', 5, 1], ['cat', 4, 2], ['cat', 3, 3]], seq: [4, 4, 4, 4, 3, 2, 1] }], ['c2', [HOLD], { time: 50, rain: 2.3 }], ['c4', [V(5, 6, 7, 6)], { vis: 3, pre: [['gio', 2, 9]] }], ['c1', [BOSS]]],
  // Núi Gió
  [['n1', [M(6, 1)]], ['t1', [K('bong', 3)], { pre: [['bong', 3, 1, 3]], sk: 'tre' }], ['n1', [S], { drops: 20 }], ['n2', [M(6, 2)]], ['n1', [K('bong', 4)], { pre: [['bong', 4, 1, 2]] }], ['n3', [V(5, 6, 6)]], ['n1', [S], { time: 50 }], ['n1', [M(6, 1)], { seq: [4, 3, 1, 2, 3, 2, 1, 0] }], ['n4', [MO(5)], { pre: [['chuot', 5]] }], ['n2', [K('bong', 4), M(6, 1)], { pre: [['bong', 4, 1, 3]] }], ['n1', [C(3)], { pre: [['cat', 5, 0], ['cat', 4, 1], ['cat', 4, 2]], seq: [4, 3, 2, 2, 1, 0] }], ['n4', [M(7, 1)]], ['n2', [HOLD], { time: 50, rain: 2.3 }], ['n3', [K('bong', 6)], { pre: [['bong', 6, 1, 2]] }], ['n1', [BOSS]]],
  // Trạm Vũ Trụ
  [['u1', [M(6, 1)]], ['u2', [M(6, 1)]], ['u1', [K('bong', 4)], { pre: [['bong', 4, 1, 3]] }], ['u2', [S], { drops: 22 }], ['u3', [V(5, 6, 6)], { vis: 2 }], ['u4', [K('hop', 6)], { pre: [['hop', 6, 1, 2]] }], ['u1', [S], { time: 55 }], ['u2', [M(6, 1)], { seq: [1, 4, 2, 3, 3, 2, 3, 1, 0] }], ['u5', [M(7, 1)]], ['u3', [MO(6)], { pre: [['chuot', 6]] }], ['u4', [K('bang', 6)], { pre: [['bang', 6, 1, 3]] }], ['u2', [HOLD], { time: 55, rain: 2.2 }], ['u5', [V(6, 6, 7, 6)], { vis: 2 }], ['u4', [K('bong', 3), K('len', 3), M(6, 1)], { pre: [['bong', 3, 1, 3], ['len', 3, 1, 3]] }], ['u2', [BOSS]]],
];
export const TOTAL = SPEC.length * LV;
const TWIST = [['', null], ['Gió nhẹ', b => { b.wind ||= [320, 7]; }], ['Chòng chành', b => { b.tilt ||= [0.13, 7]; }], ['Trọng lực yếu', b => { b.g ||= 0.55; }], ['Lật gương', () => 0], ['Hộp hẹp', (b, L) => { if (!b.pegs && !b.bars && !b.por && !b.slant) { b.W -= 26; L.more = 2; } }]];
export function level(n, raw) { // n bắt đầu từ 1
  if (n > TOTAL) return wild(n);
  const w = Math.floor((n - 1) / LV), i = (n - 1) % LV, [bx, g, o = {}] = SPEC[w][i], c = raw ? {} : CAL[n - 1] || {}, L = { n, w, i, seed: n, ...o, box: { ...box[bx] }, g: g.map(x => x.slice()) };
  if (o.sk) L.box.skin = o.sk; if (L.rain) { const b = L.box, k = 290 / b.H; b.H = 290; if (b.water) b.water *= k; if (b.por) b.por = b.por.map((v, j) => j % 2 ? v * k : v); } // màn mưa: hộp thấp
  if (i === LV - 1) L.boss = [BOSSID[w], w === 3 ? 6 : w === 5 ? 4 : 5]; if (c.d) L.drops = c.d; if (c.r) L.rain = c.r; if (c.n) L.g[0][1] = c.n; L.s2 = c.a ?? 0; L.s3 = c.b ?? 0; for (const q of L.g) if ((q[0] === 'score' || q[0] === 'boss') && c.g) q[1] = c.g; return L;
}
// Vùng Vô Tận: trộn màn gốc với luật phụ, không bao giờ hết
function wild(n) {
  const R = rng(n * 7919), k = n - TOTAL, boss = k % 10 === 0; let m; do m = 1 + Math.floor(R() * TOTAL); while (((m - 1) % LV === LV - 1) !== boss || (k < 30 && m < 16)); const L = level(m), T = TWIST[L.seq ? 0 : Math.floor(R() * TWIST.length)], up = 1 + Math.min(0.35, k * 0.004); L.n = n; L.src = m; L.seed = n; L.wild = 1; L.twist = T[0]; const b = L.box;
  if (T[1]) T[1](b, L); if (T[0] === 'Lật gương') { if (b.pegs) b.pegs = b.pegs.map(([x, y, r]) => [b.W - x, y, r]); if (b.por) b.por = [b.W - b.por[0], b.por[1], b.W - b.por[2], b.por[3]]; if (b.belt) b.belt = [-b.belt[0], b.belt[1]]; }
  if (L.drops) L.drops += (T[0] && T[0] !== 'Lật gương' ? 3 : 0) + (L.more || 0); for (const q of L.g) if (q[0] === 'score' || q[0] === 'boss') q[1] = Math.round(q[1] * up / 10) * 10; return L;
}
export const isBoss = n => (n > TOTAL ? (n - TOTAL) % 10 === 0 : n % LV === 0);
export const goalText = g => ({ make: () => `Ghép ra ${g.n} bé cỡ ${g.t + 1}`, score: () => `Đạt ${g.n.toLocaleString('vi-VN')} điểm`, serve: () => `Giao ${g.n} bé đúng cỡ khách đặt`, clean: () => `Dọn hộp còn nhiều nhất ${g.n} bé`, mouse: () => `Bắt ${g.n} chú chuột`, boss: () => 'Hạ trùm', hold: () => 'Mưa thùng gỗ! Giữ hộp không tràn tới hết giờ', break: () => ({ hop: `Đập vỡ ${g.n} thùng gỗ`, dua: `Đập vỡ ${g.n} lát dưa leo`, bang: `Rã băng cho ${g.n} bé`, len: `Gỡ len cho ${g.n} bé`, bong: `Cứu ${g.n} bé trong bong bóng`, gio: `Tắt ${g.n} đồng hồ báo thức` })[g.s] })[g.k]();
export const CAFE = { n: 1, cafe: 1, lives: 3, vis: 3, box: B(430, 470, 'long'), g: [['serve', []]], shake: 2, swap: 5, claw: 2 };
export const PLANET = { W: 440, H: 440, skin: 'hanh', pl: [206, 38] };
