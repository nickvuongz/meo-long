// Mèo Lỏng: toàn bộ nội dung game (mèo, bùa, khắc tinh, thùng, độ khó, nội thất, thành tựu)
// Muốn thêm mèo / bùa mới: thêm một dòng vào mảng tương ứng là đủ.

// Bán kính và điểm cơ bản theo cỡ (chỉ số 0 = cỡ 1)
export const RAD = [15, 20, 27, 34, 43, 53, 64, 77, 91, 107, 124];
export const PTS = [0, 3, 7, 14, 26, 45, 80, 140, 240, 420, 750];
export const BANG = 2500; // hai bé cỡ 11 nhập vào nhau

// Màu lông: b nền, d hoa văn, w bụng/mõm, p kiểu hoa văn, e mắt, a phụ kiện, dk lông tối, f lông xù, tc tai cụp, lim mắt lim dim, xeo độ xếch của mí
// nha: 1 là mèo thật của chủ nhà, ai cũng có sẵn, không bán ngoài cửa
export const BREEDS = [
  // cỡ 1
  { id: 'dau', t: 0, n: 'Hạt Đậu', q: 0, c: { b: '#ffe2ae', d: '#eebd78', w: '#fff6e2', p: 'solid' } },
  { id: 'me', t: 0, n: 'Hạt Mè', q: 1, c: { b: '#4d4659', d: '#38323f', w: '#6b6379', p: 'solid', e: '#ffd84a', dk: 1 }, ab: ['drop', 5, 2] },
  { id: 'de', t: 0, n: 'Hạt Dẻ', q: 1, c: { b: '#b9714a', d: '#8a4c30', w: '#f2cfa8', p: 'tabby' }, ab: ['fish', 8, 3, 1] },
  { id: 'ngoc', t: 0, n: 'Ngọc Trai', q: 3, c: { b: '#f6f1ff', d: '#cfc3f2', w: '#ffffff', p: 'pearl', e: '#7d8cff' }, ab: ['jump', 10, 4] },
  // cỡ 2
  { id: 'muop', t: 1, n: 'Mướp Con', q: 0, c: { b: '#a9b0bd', d: '#6a7282', w: '#eef1f5', p: 'tabby', e: '#8fd05a' } },
  { id: 'sua', t: 1, n: 'Sữa Hộp', q: 1, c: { b: '#ffffff', d: '#9aa3b5', w: '#ffffff', p: 'cow', e: '#5bb5ff' }, ab: ['grow', 0.02, 0.01] },
  { id: 'matcha', t: 1, n: 'Matcha', q: 2, c: { b: '#bfd98a', d: '#8fb257', w: '#f3f9dc', p: 'tabby' }, ab: ['time', 0.6, 0.2] },
  { id: 'daudo', t: 1, n: 'Đậu Đỏ', q: 1, c: { b: '#c4574f', d: '#8f332f', w: '#f8cfc2', p: 'solid' }, ab: ['push', 20, 10] },
  // cỡ 3
  { id: 'cam', t: 2, n: 'Cam Sành', q: 0, c: { b: '#ff9d3c', d: '#e06a17', w: '#ffe9cb', p: 'tabby', e: '#6cc24a' } },
  { id: 'quyt', t: 2, n: 'Quýt Đường', q: 1, c: { b: '#ffb765', d: '#ff8a2a', w: '#ffffff', p: 'tux' }, ab: ['eat', 1, 0.5] },
  { id: 'caphe', t: 2, n: 'Cà Phê Sữa', q: 2, c: { b: '#d8b08a', d: '#7a4b2e', w: '#fff1df', p: 'point', e: '#5bb5ff' }, ab: ['lick', 16, 6] },
  { id: 'hoang', t: 2, n: 'Hoàng Thượng', q: 3, c: { b: '#ffd34d', d: '#e59a12', w: '#fff3c2', p: 'gold', a: 'crown' }, ab: ['fish', 20, 7, 2] },
  // cỡ 4
  { id: 'bo', t: 3, n: 'Bò Sữa', q: 0, c: { b: '#ffffff', d: '#3d3646', w: '#ffffff', p: 'cow', e: '#ffd84a' } },
  { id: 'quy', t: 3, n: 'Quý Ông', q: 1, c: { b: '#3f3948', d: '#2c2733', w: '#ffffff', p: 'tux', e: '#8fd05a', a: 'bow', dk: 1 }, ab: ['rmult', 0.15, 0.06] },
  { id: 'truc', t: 3, n: 'Gấu Trúc', q: 2, c: { b: '#ffffff', d: '#35303d', w: '#ffffff', p: 'panda' }, ab: ['shake', 8, 3] },
  { id: 'ma', t: 3, n: 'Mèo Ma', q: 3, c: { b: '#d9ecff', d: '#a4c8ee', w: '#ffffff', p: 'ghost', e: '#5b7bff' }, ab: ['jump', 14, 5] },
  { id: 'bacxiu', t: 3, n: 'Bạc Xỉu', q: 0, nha: 1, c: { b: '#d3d5da', d: '#8b909b', w: '#ffffff', p: 'bac', e: '#cdbb4f', a: 'ao', tc: 1, lim: 0.3, xeo: -0.06 }, ab: ['time', 0.5, 0] },
  // cỡ 5
  { id: 'xiem', t: 4, n: 'Xiêm La', q: 0, c: { b: '#f3dfc6', d: '#5b3b30', w: '#fff3e2', p: 'point', e: '#3fa9ff' } },
  { id: 'tuyetson', t: 4, n: 'Tuyết Sơn', q: 1, c: { b: '#eef4fb', d: '#8fa9c9', w: '#ffffff', p: 'point', e: '#3f7dff', f: 1 }, ab: ['pts', 60, 25] },
  { id: 'soco', t: 4, n: 'Sô-cô-la', q: 2, c: { b: '#7a4a35', d: '#54301f', w: '#c98f6c', p: 'tabby', e: '#ffd84a', a: 'bell', dk: 1 }, ab: ['drop', 20, 8] },
  { id: 'dao', t: 4, n: 'Anh Đào', q: 3, c: { b: '#ffc2d4', d: '#ff8fb0', w: '#fff2f6', p: 'solid', a: 'flower' }, ab: ['lick', 38, 12] },
  { id: 'cacao', t: 4, n: 'Ca Cao', q: 0, nha: 1, c: { b: '#e9d3ae', d: '#4b3024', w: '#f6e8cf', p: 'point', e: '#a9cfe8', a: 'ao', tc: 1, lim: 0.32, xeo: 0.2, mk: 1 }, ab: ['fish', 15, 0, 3] },
  // cỡ 6
  { id: 'tamthe', t: 5, n: 'Tam Thể', q: 0, c: { b: '#fffdf8', d: '#f28a2e', w: '#ffffff', p: 'calico', e: '#8fd05a' } },
  { id: 'kham', t: 5, n: 'Khảm Đồi Mồi', q: 1, c: { b: '#4b3a38', d: '#d9782f', w: '#7a5c50', p: 'tortie', e: '#ffd84a', dk: 1 }, ab: ['gold', 25, 9] },
  { id: 'than', t: 5, n: 'Than Đá', q: 2, c: { b: '#38343f', d: '#26232b', w: '#4d4856', p: 'solid', e: '#ff7a3c', a: 'bell', dk: 1 }, ab: ['xm', 2, 0.4] },
  { id: 'luu', t: 5, n: 'Lựu Đỏ', q: 2, c: { b: '#f0596a', d: '#b92c44', w: '#ffd9d6', p: 'tabby', a: 'scarf' }, ab: ['time', 1.2, 0.3] },
  // cỡ 7
  { id: 'xam', t: 6, n: 'Anh Lông Ngắn', q: 0, c: { b: '#7f90a8', d: '#62728a', w: '#a9b7ca', p: 'solid', e: '#ffae2e' } },
  { id: 'robot', t: 6, n: 'Rô-bốt', q: 2, c: { b: '#c4ced8', d: '#7d8b99', w: '#e9eef2', p: 'metal', e: '#2fe0d0', a: 'antenna' }, ab: ['claw', 18, 7] },
  { id: 'song', t: 6, n: 'Sóng Biển', q: 1, c: { b: '#7fd0f5', d: '#2382c9', w: '#ffffff', p: 'wave' }, ab: ['push', 50, 20] },
  { id: 'ninja', t: 6, n: 'Ninja', q: 3, c: { b: '#454058', d: '#2f2b3f', w: '#f2d7bd', p: 'mask', e: '#ffd84a', a: 'band', dk: 1 }, ab: ['cut', 3, 1] },
  // cỡ 8
  { id: 'bao', t: 7, n: 'Báo Gấm', q: 0, c: { b: '#efb256', d: '#5f3a1f', w: '#fff0d2', p: 'spots', e: '#8fd05a' } },
  { id: 'tuyet', t: 7, n: 'Báo Tuyết', q: 1, c: { b: '#e3e6ec', d: '#5d6472', w: '#ffffff', p: 'spots', e: '#6fd0ff', f: 1 }, ab: ['pts', 100, 45] },
  { id: 'ho', t: 7, n: 'Hổ Con', q: 2, c: { b: '#ff8f2b', d: '#3a2420', w: '#ffffff', p: 'tiger', e: '#ffd84a' }, ab: ['xm', 2.5, 0.5] },
  { id: 'keo', t: 7, n: 'Kẹo Dẻo', q: 3, c: { b: '#ffb3d9', d: '#8fd6ff', w: '#fff3fb', p: 'candy' }, ab: ['grow', 0.35, 0.12] },
  // cỡ 9
  { id: 'batu', t: 8, n: 'Ba Tư', q: 0, c: { b: '#fff3e0', d: '#efc894', w: '#ffffff', p: 'solid', e: '#ff9a3c', a: 'ribbon', f: 1 } },
  { id: 'sutu', t: 8, n: 'Sư Tử Giấy', q: 2, c: { b: '#f7bb52', d: '#a8521f', w: '#fff0cf', p: 'solid', a: 'mane' }, ab: ['xm', 3, 0.6] },
  { id: 'rong', t: 8, n: 'Rồng Con', q: 3, c: { b: '#38b8a2', d: '#1b7d73', w: '#e3f7d8', p: 'scale', e: '#ffd84a', a: 'horn' }, ab: ['cut', 7, 2] },
  { id: 'banhmi', t: 8, n: 'Bánh Mì', q: 1, c: { b: '#d9924a', d: '#a65f24', w: '#ffe2ae', p: 'bread' }, ab: ['dropn', 2, 0.5] },
  // cỡ 10
  { id: 'maine', t: 9, n: 'Maine Coon', q: 0, c: { b: '#a5795a', d: '#5b3a2a', w: '#f7e5cf', p: 'tabby', e: '#c9e052', f: 1 } },
  { id: 'taiphu', t: 9, n: 'Thần Tài', q: 2, c: { b: '#fffaf0', d: '#f2b81d', w: '#ffffff', p: 'cow', a: 'bigbell' }, ab: ['fishn', 8, 3] },
  { id: 'nui', t: 9, n: 'Núi Lửa', q: 2, c: { b: '#4b2e35', d: '#ff6b2b', w: '#7a4040', p: 'lava', e: '#ffd84a', dk: 1 }, ab: ['eat', 4, 1] },
  { id: 'nguyet', t: 9, n: 'Nguyệt', q: 3, c: { b: '#fff1b8', d: '#e8cf7d', w: '#fffbe6', p: 'moon', e: '#6a7bff' }, ab: ['heart', 30, 12] },
  // cỡ 11
  { id: 'vutru', t: 10, n: 'Vũ Trụ', q: 0, c: { b: '#3b2f86', d: '#d65bb8', w: '#8a7bea', p: 'galaxy', e: '#8ff0ff', dk: 1 } },
  { id: 'cauvong', t: 10, n: 'Cầu Vồng', q: 2, c: { b: '#ffffff', d: '#ff6b81', w: '#ffffff', p: 'rainbow' }, ab: ['grow', 1.5, 0.5] },
  { id: 'mattroi', t: 10, n: 'Mặt Trời', q: 3, c: { b: '#ffc531', d: '#ff7a1f', w: '#fff0b0', p: 'sun', a: 'rays' }, ab: ['heart', 100, 0] },
  { id: 'hoden', t: 10, n: 'Hố Đen', q: 3, c: { b: '#1f1a2c', d: '#ff9a3c', w: '#4a3d66', p: 'hole', e: '#ffb45a', dk: 1 }, ab: ['eat', 8, 2] },
  // mèo vùng: hạ trùm Phiêu lưu để rước về, lên sao theo số sao gom được ở vùng đó
  { id: 'nonla', t: 2, n: 'Nón Lá', q: 2, w: 1, c: { b: '#f0c48a', d: '#c98a4e', w: '#fff5e2', p: 'tabby', a: 'nonla', e: '#6fb84a' }, ab: ['drop', 12, 3] },
  { id: 'muilen', t: 3, n: 'Cuộn Len', q: 2, w: 4, c: { b: '#f6d6e6', d: '#e39cc0', w: '#ffffff', p: 'tabby', a: 'pompom', e: '#b065d8' }, ab: ['time', 1, 0.3] },
  { id: 'ninja', t: 4, n: 'Ninja Đêm', q: 2, w: 5, c: { b: '#5a5470', d: '#3d3850', w: '#8d86a6', p: 'tux', a: 'ninja', e: '#ffe25e', dk: 1 }, ab: ['shake', 14, 4] },
  { id: 'daubep', t: 5, n: 'Đầu Bếp', q: 2, w: 0, c: { b: '#ffe6c2', d: '#eaa764', w: '#ffffff', p: 'calico', a: 'chef', e: '#58a6dd' }, ab: ['fish', 45, 8, 5] },
  { id: 'lentuyet', t: 6, n: 'Mũ Len Tuyết', q: 2, w: 2, c: { b: '#eaf4ff', d: '#a9c4e0', w: '#ffffff', p: 'tabby', a: 'beanie', e: '#3f9fe8', f: 1 }, ab: ['pts', 40, 15] },
  { id: 'thuyen', t: 7, n: 'Thuyền Trưởng', q: 2, w: 3, c: { b: '#9fb4cc', d: '#6a829e', w: '#f2f6fa', p: 'tabby', a: 'captain', e: '#ffb13d' }, ab: ['dropn', 2, 0.5] },
  { id: 'mamoi', t: 8, n: 'Mầm Núi', q: 2, w: 6, c: { b: '#dff0c0', d: '#a4c878', w: '#fbfff0', p: 'solid', a: 'laf', e: '#3f9a5a', f: 1 }, ab: ['eat', 2, 0.5] },
  { id: 'phihanh', t: 9, n: 'Phi Hành Gia', q: 3, w: 7, c: { b: '#ffffff', d: '#c3c9de', w: '#ffffff', p: 'cow', a: 'helmet', e: '#6a7dff' }, ab: ['rmult', 1.5, 0.5] },
];
export const BREED = Object.fromEntries(BREEDS.map(b => [b.id, b]));
export const DEFAULT_TEAM = BREEDS.filter(b => !b.q && !b.nha).map(b => b.id), NHA = BREEDS.filter(b => b.nha), VUNG = BREEDS.filter(b => b.w != null).sort((a, b) => a.w - b.w);
export const START_TEAM = DEFAULT_TEAM.map((id, t) => (NHA.find(b => b.t === t) || { id }).id);
const TEN = Object.fromEntries(NHA.map(b => [b.id, b.n]));
export const cleanName = s => String(s || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const setNames = o => { for (const b of NHA) b.n = cleanName(o && o[b.id]) || TEN[b.id]; };
export const QN = ['Thường', 'Hiếm', 'Quý', 'Huyền thoại'];

const vn = x => String(Math.round(x * 100) / 100).replace('.', ',');
export const abVal = (b, star) => b.ab[1] + b.ab[2] * (star - 1);
export function abText(b, star = 1) {
  if (!b.ab) return 'Giống khởi đầu, không có tài lẻ.';
  const v = abVal(b, star), n = vn(v), k = b.ab[0];
  const when = b.t === 10 ? 'Khi xuất hiện: ' : 'Ghép hai bé: ';
  return when + ({
    drop: `${n}% nhận thêm 1 lượt thả`,
    dropn: `nhận thêm ${Math.floor(v)} lượt thả`,
    fish: `${n}% nhặt được ${b.ab[3]} cá`,
    fishn: `nhặt được ${Math.floor(v)} cá`,
    jump: `${n}% nhảy thẳng 2 cỡ`,
    grow: `+${n} hệ số đến hết chuyến`,
    rmult: `+${n} hệ số đến hết ải`,
    time: `giữ combo thêm ${n} giây`,
    push: `tạo sóng đẩy xung quanh, +${n}% điểm`,
    eat: `ăn luôn ${Math.floor(v)} bé nhỏ gần đó`,
    lick: `${n}% liếm một bé gần đó lớn thêm 1 cỡ`,
    pts: `+${n}% điểm`,
    shake: `${n}% nhận thêm 1 lần Lắc hộp`,
    claw: `${n}% nhận thêm 1 lần Nhấc gáy`,
    gold: `${n}% hóa thành bé vàng`,
    xm: `×${n} điểm`,
    cut: `giảm ${n}% mục tiêu của ải`,
    heart: v >= 100 ? 'nhận thêm 1 mạng' : `${n}% nhận thêm 1 mạng`,
  })[k] + '.';
}

// Bùa: q độ hiếm, lv cấp Sen mở khóa, m số lần cộng dồn tối đa, f thay đổi chỉ số (k) khi nhặt
export const PERKS = [
  { id: 'co', n: 'Cỏ Mèo', d: '+0,6 hệ số', i: 'leaf', q: 0, lv: 1, m: 9, f: k => { k.mult += 0.6; } },
  { id: 'pate', n: 'Pate Thượng Hạng', d: '+30% điểm', i: 'can', q: 0, lv: 1, m: 9, f: k => { k.pct += 0.3; } },
  { id: 'chuong', n: 'Chuông Nhỏ', d: 'Combo giữ lâu thêm 0,4 giây', i: 'bell', q: 0, lv: 1, m: 4, f: k => { k.cwin += 0.4; } },
  { id: 'len', n: 'Cuộn Len', d: '+1 lần Lắc hộp mỗi ải', i: 'yarn', q: 0, lv: 1, m: 4, f: k => { k.shake++; } },
  { id: 'hat', n: 'Hạt Khô', d: '+3 lượt thả mỗi ải', i: 'bowl', q: 0, lv: 1, m: 5, f: k => { k.drops += 3; } },
  { id: 'gang', n: 'Găng Tay', d: '+1 lần Nhấc gáy mỗi ải', i: 'hand', q: 0, lv: 1, m: 4, f: k => { k.claw++; } },
  { id: 'nem', n: 'Nệm Êm', d: 'Ghép ra cỡ 2 đến 4: thêm 12 điểm gốc', i: 'pillow', q: 0, lv: 1, m: 6, f: k => { for (let i = 1; i < 4; i++) k.flat[i] += 12; } },
  { id: 'luoc', n: 'Lược Chải Lông', d: 'Ghép ra cỡ 5 đến 7: thêm 45 điểm gốc', i: 'comb', q: 0, lv: 1, m: 6, f: k => { for (let i = 4; i < 7; i++) k.flat[i] += 45; } },
  { id: 'com', n: 'Bát Cơm Đầy', d: '+30% cá kiếm được trong chuyến', i: 'fish', q: 0, lv: 1, m: 4, f: k => { k.fish += 0.3; } },
  { id: 'guong', n: 'Gương Soi', d: '+2 lần Đổi mèo mỗi ải, +0,3 hệ số', i: 'mirror', q: 0, lv: 2, m: 3, f: k => { k.swap += 2; k.mult += 0.3; } },
  { id: 'mat', n: 'Mắt Đêm', d: 'Thấy trước 3 bé tiếp theo, +0,5 hệ số', i: 'eye', q: 1, lv: 1, m: 1, f: k => { k.see = 3; k.mult += 0.5; } },
  { id: 'nam', n: 'Nam Châm', d: 'Các bé cùng cỡ tự hút về nhau', i: 'magnet', q: 1, lv: 1, m: 2, f: k => { k.mag++; } },
  { id: 'gen', n: 'Gen Trội', d: '7% cơ hội ghép nhảy thẳng 2 cỡ', i: 'dna', q: 1, lv: 1, m: 3, f: k => { k.jump += 7; } },
  { id: 'dem', n: 'Đệm Thịt', d: 'Mỗi nấc combo cộng thêm 0,15', i: 'paw', q: 1, lv: 1, m: 4, f: k => { k.cstep += 0.15; } },
  { id: 'lo', n: 'Lò Sưởi', d: 'Cứ 12 lần ghép: +0,3 hệ số đến hết chuyến', i: 'flame', q: 1, lv: 1, m: 3 },
  { id: 'hopsua', n: 'Hộp Sữa', d: 'Đầu mỗi ải, 3 bé nhỏ nhất lớn thêm 1 cỡ', i: 'milk', q: 1, lv: 3, m: 2 },
  { id: 'gio', n: 'Đồng Hồ Đói', d: 'Lần ghép đầu tiên mỗi ải ×8 điểm', i: 'clock', q: 1, lv: 4, m: 2 },
  { id: 'tim', n: 'Tim Đập Nhanh', d: 'Mỗi lần Lắc hộp: +0,8 hệ số đến hết ải', i: 'heart', q: 1, lv: 5, m: 3 },
  { id: 'kieng', n: 'Ăn Kiêng', d: 'Mọi bé nhỏ đi 5%', i: 'scale', q: 1, lv: 1, m: 2, f: k => { k.size *= 0.95; } },
  { id: 'mang', n: 'Mạng Dự Phòng', d: '+1 mạng ngay lập tức', i: 'nine', q: 1, lv: 1, m: 3 },
  { id: 'doi', n: 'Đôi Bạn', d: '30% bé tiếp theo giống hệt bé vừa thả', i: 'twin', q: 1, lv: 6, m: 2, f: k => { k.pair += 0.3; } },
  { id: 'chan', n: 'Thích Số Chẵn', d: 'Ghép ra cỡ chẵn: ×1,7 điểm', i: 'dice', q: 1, lv: 7, m: 2 },
  { id: 'le', n: 'Thích Số Lẻ', d: 'Ghép ra cỡ lẻ: ×1,7 điểm', i: 'dice', q: 1, lv: 7, m: 2 },
  { id: 'dong', n: 'Càng Đông Càng Vui', d: '+0,06 hệ số cho mỗi bé đang trong hộp', i: 'crowd', q: 1, lv: 8, m: 3 },
  { id: 'vang', n: 'Vòng Cổ Vàng', d: 'Thêm 6% cơ hội thả ra bé vàng', i: 'ring', q: 1, lv: 9, m: 3, f: k => { k.gold += 0.06; } },
  { id: 'khoe', n: 'Ngủ Đủ Giấc', d: 'Qua ải: mỗi lượt thả còn dư +0,08 hệ số', i: 'moon', q: 1, lv: 10, m: 2 },
  { id: 'duoi', n: 'Chín Đuôi', d: '×1,5 hệ số', i: 'tails', q: 2, lv: 1, m: 3, f: k => { k.x *= 1.5; } },
  { id: 'bacthay', n: 'Bậc Thầy Combo', d: 'Combo từ 4 trở lên: ×2 điểm', i: 'bolt', q: 2, lv: 2, m: 2 },
  { id: 'vua', n: 'Vua Sư Tử', d: 'Ghép ra cỡ 8 trở lên: ×3 điểm', i: 'crown', q: 2, lv: 5, m: 2 },
  { id: 'trang', n: 'Trăng Tròn', d: 'Cứ lần ghép thứ 9: ×9 điểm', i: 'moon', q: 2, lv: 11, m: 1 },
  { id: 'hopbi', n: 'Hộp Schrödinger', d: 'Mỗi lần ghép: nửa cơ hội ×3, nửa cơ hội ×0,5', i: 'box', q: 2, lv: 12, m: 1 },
  { id: 'sieu', n: 'Siêu Lỏng', d: 'Ghép ra cỡ 5 trở lên tạo sóng đẩy và ×1,4 điểm', i: 'drop', q: 2, lv: 13, m: 1 },
  { id: 'sinh', n: 'Sinh Đôi', d: '10% ghép xong vẫn còn dư 1 bé', i: 'twin', q: 2, lv: 14, m: 2 },
  { id: 'doibung', n: 'Cơn Đói', d: 'Ghép ra cỡ 4 trở lên: ăn 1 bé cỡ 1 gần đó, cộng 60 điểm gốc', i: 'fish', q: 2, lv: 15, m: 1 },
  { id: 'muoi', n: 'Mạng Thứ Mười', d: 'Mỗi lần mất mạng: +2 hệ số đến hết chuyến', i: 'nine', q: 2, lv: 16, m: 2 },
  { id: 'kim', n: 'Kim Tự Tháp', d: 'Cộng hệ số bằng 0,25 × cỡ bé lớn nhất trong hộp', i: 'tri', q: 2, lv: 17, m: 2 },
  { id: 'heo', n: 'Heo Đất', d: 'Qua ải: +4 cá, và +0,02 hệ số cho mỗi 10 cá đã nhặt trong chuyến', i: 'pig', q: 2, lv: 18, m: 1 },
  { id: 'hatgiong', n: 'Hạt Giống Vũ Trụ', d: 'Mỗi khi hạ một khắc tinh: hệ số ×1,3', i: 'star', q: 3, lv: 19, m: 1 },
  { id: 'ngung', n: 'Ngưng Đọng', d: 'Combo giữ lâu gấp đôi, mỗi nấc cộng thêm 0,1', i: 'clock', q: 3, lv: 20, m: 1, f: k => { k.cwin *= 2; k.cstep += 0.1; } },
  { id: 'thanmeo', n: 'Thần Mèo', d: 'Mọi bé thả xuống lớn hơn 1 cỡ', i: 'crown', q: 3, lv: 22, m: 1, f: k => { k.up = 1; } },
  { id: 'chinmang', n: 'Đủ Chín Mạng', d: '+3 mạng, và mỗi mạng đang có cho +0,3 hệ số', i: 'nine', q: 3, lv: 24, m: 1 },
];
export const PERK = Object.fromEntries(PERKS.map(p => [p.id, p]));

// Khắc tinh: xuất hiện mỗi ải thứ 3
export const BOSSES = [
  { id: 'dua', n: 'Dưa Leo', d: 'Cứ 6 lượt thả, một lát dưa leo rơi vào hộp. Ghép mèo gần đó để đập vỡ nó.' },
  { id: 'hut', n: 'Máy Hút Bụi', d: 'Cứ 6 lượt thả, máy hút kéo cả đàn về một phía.' },
  { id: 'tam', n: 'Bồn Tắm', d: 'Hộp ngập nước, các bé nổi bồng bềnh.' },
  { id: 'cho', n: 'Chó Hàng Xóm', d: 'Cứ 5 lượt thả, một tiếng sủa làm cả đàn nhảy dựng.' },
  { id: 'laser', n: 'Đốm Laser', d: 'Bé đang cầm lắc lư đuổi theo đốm sáng. Canh lúc thả!' },
  { id: 'dien', n: 'Mất Điện', d: 'Tối om, chỉ thấy vùng quanh bé đang cầm và những đôi mắt.' },
  { id: 'dong', n: 'Mùa Rụng Lông', d: 'Lông xù lên, mọi bé to hơn 6% trong ải này.' },
  { id: 'thuy', n: 'Bác Sĩ Thú Y', d: 'Cả đàn sợ im re: không có combo trong ải này.' },
  { id: 'tuyet', n: 'Bão Tuyết', d: 'Cứ 5 lượt thả, một bé bị đóng băng. Ghép ngay cạnh để rã băng.' },
  { id: 'roi', n: 'Cuộn Len Rối', d: 'Cứ 6 lượt thả, hai bé bị len quấn. Ghép ngay cạnh để gỡ.' },
  { id: 'song', n: 'Sóng Lớn', d: 'Cả cái hộp chòng chành như trên tàu, đàn mèo trượt qua trượt lại.' },
  { id: 'giolua', n: 'Gió Lùa', d: 'Gió thổi đổi chiều liên tục, bé nhẹ bay xa hơn bạn nghĩ.' },
];
export const BOSS = Object.fromEntries(BOSSES.map(b => [b.id, b]));

export const BOXES = [
  { id: 'carton', n: 'Thùng Carton', d: 'Cổ điển, vừa vặn, mèo nào cũng mê.', W: 400, H: 500 },
  { id: 'gio', n: 'Giỏ Mây', d: 'Rộng nhưng thấp. Thêm 2 lượt thả mỗi ải.', W: 440, H: 430, f: k => { k.drops += 2; }, need: 3 },
  { id: 'giay', n: 'Hộp Giày', d: 'Chật chội. Bắt đầu với ×1,4 hệ số.', W: 344, H: 500, f: k => { k.x *= 1.4; }, need: 6 },
  { id: 'lavabo', n: 'Bồn Rửa', d: 'Đáy cong, ai cũng trôi về giữa. Thêm 1 lần Lắc mỗi ải.', W: 410, H: 520, bowl: 1, f: k => { k.shake++; }, need: 9 },
  { id: 'chau', n: 'Chậu Đất Nung', d: 'Miệng rộng đáy hẹp. Thêm 1 lần Nhấc gáy mỗi ải, +0,5 hệ số.', W: 440, H: 500, slant: 62, f: k => { k.claw++; k.mult += 0.5; }, need: 13 },
  { id: 'balo', n: 'Ba Lô Phi Hành', d: 'Trọng lực yếu, rơi lững lờ. Combo giữ lâu thêm 0,8 giây.', W: 400, H: 510, g: 0.4, f: k => { k.cwin += 0.8; }, need: 17 },
  // hộp mở bằng cách hạ trùm vùng tương ứng trong Phiêu lưu
  { id: 'boncay', n: 'Bồn Cây', d: 'Có chậu hoa đứng giữa. Thêm 2 lượt thả mỗi ải, +0,4 hệ số.', W: 420, H: 500, skin: 'go', pegs: [[210, 300, 26]], f: k => { k.drops += 2; k.mult += 0.4; }, adv: 1 },
  { id: 'khoang', n: 'Khoang Tàu', d: 'Chòng chành trên sóng. Bắt đầu với ×1,3 hệ số.', W: 410, H: 490, skin: 'tau', tilt: [0.15, 6], f: k => { k.x *= 1.3; }, adv: 3 },
  { id: 'maydet', n: 'Máy Dệt', d: 'Một kệ trượt qua lại. Mỗi nấc combo cộng thêm 0,1.', W: 420, H: 500, skin: 'may', bars: [{ x1: 150, y1: 290, x2: 270, y2: 290, r: 9, mv: [95, 0, 6] }], f: k => { k.cstep += 0.1; }, adv: 4 },
  { id: 'giotre', n: 'Giỏ Tre', d: 'Gió đổi chiều liên tục. Thêm 1 lần Lắc mỗi ải, +30% cá.', W: 410, H: 490, skin: 'tre', wind: [420, 6], f: k => { k.shake++; k.fish += 0.3; }, adv: 6 },
  { id: 'khoangvt', n: 'Khoang Vũ Trụ', d: 'Trọng lực yếu, hai hố dịch chuyển. ×1,5 hệ số.', W: 420, H: 510, skin: 'tram', g: 0.6, por: [60, 300, 360, 170], f: k => { k.x *= 1.5; }, adv: 7 },
];
export const BOX = Object.fromEntries(BOXES.map(b => [b.id, b]));

// Bậc độ khó, cộng dồn từ trên xuống
export const BACS = [
  { d: 'Luật cơ bản.' },
  { d: 'Mục tiêu +20%.', tg: 1.2 },
  { d: 'Bớt 1 lượt thả mỗi ải.', dr: -1 },
  { d: 'Khắc tinh ra tay thường xuyên hơn.', bf: 1 },
  { d: 'Mục tiêu +25%.', tg: 1.25 },
  { d: 'Bắt đầu ít hơn 1 mạng.', lf: -1 },
  { d: 'Mọi bé to hơn 3%.', sz: 1.03 },
  { d: 'Mục tiêu +30%.', tg: 1.3 },
  { d: 'Mỗi lần chỉ được chọn 1 trong 2 lá bùa.', of: -1 },
  { d: 'Khắc tinh xuất hiện mỗi 2 ải.', be: 2 },
  { d: 'Bớt thêm 2 lượt thả mỗi ải.', dr: -2 },
  { d: 'Mục tiêu +50%.', tg: 1.5 },
];

// Nội thất: nâng cấp vĩnh viễn, tối đa cấp 5, hiện ngay trong nhà
export const DECOR = [
  { id: 'tham', n: 'Thảm Tròn', c: 60, d: l => `Combo giữ lâu thêm ${vn(l * 0.08)} giây` },
  { id: 'bat', n: 'Bát Ăn Đôi', c: 90, d: l => `+${l} lượt thả mỗi ải` },
  { id: 'tru', n: 'Trụ Cào', c: 90, d: l => `+${l * 6}% điểm` },
  { id: 'den', n: 'Đèn Lồng', c: 110, d: l => `+${l * 6}% cá kiếm được` },
  { id: 'cua', n: 'Cửa Mèo', c: 120, d: l => `Giá nhận nuôi giảm ${l * 4}%` },
  { id: 'tranh', n: 'Tranh Chân Dung', c: 130, d: l => `Bùa hiếm dễ gặp hơn ${l * 12}%` },
  { id: 'sofa', n: 'Sô-pha', c: 140, d: l => `Đàn mèo ở nhà nhặt thêm ${l * 25}% cá` },
  { id: 'ke', n: 'Kệ Treo Tường', c: 150, d: l => `${l} lần đổi lá bùa miễn phí mỗi chuyến` },
  { id: 'cay', n: 'Cây Leo Mèo', c: 180, d: l => `Bắt đầu với +${vn(l * 0.2)} hệ số` },
  { id: 'be', n: 'Bể Cá', c: 200, d: l => `+${l * 2} cá mỗi khi qua ải` },
  { id: 'lo', n: 'Lò Sưởi Gạch', c: 260, d: l => `Bắt đầu với +${Math.ceil(l / 2)} mạng` },
  { id: 'dan', n: 'Dương Cầm', c: 300, d: l => `${l * 20}% bắt đầu chuyến với sẵn 1 lá bùa` },
];
export const DEC = Object.fromEntries(DECOR.map(d => [d.id, d]));
export const decorCost = (d, lv) => Math.round(d.c * Math.pow(2.4, lv) / 5) * 5;
export const catPrice = (b, star, cut = 0) => Math.max(10, Math.round([0, 80, 210, 520][b.q] * [1, 1.8, 3.2, 5.5, 9, 9][star] * (1 - cut * 0.04) / 5) * 5);

// Nhiệm vụ xoay vòng: k loại, g các mốc
export const QUESTS = [
  { k: 'm', d: (n, t) => `Ghép ra ${n} bé cỡ ${t + 1}`, t: [1, 2, 3, 4, 5], g: [30, 20, 12, 8, 5], r: 45 },
  { k: 'm', d: (n, t) => `Ghép ra ${n} bé cỡ ${t + 1}`, t: [6, 7, 8, 9], g: [4, 2, 2, 1], r: 80 },
  { k: 'combo', d: n => `Đạt combo ${n}`, g: [4, 5, 6, 7, 8], r: 60 },
  { k: 'round', d: n => `Vượt ${n} ải`, g: [6, 10, 15], r: 60 },
  { k: 'boss', d: n => `Hạ ${n} khắc tinh`, g: [1, 2, 3], r: 70 },
  { k: 'shake', d: n => `Lắc hộp ${n} lần`, g: [4, 6, 8], r: 40 },
  { k: 'gold', d: n => `Ghép ${n} bé vàng`, g: [2, 3, 4], r: 65 },
  { k: 'pet', d: n => `Vuốt ve mèo ở nhà ${n} lần`, g: [10, 15], r: 35 },
  { k: 'drop', d: n => `Thả ${n} bé vào hộp`, g: [80, 120, 200], r: 50 },
  { k: 'spare', d: n => `Qua ải khi còn dư ${n} lượt thả`, g: [6, 9, 12], r: 60 },
  { k: 'care', d: n => `Chăm bé mèo con ${n} lần`, g: [3, 5], r: 50 },
  { k: 'mix', d: n => `Bế mèo tới chơi với bạn hoặc đồ vật ở nhà ${n} lần`, g: [3, 5, 8], r: 45 },
  { k: 'adv', d: n => `Qua ${n} màn Phiêu lưu`, g: [3, 5, 8], r: 60 },
  { k: 'sao', d: n => `Gom ${n} ngôi sao mới ở Phiêu lưu`, g: [4, 7, 10], r: 65 },
  { k: 'mini', d: n => `Chơi ${n} ván ở Góc trò chơi`, g: [2, 3, 5], r: 45 },
  { k: 'link', d: n => `Nối ${n} bé ở trò Nối Đuôi`, g: [60, 120, 200], r: 55 },
  { k: 'catch', d: n => `Bắt ${n} chú chuột ở trò Bắt Chuột`, g: [30, 60, 90], r: 55 },
  { k: 'stack', d: n => `Xếp ${n} tầng ở trò Tháp Mèo`, g: [15, 30, 50], r: 50 },
];

// Góc trò chơi: g mốc đồng, bạc, vàng; f cá cho mỗi điểm
export const MINIS = [
  { id: 'noi', n: 'Nối Đuôi', d: 'Vuốt nối từ 3 bé giống nhau nằm cạnh nhau. Nối dài thì thêm giờ, từ 6 bé ra bom len.', s: 'Vuốt nối, 60 giây', g: [2500, 5000, 9000], f: 0.009, c: '#ffb3d9' },
  { id: 'nhay', n: 'Nhảy Lên Nóc', d: 'Kéo ngang để lái, mèo tự bật nhảy. Nhặt cá, tránh dưa leo và quạ, rơi trúng đầu chúng thì được thưởng.', s: 'Lái mèo lên cao', g: [300, 800, 1600], f: 0.05, c: '#9adcff', u: 'm' },
  { id: 'chuot', n: 'Bắt Chuột', d: 'Chạm chuột thật nhanh. Chuột vàng đáng giá gấp năm. Đừng chạm mèo con và dưa leo.', s: 'Chạm nhanh, 45 giây', g: [400, 900, 1600], f: 0.045, c: '#b9e59a' },
  { id: 'thap', n: 'Tháp Mèo', d: 'Chạm để thả bé đúng lúc, xếp càng cao càng tốt. Thả chuẩn 5 lần liền được thêm mạng.', s: 'Canh nhịp, xếp chồng', g: [150, 400, 900], f: 0.09, c: '#a9e6d4' },
  { id: 'hanh', n: 'Hành Tinh Mèo', d: 'Trọng lực hút vào giữa. Xoay quanh hành tinh để thả bé, đừng để đàn mèo tràn ra khỏi vành.', s: 'Ghép quanh hành tinh', g: [800, 2500, 5500], f: 0.012, c: '#b9b2f5' },
  { id: 'quan', n: 'Quán Cà Phê', d: 'Khách đặt bé theo cỡ và có giới hạn kiên nhẫn. Ghép đúng cỡ là bé tự ra với khách. Hụt 3 khách thì đóng quán.', s: 'Ghép theo đơn khách', g: [1000, 2500, 4500], f: 0.012, c: '#ffd08a' },
];
export const MINI = Object.fromEntries(MINIS.map(m => [m.id, m]));
export const advStars = (S, w) => { let n = 0; const s = S.adv.s; for (const k in s) if (w == null || Math.floor((k - 1) / 15) === w) n += s[k]; return n; };

// Thành tựu: v(S) trả về tiến độ, g mốc, r thưởng cá
const A = (id, n, d, g, r, v) => ({ id, n, d, g, r, v });
export const ACHS = [
  ...[[100, 'Tập Tành', 40], [1000, 'Quen Tay', 120], [10000, 'Máy Nhập Mèo', 500], [40000, 'Đại Dương Mèo', 1500]].map(([g, n, r], i) => A('m' + i, n, `Ghép tổng cộng ${g.toLocaleString('vi-VN')} lần`, g, r, S => S.st.merges)),
  ...[[1, 'Lên Đường', 20], [10, 'Con Sen Chăm Chỉ', 100], [50, 'Con Sen Kỳ Cựu', 300], [200, 'Con Sen Vĩnh Cửu', 1200]].map(([g, n, r], i) => A('r' + i, n, `Chơi ${g} chuyến`, g, r, S => S.st.runs)),
  ...[[1, 'Về Tới Nhà', 100], [5, 'Đường Quen', 200], [25, 'Bách Chiến', 600], [75, 'Bất Bại', 1500]].map(([g, n, r], i) => A('w' + i, n, `Hoàn thành ${g} chuyến đủ 12 ải`, g, r, S => S.st.wins)),
  ...[[4, 'Liên Hoàn', 40], [7, 'Dây Chuyền', 120], [10, 'Phản Ứng Hạt Nhân', 300], [15, 'Không Thể Dừng', 800]].map(([g, n, r], i) => A('c' + i, n, `Đạt combo ${g}`, g, r, S => S.st.combo)),
  ...[[8, 'Báo Gấm Ra Đời', 60], [9, 'Quý Tộc Ba Tư', 100], [10, 'Khổng Lồ Lông Xù', 180], [11, 'Chạm Tới Vũ Trụ', 400]].map(([g, n, r], i) => A('t' + i, n, `Tạo ra một bé cỡ ${g}`, g, r, S => S.st.maxT + 1)),
  ...[[1, 'Vụ Nổ Lớn', 600], [10, 'Đa Vũ Trụ', 1500]].map(([g, n, r], i) => A('b' + i, n, `Nhập hai bé cỡ 11 ${g} lần`, g, r, S => S.st.bang)),
  ...[[16, 'Nhà Có Khách', 80], [24, 'Trại Mèo', 200], [35, 'Mèo Khắp Nơi', 500], [54, 'Đủ Mặt Anh Tài', 1500]].map(([g, n, r], i) => A('o' + i, n, `Sở hữu ${g} giống mèo`, g, r, S => Object.keys(S.own).length)),
  ...[[1, 'Ngôi Sao Đầu', 100], [10, 'Dàn Sao', 500], [33, 'Dải Ngân Hà', 2500]].map(([g, n, r], i) => A('s' + i, n, `Nuôi ${g} giống mèo lên 5 sao`, g, r, S => Object.values(S.own).filter(x => x >= 5).length)),
  ...[[3, 'Thử Sức', 150], [6, 'Gan Lì', 400], [9, 'Sen Thép', 900], [12, 'Huyền Thoại Sống', 2500]].map(([g, n, r], i) => A('b_' + i, n, `Thắng một chuyến ở Bậc ${g}`, g, r, S => Math.max(0, ...Object.values(S.won)))),
  ...[[3, 'Đổi Gió', 200], [6, 'Hộp Nào Cũng Vừa', 800]].map(([g, n, r], i) => A('x' + i, n, `Thắng bằng ${g} loại hộp khác nhau`, g, r, S => Object.keys(S.won).length)),
  A('b12', 'Chúa Tể Các Loại Hộp', 'Thắng Bậc 12 bằng cả 6 loại hộp', 6, 8000, S => Object.values(S.won).filter(x => x >= 12).length),
  ...[[8, 'Vượt Chân Trời', 0], [16, 'Vô Tận', 300], [20, 'Bên Kia Vô Tận', 900], [25, 'Không Có Điểm Dừng', 2500]].slice(1).map(([g, n, r], i) => A('e' + i, n, `Đi tới ải ${g}`, g, r, S => S.st.maxR)),
  ...[[12, 'Nhà Mới', 200], [36, 'Tổ Ấm', 700], [60, 'Cung Điện Mèo', 2500]].map(([g, n, r], i) => A('d' + i, n, `Tổng cấp nội thất đạt ${g}`, g, r, S => Object.values(S.decor).reduce((a, b) => a + b, 0))),
  ...[[5000, 'Thư Thái', 60], [15000, 'Thiền Sư', 250], [40000, 'Tâm Như Nước', 800]].map(([g, n, r], i) => A('z' + i, n, `Đạt ${g.toLocaleString('vi-VN')} điểm ở chế độ Thư giãn`, g, r, S => S.st.zen)),
  ...[[1, 'Thêm Ván Nữa Thôi', 50], [10, 'Ủa Trời Sáng Rồi', 400], [40, 'Bốn Mươi Giờ', 2000]].map(([g, n, r], i) => A('h' + i, n, `Chơi ${g} giờ`, g, r, S => Math.floor(S.sec / 360) / 10)),
  ...[[3, 'Bạn Thân Bốn Chân', 80], [8, 'Hiểu Nhau Từng Tiếng Meo', 300], [15, 'Người Một Nhà', 1000]].map(([g, n, r], i) => A('p' + i, n, `Thân thiết cấp ${g} với bé mèo con`, g, r, S => S.pet ? S.pet.lv : 0)),
  ...[[15, 'Rời Bếp', 150], [60, 'Nửa Vòng Trái Đất', 600], [120, 'Chạm Tới Các Vì Sao', 3000]].map(([g, n, r], i) => A('a' + i, n, `Qua ${g} màn Phiêu lưu`, g, r, S => Math.min(120, S.adv.max - 1))),
  ...[[60, 'Gom Sao', 300], [180, 'Túi Đầy Sao', 1200], [360, 'Trọn Dải Ngân Hà', 6000]].map(([g, n, r], i) => A('g' + i, n, `Gom ${g} ngôi sao Phiêu lưu`, g, r, S => advStars(S))),
  ...[[10, 'Vượt Bản Đồ', 400], [50, 'Kẻ Lang Thang', 1500], [150, 'Không Biên Giới', 5000]].map(([g, n, r], i) => A('v' + i, n, `Qua ${g} màn ở Vùng Vô Tận`, g, r, S => Math.max(0, S.adv.max - 121))),
  ...[[6, 'Thử Cho Biết', 150], [12, 'Tay Chơi', 500], [18, 'Vua Trò Chơi', 2000]].map(([g, n, r], i) => A('k' + i, n, `Nhận ${g} huy chương ở Góc trò chơi`, g, r, S => MINIS.reduce((a, m) => a + (S.mini[m.id] ? S.mini[m.id].m : 0), 0))),
];

export const xpNeed = lv => Math.round(40 + 22 * Math.pow(lv, 1.22));
