// The nine stops: where they are on the route, how the light looks, what the
// traveller reads, and what is built there.
import { THREE, M, cull, clearZone, bob, at, sign, paint, onTick } from './world/kit.js';
import { route, frame, halfWidth, bankPoint, pointAt, sample, features } from './river.js';
import * as H from './world/houses.js';
import * as B from './world/boats.js';
import { person, buffalo, duckFlock, egrets } from './world/people.js';

export const STOPS = [
  {
    id: 'tanchau', f: 0.035, lane: 0.3, look: -0.55, mood: { elev: 6, az: 98, haze: 1.7 },
    vi: 'Vĩnh Xương – Tân Châu', en: 'Where the river enters Vietnam', province: 'An Giang province',
    geo: [10.80, 105.24],
    history: 'The Mekong rises on the Tibetan Plateau and runs some 4,350 to 4,900 km, depending on how it is measured, through China, Myanmar, Laos, Thailand and Cambodia. It never touches the Vietnam–Laos border: it enters Vietnam here, from Cambodia, at the Vĩnh Xương river border gate. Upstream at Phnom Penh it has already split in two. The Tiền (the "upper river") arrives here at Tân Châu; the Hậu (the "lower river", or Bassac) arrives a few kilometres west at Châu Đốc. Vietnamese call the river Cửu Long, the Nine Dragons, for the mouths through which it reached the sea.',
    life: 'Tân Châu was famous across Indochina for lãnh Mỹ A, a glossy black silk dyed again and again in the juice of the mặc nưa fruit and dried in the sun on long bamboo racks. Floating houses and fish rafts line the banks, and sand barges and cargo boats pass to and from Cambodia.',
    know: 'The water is brown for a reason. The river carries phù sa, the silt that built the whole delta and still feeds its fields every flood season.',
    words: [['phù sa', 'river silt'], ['lụa, lãnh', 'silk'], ['cửa khẩu', 'border gate'], ['nhà bè', 'floating house']],
  },
  {
    id: 'chaudoc', f: 0.14, lane: -0.1, look: 0.5, mood: { elev: 14, az: 102, haze: 1.3 },
    vi: 'Châu Đốc', en: 'Fish rafts, Cham villages and Sam Mountain', province: 'An Giang province',
    geo: [10.70, 105.12],
    history: 'Between 1819 and 1824, under the Nguyễn emperors Gia Long and Minh Mạng, tens of thousands of labourers dug the Vĩnh Tế canal by hand: nearly 90 km from Châu Đốc to Hà Tiên on the Gulf of Thailand. Its overseer, Thoại Ngọc Hầu, had it named after his wife, Châu Thị Tế. It served at once as waterway, frontier and line of defence.',
    life: 'Families on the river raise catfish (cá tra, cá basa) in pens beneath their floating houses. Across the water, the Cham, a Muslim minority, live in tall stilt houses around their mosques. At the foot of Núi Sam stands the temple of Bà Chúa Xứ, the Lady of the Realm, whose festival in the fourth lunar month is one of the largest pilgrimages in southern Vietnam.',
    know: 'In December 2024 UNESCO inscribed the Festival of Bà Chúa Xứ at Sam Mountain on its Representative List of the Intangible Cultural Heritage of Humanity.',
    words: [['bè cá', 'fish-farm raft'], ['cá tra', 'pangasius catfish'], ['núi', 'mountain'], ['kênh', 'canal'], ['người Chăm', 'the Cham people']],
  },
  {
    id: 'oceo', f: 0.25, lane: 0.0, look: -0.5, mood: { elev: 28, az: 110, haze: 1.0 },
    vi: 'Óc Eo – Ba Thê', en: 'Port of the Funan kingdom', province: 'An Giang province',
    geo: [10.25, 105.15],
    history: 'From about the 1st to the 7th century the delta belonged to Funan, a kingdom known from Chinese records. Its port at Óc Eo, linked to the sea by canals, traded with India, China and lands beyond. The French archaeologist Louis Malleret excavated it in 1944 and found brick temple foundations, gold jewellery, seals and a Roman gold medallion of Emperor Antoninus Pius dated AD 152. (A detour inland from the Hậu River near Long Xuyên.)',
    life: 'Around Ba Thê mountain the plain is rice country. Farmers grow two or three crops a year in fields divided by low dikes. Water buffalo once pulled every plough; tractors have mostly replaced them, and white egrets still follow the harvest.',
    know: 'Óc Eo gave its name to a whole archaeological culture, found at sites across the southern delta.',
    words: [['lúa', 'rice (the plant)'], ['ruộng', 'paddy field'], ['trâu', 'water buffalo'], ['cò', 'egret'], ['khảo cổ', 'archaeology']],
  },
  {
    id: 'sadec', f: 0.36, lane: -0.3, look: 0.55, mood: { elev: 42, az: 135, haze: 0.9 },
    vi: 'Sa Đéc', en: 'Flower village and the Lover’s house', province: 'Đồng Tháp province',
    geo: [10.29, 105.76],
    history: 'Sa Đéc was a busy river port when the south was the French colony of Cochinchina. In 1895 the merchant Huỳnh Cẩm Thuận built a house here that mixes Chinese, Vietnamese and French styles. His son, Huỳnh Thủy Lê, was the lover of the teenage Marguerite Duras, whose mother ran a school in Sa Đéc. Duras told the story in her 1984 novel L’Amant.',
    life: 'Tân Quy Đông flower village has grown flowers for about a century. The land floods, so pots stand on raised racks (giàn) above the wet ground. Before Tết, the Lunar New Year, boats loaded with marigolds, chrysanthemums and yellow apricot blossom leave for markets across the south.',
    know: 'Yellow flowers dominate the Tết trade: in the south, yellow apricot blossom (hoa mai) is the flower of the New Year, as peach blossom is in the north.',
    words: [['hoa', 'flower'], ['làng hoa', 'flower village'], ['Tết', 'Lunar New Year'], ['nhà cổ', 'old house']],
  },
  {
    id: 'cairang', f: 0.475, lane: 0.0, look: 0, mood: { elev: 55, az: 170, haze: 1.0 },
    vi: 'Chợ nổi Cái Răng', en: 'The floating market', province: 'Cần Thơ city',
    geo: [10.0, 105.80],
    history: 'Before roads reached the delta, its rivers were the highways, and markets grew where boats met. Cái Răng, a few kilometres from Cần Thơ, is the largest of the surviving floating markets and was listed as national intangible cultural heritage in 2016. Trading starts before dawn. Downstream, the Cần Thơ bridge has crossed the Hậu River since 2010, replacing the ferry.',
    life: 'Wholesale boats do not shout their wares. Each hangs samples from a tall pole, the cây bẹo: a pumpkin means pumpkins, a pineapple means pineapples. Retail sellers paddle small boats between them, and floating kitchens sell hủ tiếu noodle soup and iced coffee to the traders.',
    know: 'Many traders live aboard for weeks at a time. The cabin at the stern is home: hammock, stove, and often a small family altar.',
    words: [['chợ nổi', 'floating market'], ['cây bẹo', 'sample pole'], ['hủ tiếu', 'noodle soup'], ['ghe', 'boat'], ['cà phê sữa đá', 'iced milk coffee']],
  },
  {
    id: 'vinhlong', f: 0.59, lane: 0.3, look: -0.55, mood: { elev: 50, az: 215, haze: 0.9 },
    vi: 'Vĩnh Long – Cái Bè', en: 'Orchards and brick kilns', province: 'Vĩnh Long and Đồng Tháp provinces',
    geo: [10.25, 105.97],
    history: 'Along the Mang Thít river, hundreds of beehive-shaped kilns have fired bricks and pottery from the river’s clay for generations, earning the area the name "kingdom of red bricks". Many now stand idle as factories take over. Nearby, the Mỹ Thuận bridge, Vietnam’s first cable-stayed bridge, opened in 2000.',
    life: 'Between the rivers lies orchard country: rambutan, longan, pomelo, mango and durian on raised beds between ditches. Families open their gardens and homes to visitors, with fruit, hammocks and lunch under the trees. The floating market at Cái Bè serves the orchards.',
    know: 'Garden beds here are built up from the mud dug out of the ditches between them: the ditches drain the land in the rains and water it in the dry season.',
    words: [['vườn', 'garden, orchard'], ['gạch', 'brick'], ['gốm', 'pottery'], ['võng', 'hammock'], ['trái cây', 'fruit']],
  },
  {
    id: 'mytho', f: 0.70, lane: -0.38, look: -0.45, mood: { elev: 36, az: 245, haze: 1.0 },
    vi: 'Mỹ Tho – Cồn Thới Sơn', en: 'Islands and southern music', province: 'Đồng Tháp province',
    geo: [10.35, 106.36],
    history: 'In 1679 Ming loyalists fleeing the Qing, led by Dương Ngạn Địch, were allowed by the Nguyễn lords to settle here, and Mỹ Tho grew into a trading town. In 1785, just upstream at Rạch Gầm–Xoài Mút, the Tây Sơn commander Nguyễn Huệ ambushed and destroyed a Siamese fleet on the river.',
    life: 'Thới Sơn is the "unicorn" among four river islands named for the dragon, unicorn, tortoise and phoenix. Visitors are rowed through its narrow canals under nipa palms, and in garden pavilions musicians play đờn ca tài tử, the chamber music of the south.',
    know: 'UNESCO inscribed đờn ca tài tử as Intangible Cultural Heritage of Humanity in 2013. Its best-known song form, vọng cổ, grew from "Dạ cổ hoài lang", written by Cao Văn Lầu around 1919.',
    words: [['cồn, cù lao', 'river island'], ['đờn', 'instrument'], ['ca', 'to sing'], ['tài tử', 'amateur'], ['chùa', 'pagoda']],
  },
  {
    id: 'bentre', f: 0.81, lane: 0.3, look: -0.55, mood: { elev: 20, az: 255, haze: 1.1 },
    vi: 'Bến Tre', en: 'Land of coconuts', province: 'Vĩnh Long province',
    geo: [10.24, 106.38],
    history: 'On 17 January 1960 villagers in Mỏ Cày and other districts of Bến Tre rose against the Saigon government in the Đồng Khởi, the "simultaneous uprising", led by Nguyễn Thị Định. She later became deputy commander of the Liberation Army and, after the war, Vice President of Vietnam.',
    life: 'Bến Tre is coconut country. Workshops boil coconut milk with malt syrup in big woks to make kẹo dừa, coconut candy, then cut and wrap each piece by hand. Husks become rope and mats, shells become charcoal. Boats piled with green coconuts work the canals, which are lined with nipa palm (dừa nước), whose leaves thatch the roofs.',
    know: 'Each piece of coconut candy is wrapped twice: once in edible rice paper, then in a paper wrapper.',
    words: [['dừa', 'coconut'], ['kẹo dừa', 'coconut candy'], ['dừa nước', 'nipa palm'], ['mạch nha', 'malt syrup']],
  },
  {
    id: 'cuadai', f: 0.935, lane: 0.0, look: 0, mood: { elev: 3, az: 262, haze: 1.3 },
    vi: 'Cửa Đại', en: 'Meeting the East Sea', province: 'Đồng Tháp and Vĩnh Long provinces',
    geo: [10.27, 106.78],
    history: 'The name Cửu Long counts nine mouths. Today seven remain open: the Ba Lai mouth was closed by a sluice dam in 2002, and the Ba Thắc mouth of the Hậu River has silted up. Cửa Đại, the "great mouth", carries the Tiền River into Biển Đông, the East Sea.',
    life: 'Mangroves (đước, bần) hold the shifting mud. Fishermen set stake nets (đáy) in the tidal current, and trawlers with painted eyes come home to Bình Đại and Gò Công.',
    know: 'The delta grows about half of Vietnam’s rice. It is also among the places on Earth most exposed to rising seas, sinking land, sand mining and dams upstream. In the dry seasons of 2016 and 2020, salt water pushed far inland.',
    words: [['cửa sông', 'river mouth'], ['biển', 'sea'], ['rừng ngập mặn', 'mangrove forest'], ['tàu cá', 'fishing boat'], ['đáy', 'stake net']],
  },
];

export const TIMELINE = [
  ['1st–7th c.', 'Funan', 'An Indianised kingdom rules the delta; Óc Eo trades from India to Rome.'],
  ['7th–17th c.', 'Khmer world', 'The delta is part of Chenla and then the Khmer Empire.'],
  ['1679', 'Ming refugees', 'Chinese Ming loyalists settle Mỹ Tho with the Nguyễn lords’ leave.'],
  ['1698', 'Gia Định', 'Nguyễn Hữu Cảnh sets up Vietnamese administration in the south.'],
  ['1757', 'Châu Đốc', 'The Nguyễn lords gain the lands around Châu Đốc and the Hậu River.'],
  ['1785', 'Rạch Gầm', 'Nguyễn Huệ destroys a Siamese fleet on the Tiền River.'],
  ['1819–24', 'Vĩnh Tế canal', 'Dug by hand from Châu Đốc to Hà Tiên.'],
  ['1862–67', 'Cochinchina', 'France annexes the south and digs great canals; rice exports boom.'],
  ['1960', 'Đồng Khởi', 'Uprising in Bến Tre.'],
  ['1975', 'War ends', 'Vietnam is reunified in 1976.'],
  ['1986', 'Đổi Mới', 'Market reforms; by 1989 Vietnam is a leading rice exporter.'],
  ['2000–10', 'Bridges', 'Mỹ Thuận and Cần Thơ bridges replace the ferries.'],
  ['2025', 'New provinces', 'The delta’s 13 provinces and cities are merged into 6.'],
];

// ---------- helpers ----------
let scene;
const S = (stop, ds = 0) => stop.f * route.L + ds;
function onBank(obj, s, side, d, o = {}) {
  const p = bankPoint(s, side, d);
  const y = o.y ?? sample(p.x, p.z).h;
  obj.position.set(p.x, y, p.z);
  obj.rotation.y = p.faceRiver + (o.yaw || 0);
  scene.add(cull(obj, o.cull || 1700));
  if (o.zone !== 0) clearZone(p.x, p.z, o.zone || 14);
  return obj;
}
function onWater(obj, s, lat, yaw = 0, o = {}) {
  const p = pointAt(s, lat);
  obj.position.set(p.x, o.y || 0, p.z);
  obj.rotation.y = p.yaw + yaw;
  scene.add(cull(obj, o.cull || 1700));
  if (o.bob !== false) bob(obj, o.amp ?? 0.06, 1, 0.015);
  return obj;
}
const hwAt = (s) => halfWidth(s / route.L);
function canalFrom(s, side, ang, len, w) {
  const fr = frame(s), hw = hwAt(s);
  const dx = fr.rx * side, dz = fr.rz * side, ca = Math.cos(ang), sa = Math.sin(ang);
  const ux = dx * ca - dz * sa, uz = dx * sa + dz * ca;
  const ax = fr.x + dx * (hw - 10), az = fr.z + dz * (hw - 10);
  const c = { ax, az, bx: ax + ux * len, bz: az + uz * len, w, ux, uz };
  features.canals.push(c);
  return c;
}
function alongCanal(obj, c, k, off = 0, yaw = 0, y = null) {
  const x = c.ax + c.ux * k - c.uz * off, z = c.az + c.uz * k + c.ux * off;
  obj.position.set(x, y ?? Math.max(0, sample(x, z).h), z);
  obj.rotation.y = Math.atan2(c.ux, c.uz) + yaw;
  scene.add(cull(obj, 1500)); clearZone(x, z, 10);
  return obj;
}
function signAt(lines, s, side, d, w = 7, opts = {}) { return onBank(sign(lines, w, opts), s, side, d, { zone: 4 }); }

// Ghost of a Funan trading ship: a reminder of the river's first maritime age.
function ghostShip() {
  const g = new THREE.Group();
  const hg = B.hullGeo(22, 6, 3, { bow: 1.6, stern: 1.2 });
  g.add(new THREE.Mesh(hg, M.ghost));
  for (const [z, h] of [[2, 14], [-4, 11]]) {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, h, 6), M.ghost), 0, h / 2, z));
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(7, h * 0.65, 1, 6), M.ghost);
    sail.position.set(0, h * 0.55, z + 0.3); sail.rotation.y = Math.PI / 2 + 0.3; g.add(sail);
  }
  const ph = Math.random();
  onTick((t) => { M.ghost.opacity = 0.28 + Math.sin(t * 0.8 + ph) * 0.1; }, g);
  return g;
}

// ---------- features (before terrain) ----------
export function planFeatures() {
  const L = route.L;
  const add = (stop, ds, side, d, h, r) => { const p = bankPoint(S(stop, ds), side, d); features.mountains.push({ x: p.x, z: p.z, h, r }); };
  const [tc, cd, oe, sd, cr, vl, mt, bt, ca] = STOPS;
  // Sam Mountain behind Châu Đốc; Ba Thê mountain at Óc Eo.
  add(cd, 260, -1, 600, 90, 200);
  add(oe, 120, 1, 450, 75, 170);
  // River islands (cù lao): mid-channel. lat is signed metres from the centre line.
  features.islands.push({ s: L * 0.09, lat: -28, len: 200, w: 22 });
  features.islands.push({ s: S(mt, 40), lat: 42, len: 300, w: 32 });
  features.islands.push({ s: L * 0.64, lat: 48, len: 220, w: 24 });
  features.islands.push({ s: L * 0.885, lat: -50, len: 240, w: 28 });
  // Mangrove islets in the estuary
  for (const [ds, lat, len, w] of [[180, -330, 120, 60], [260, 360, 160, 70], [420, -250, 140, 50], [520, 280, 120, 55]]) features.islands.push({ s: S(ca, ds), lat, len, w });
  for (const st of STOPS) features.villages.push({ s: S(st), r: 360 });
  // Canals at stops
  STOPS_CANALS.vinhte = canalFrom(S(cd, 160), -1, -0.5, 1400, 22);
  STOPS_CANALS.flowers = canalFrom(S(sd, 60), 1, 0.15, 700, 16);
  STOPS_CANALS.nipa = canalFrom(S(bt, 120), 1, -0.25, 800, 14);
  STOPS_CANALS.bentreL = canalFrom(S(bt, -80), -1, 0.2, 500, 12);
  STOPS_CANALS.island = null;
}
const STOPS_CANALS = {};

// Vegetation mix by position along the river.
export function vegMix(f) {
  const near = (c, w) => Math.max(0, 1 - Math.abs(f - c) / w);
  return {
    density: 0.85 - 0.3 * near(0.25, 0.06) + 0.35 * near(0.81, 0.09) - 0.3 * near(0.935, 0.03),
    banana: 0.16,
    fruit: 0.05 + 0.45 * near(0.6, 0.07),
    bamboo: 0.08 + 0.1 * near(0.14, 0.08),
  };
}

// ---------- the sets ----------
export function buildStops(sc) {
  scene = sc;
  const [tc, cd, oe, sd, cr, vl, mt, bt, ca] = STOPS;

  // 1. Vĩnh Xương – Tân Châu
  {
    const s = S(tc);
    const border = new THREE.Group();
    border.add(at(H.flagpole(12), -4, 0, 0));
    border.add(at(H.borderMarker(), 3, 0, 2));
    border.add(at(H.colonialHouse({ w: 10, d: 7, floors: 1, color: 0xf2e6c0, shutter: 0x3a6a4a }), 0, 0, -9));
    border.add(at(person({ anim: 'idle', hat: 'none', shirt: 0x4a6a3a, pants: 0x4a6a3a }), -1, 0.5, 3));
    onBank(border, s - 140, 1, 12, { zone: 22 });
    signAt(['CỬA KHẨU QUỐC TẾ', 'VĨNH XƯƠNG'], s - 110, 1, 6, 8, { bg: '#b71c1c', fg: '#ffd54f' });
    onBank(H.silkRacks(4), s + 40, 1, 10, { zone: 18 });
    signAt(['LỤA TÂN CHÂU', 'lãnh Mỹ A'], s + 15, 1, 4, 6, { bg: '#111111', fg: '#f5e6b8' });
    for (let i = 0; i < 4; i++) onBank(H.stiltHouse({}), s + 80 + i * 18, 1, -1.5, { zone: 11 });
    for (let i = 0; i < 4; i++) onWater(H.floatingHouse({ w: 8 + i, d: 6 }), s - 30 + i * 28, -hwAt(s) * 0.78, Math.PI / 2, { amp: 0.03 });
    onWater(B.barge('sand'), s + 120, -hwAt(s) * 0.3, Math.PI);
    onWater(B.sampan({}), s + 60, hwAt(s) * 0.05);
  }

  // 2. Châu Đốc
  {
    const s = S(cd);
    for (let i = 0; i < 4; i++) onWater(H.floatingHouse({ pens: 2 + (i % 2), w: 10, d: 7 }), s - 60 + i * 45, -hwAt(s) * 0.62, Math.PI / 2 + (i % 2) * 0.1, { amp: 0.02 });
    // Cham village: tall stilts, mosque behind
    for (let i = 0; i < 6; i++) onBank(H.stiltHouse({ deck: 4.2, wall: 'planks', roof: 'tin' }), s - 40 + i * 17, 1, -1, { zone: 11 });
    onBank(H.mosque(), s + 20, 1, 32, { zone: 24 });
    onBank(H.templeTiered(), S(cd, 240), -1, 250, { zone: 34 });
    signAt(['MIẾU BÀ CHÚA XỨ', 'NÚI SAM'], S(cd, 215), -1, 14, 7, { bg: '#8b1a1a', fg: '#ffd54f' });
    signAt(['KÊNH VĨNH TẾ', '1819 – 1824'], S(cd, 130), -1, 8, 6, { bg: '#1d4f91' });
    const c = STOPS_CANALS.vinhte;
    alongCanal(B.sampan({ roof: true }), c, 120, 0, 0, 0);
    alongCanal(B.sampan({}), c, 260, 3, Math.PI, 0);
    onWater(B.sampan({ anim: 'paddle', roof: true }), s + 30, -hwAt(s) * 0.4, 0.4);
  }

  // 3. Óc Eo – Ba Thê
  {
    const s = S(oe);
    onBank(H.ruins(), s + 60, 1, 35, { zone: 24 });
    signAt(['KHU DI TÍCH ÓC EO – BA THÊ'], s + 20, 1, 6, 8, { bg: '#5d4037', fg: '#ffe0b2' });
    onWater(ghostShip(), s + 70, -hwAt(s) * 0.5, 0.3, { amp: 0.15 });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      g.add(at(buffalo(), 0, 0, 0, i));
      g.add(at(person({ anim: 'idle', hat: 'nonla', scarf: true }), 2.2, 0, 1));
      onBank(g, s - 120 + i * 120, -1, 70 + i * 30, { zone: 6 });
    }
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 7; j++) g.add(at(person({ pose: 'squat', anim: 'work', hat: 'nonla' }), j * 2.2 - 7, 0, (j % 2) * 1.5, Math.PI));
      onBank(g, s + 40 + i * 140, -1, 120, { zone: 8 });
    }
    const flock = new THREE.Group(); flock.add(duckFlock(60, 14)); flock.add(at(B.sampan({ anim: 'paddle', len: 4.5 }), 16, 0, 0));
    onWater(flock, s + 160, hwAt(s) * 0.6, 0, { bob: false });
    const birds = egrets(10, 220); onBank(birds, s, -1, 120, { zone: 0 });
  }

  // 4. Sa Đéc
  {
    const s = S(sd);
    onBank(H.colonialHouse({ w: 14, d: 10, floors: 2, color: 0xe9d9a6, shutter: 0x2a6a8a, ornate: true }), s - 30, -1, 14, { zone: 18 });
    signAt(['NHÀ CỔ HUỲNH THỦY LÊ', '1895'], s - 30, -1, 4, 6, { bg: '#3e2723', fg: '#ffe0b2' });
    onBank(H.shophouseRow(8), s + 60, -1, 10, { zone: 24 });
    onBank(H.shophouseRow(6), s - 110, -1, 10, { zone: 20 });
    onBank(H.promenade(120), s + 60, -1, 0, { zone: 0 });
    const c = STOPS_CANALS.flowers;
    for (let i = 0; i < 5; i++) for (const off of [-1, 1]) alongCanal(H.flowerBeds(3, 12), c, 40 + i * 32, off * (c.w + 7), off > 0 ? -Math.PI / 2 : Math.PI / 2);
    signAt(['LÀNG HOA SA ĐÉC'], s + 40, 1, 6, 7, { bg: '#ad1457', fg: '#fff59d' });
    for (let i = 0; i < 3; i++) onWater(B.flowerBoat(), s + 20 + i * 40, hwAt(s) * (0.55 + i * 0.1), 0.2 * i);
  }

  // 5. Cái Răng floating market
  {
    const s = S(cr), hw = hwAt(s);
    const goods = B.GOOD_NAMES.concat(['banana', 'pumpkin', 'watermelon', 'pineapple']);
    let k = 0;
    for (let row = -3; row <= 3; row++) {
      if (row === 0) continue;
      for (let j = 0; j < 6; j++) {
        const ds = -150 + j * 55 + (row % 2) * 20 + (Math.random() - 0.5) * 10;
        const lat = row * hw * 0.24 + (Math.random() - 0.5) * 4;
        onWater(B.marketBoat({ goods: goods[k++ % goods.length] }), s + ds, lat, Math.PI + (Math.random() - 0.5) * 0.4, { amp: 0.04 });
      }
    }
    for (let i = 0; i < 10; i++) onWater(B.sampan({ anim: 'paddle', roof: i % 3 === 0 }), s - 120 + i * 26, (Math.random() - 0.5) * hw * 0.9, Math.random() * 6);
    for (let i = 0; i < 3; i++) onWater(B.noodleBoat(), s - 60 + i * 60, (i - 1) * hw * 0.35 + 8, 1.2);
    onWater(B.canopyBoat(8), s + 40, -14, 0);
    signAt(['CHỢ NỔI CÁI RĂNG'], s - 40, 1, 6, 10, { bg: '#0d47a1', fg: '#ffffff' });
    onBank(H.shophouseRow(8), s - 20, 1, 14, { zone: 26 });
    onBank(H.promenade(140), S(cr, -360), 1, 0, { zone: 0 });
    signAt(['BẾN NINH KIỀU'], S(cr, -330), 1, 6, 6, { bg: '#1b5e20' });
    onBank(H.shophouseRow(10), S(cr, -360), 1, 12, { zone: 30 });
    // Cần Thơ bridge downstream
    const bs = S(cr, 520), bfr = frame(bs), br = H.cableBridge(hwAt(bs) * 2 + 60, { deckY: 34, towerH: 110 });
    br.position.set(bfr.x, 0, bfr.z); br.rotation.y = Math.atan2(-bfr.rz, bfr.rx);
    scene.add(cull(br, 3500));
  }

  // 6. Vĩnh Long – Cái Bè
  {
    const s = S(vl);
    for (let i = 0; i < 5; i++) onBank(H.kiln(), s - 80 + i * 34, 1, 18, { zone: 16 });
    signAt(['LÒ GẠCH MANG THÍT'], s - 100, 1, 5, 7, { bg: '#bf360c', fg: '#fff3e0' });
    onWater(B.cargoBoat('bricks'), s - 20, hwAt(s) * 0.7, Math.PI / 2 + 0.3);
    onWater(B.cargoBoat('pots'), s + 60, hwAt(s) * 0.68, Math.PI / 2 - 0.2);
    // homestay on the left bank
    const hs = new THREE.Group();
    hs.add(H.stiltHouse({ boat: false }));
    for (let i = 0; i < 3; i++) { const h = H.hammock(2.4, [0xc84a3a, 0x2a5aa8, 0x3a7a5a][i]); h.position.set(-4 + i * 4, 1.4, -10); hs.add(h); hs.add(at(person({ pose: 'sit', anim: 'idle', hat: 'none' }), -4 + i * 4, 0.9, -10)); }
    onBank(hs, s + 20, -1, -1, { zone: 18 });
    signAt(['HOMESTAY · VƯỜN TRÁI CÂY'], s + 50, -1, 4, 6, { bg: '#2e7d32' });
    for (let i = 0; i < 8; i++) onWater(B.marketBoat({}), s + 140 + i * 22, -hwAt(s) * (0.55 + (i % 2) * 0.15), Math.PI, { amp: 0.04 });
  }

  // 7. Mỹ Tho – Thới Sơn
  {
    const s = S(mt);
    const isl = features.islands[1];
    // pavilion on the island's left shore, facing the channel the traveller uses
    const p = pointAt(S(mt, 30), isl.lat - isl.w * 0.55);
    const pav = H.musicPavilion();
    pav.position.set(p.x, Math.max(0.3, sample(p.x, p.z).h), p.z); pav.rotation.y = Math.atan2(-p.fr.rx, -p.fr.rz);
    scene.add(cull(pav)); clearZone(p.x, p.z, 10);
    for (let i = 0; i < 5; i++) {
      const b = B.sampan({ anim: 'row', len: 5.5 });
      b.add(at(person({ pose: 'sit', anim: 'wave', hat: 'nonla' }), 0, 0.1, 0.8));
      onWater(b, S(mt, -80 + i * 45), isl.lat - isl.w - 12 - (i % 2) * 8, (i % 2) * Math.PI);
    }
    onBank(H.pagoda(), s - 40, -1, 40, { zone: 30 });
    signAt(['CHÙA VĨNH TRÀNG'], s - 40, -1, 8, 6, { bg: '#8d6e00', fg: '#fffde7' });
    onBank(H.shophouseRow(8), s + 80, -1, 10, { zone: 24 });
    signAt(['ĐỜN CA TÀI TỬ'], S(mt, 0), -1, 4, 6, { bg: '#4a148c', fg: '#f3e5f5' });
    for (let i = 0; i < 2; i++) onWater(B.canopyBoat(8), s + 100 + i * 50, -hwAt(s) * 0.25, 0);
    const bs = S(mt, 420), bfr = frame(bs), br = H.cableBridge(hwAt(bs) * 2 + 60, { deckY: 30, towerH: 95 });
    br.position.set(bfr.x, 0, bfr.z); br.rotation.y = Math.atan2(-bfr.rz, bfr.rx);
    scene.add(cull(br, 3500));
  }

  // 8. Bến Tre
  {
    const s = S(bt);
    onBank(H.workshop(), s + 10, 1, 14, { zone: 18 });
    signAt(['KẸO DỪA BẾN TRE'], s - 15, 1, 5, 6, { bg: '#2e7d32', fg: '#fff9c4' });
    const pile = B.produceHeap('coconut', 260, 8, 8, 2.2); onBank(pile, s + 40, 1, 8, { zone: 8 });
    const husk = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint(0x8a6a44, { roughness: 1 })); husk.scale.set(5, 2.4, 4);
    onBank(husk, s + 60, 1, 14, { zone: 8 });
    for (let i = 0; i < 4; i++) onWater(B.coconutBoat(), s - 20 + i * 30, hwAt(s) * 0.78, Math.PI / 2 + (Math.random() - 0.5) * 0.5, { amp: 0.04 });
    const c = STOPS_CANALS.nipa;
    alongCanal(B.sampan({ anim: 'row', roof: true }), c, 80, 0, 0, 0);
    alongCanal(B.coconutBoat(), c, 180, -3, Math.PI, 0);
    const c2 = STOPS_CANALS.bentreL;
    const mb = H.monkeyBridge(c2.w * 2.4); alongCanal(mb, c2, 50, 0, 0, 0);
    for (let i = 0; i < 4; i++) onBank(H.stiltHouse({ roof: 'thatch' }), s - 40 + i * 30, -1, -1, { zone: 11 });
  }

  // 9. Cửa Đại
  {
    const s = S(ca), hw = hwAt(s);
    for (let i = 0; i < 12; i++) onWater(B.trawler(), s - 200 + i * 50, (i % 2 ? 1 : -1) * hw * (0.25 + (i % 3) * 0.12), Math.PI + (Math.random() - 0.5) * 0.6, { amp: 0.12 });
    for (let i = 0; i < 4; i++) onWater(H.stakeNets(8), s - 160 + i * 120, (i % 2 ? 1 : -1) * hw * 0.62, Math.PI / 2, { bob: false });
    const birds = egrets(14, 300); onWater(birds, s + 100, 0, 0, { bob: false });
  }
}
