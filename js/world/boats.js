// Boats of the delta. Local frame: bow toward +z, waterline at y = 0.
import { THREE, M, box, cyl, at, onTick, mergeColored, mat4, paint, colored, smoke } from './kit.js';
import { person } from './people.js';
import { assets, useModel } from '../state.js';

export const PAINTS = [0x2e6fa8, 0x2f8a4f, 0xb3302a, 0x1f5f8b, 0x3f8f8a, 0x8a2f2a];

// Lofted wooden hull with raised ends, painted gunwale band and tarred bottom.
export function hullGeo(len, beam, depth, o = {}) {
  const { bow = 0.5, stern = 0.3, paint: pc = 0x2e6fa8, band = 0.22, band2 = null, flat = 0.55 } = o;
  const nu = 22, nv = 12;
  const pos = [], uv = [], col = [], idx = [];
  const W = (u) => beam / 2 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * u)), flat);
  const top = (u) => depth * 0.45 + bow * Math.pow(Math.max(0, (u - 0.62) / 0.38), 2) + stern * Math.pow(Math.max(0, (0.3 - u) / 0.3), 2);
  const bot = (u) => -depth * 0.55 * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * u), 0.4));
  const cp = new THREE.Color(pc), cw = new THREE.Color(0xffffff), ct = new THREE.Color(0x3a2c22), c2 = band2 ? new THREE.Color(band2) : null;
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, z = (u - 0.5) * len, w = W(u), tp = top(u), bt = bot(u);
    for (let j = 0; j <= nv; j++) {
      const a = -Math.PI / 2 + Math.PI * j / nv;
      const sa = Math.sin(a);
      const x = w * Math.sign(sa) * Math.pow(Math.abs(sa), 0.55);
      const y = bt + (tp - bt) * (1 - Math.cos(a));
      pos.push(x, y, z);
      uv.push(z / 2.5, j / nv * (depth + 0.5));
      const c = y > tp - band ? cp : (c2 && y > tp - band * 2.2) ? c2 : y < 0.02 ? ct : cw;
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + nv + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData = { W, top, bot, len };
  return g;
}

// Painted eyes (mắt ghe) on both sides of the bow, to see the way and ward off harm.
function eyes(hg, size = 0.16, u = 0.86) {
  const { W, top, len } = hg.userData;
  const z = (u - 0.5) * len, w = W(u), y = top(u) - 0.24 - size * 0.4;
  const slope = Math.atan2(W(u + 0.02) - W(u - 0.02), len * 0.04);
  const parts = [];
  for (const s of [-1, 1]) {
    const ry = s * Math.PI / 2 - s * slope;
    parts.push([new THREE.CircleGeometry(size * 1.25, 16), 0xb3302a, mat4(s * (w + 0.012), y, z, 0, ry, 0, 1.25, 0.7, 1)]);
    parts.push([new THREE.CircleGeometry(size, 16), 0xf5f2e8, mat4(s * (w + 0.022), y, z, 0, ry, 0, 1.25, 0.7, 1)]);
    parts.push([new THREE.CircleGeometry(size * 0.5, 12), 0x111111, mat4(s * (w + 0.03), y, z + 0.03, 0, ry, 0)]);
  }
  const m = new THREE.Mesh(mergeColored(parts), M.vcDouble);
  return m;
}

function hull(len, beam, depth, o) {
  const g = new THREE.Group();
  const hg = hullGeo(len, beam, depth, o);
  const h = new THREE.Mesh(hg, M.planksPaint); h.castShadow = h.receiveShadow = true;
  g.add(h);
  // floorboards
  g.add(at(box(beam * 0.7, 0.06, len * 0.75, M.planks, 1.5), 0, hg.userData.bot(0.5) + depth * 0.35, 0));
  for (const z of [-0.25, 0, 0.25]) g.add(at(box(beam * 0.9, 0.08, 0.25, M.planks), 0, depth * 0.3, z * len));
  if (o.eyes !== false) g.add(eyes(hg, o.eyeSize || Math.min(0.22, beam * 0.08)));
  g.userData.hull = hg;
  return g;
}

// Sampan (xuồng / ghe) rowed standing at the stern.
export function sampan(o = {}) {
  const len = o.len || 6.5, beam = o.beam || 1.35;
  const g = hull(len, beam, 0.62, { paint: o.paint ?? PAINTS[Math.floor(Math.random() * PAINTS.length)], bow: 0.35, stern: 0.2, eyes: o.eyes });
  if (o.roof) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(beam * 0.48, beam * 0.48, 2.2, 12, 1, true, -Math.PI / 2, Math.PI), M.thatch);
    r.rotation.x = Math.PI / 2; r.position.set(0, 0.3, -0.3); r.castShadow = true; g.add(r);
  }
  if (o.rower !== false) {
    const p = person({ anim: o.anim || 'row', hat: 'nonla', shirt: o.shirt, scarf: Math.random() < 0.4 });
    at(p, 0, 0.05, -len * 0.38); g.add(p);
    if ((o.anim || 'row') === 'row') {
      // Two crossed oars worked from a standing position.
      const oars = new THREE.Group(); oars.position.set(0, 1.25, -len * 0.38 + 0.45);
      for (const s of [-1, 1]) {
        const oar = cyl(0.03, 0.03, 3.4, M.bambooPole, 5);
        oar.position.set(s * 0.25, -0.9, 0.7); oar.rotation.x = 0.75; oar.rotation.z = -s * 0.35;
        const blade = box(0.18, 0.6, 0.03, M.planks); blade.position.y = -1.6; oar.add(blade);
        oars.add(oar);
      }
      g.add(oars);
      const ph = Math.random() * 10;
      onTick((t) => { oars.rotation.x = Math.sin(t * 1.7 + ph) * 0.25; }, g);
      // keep in sync with the rower: share phase through speed
    }
  }
  return g;
}

const GOODS = {
  pumpkin: { c: 0xd9822b, s: [1, 0.7, 1], r: 0.32 },
  watermelon: { c: 0x2f6b2a, s: [1, 0.85, 1.3], r: 0.3 },
  pineapple: { c: 0xd8a83a, s: [0.8, 1.2, 0.8], r: 0.2 },
  cabbage: { c: 0x8fc45a, s: [1, 0.85, 1], r: 0.25 },
  coconut: { c: 0x5a8a2a, s: [1, 1.1, 1], r: 0.2 },
  mango: { c: 0xe9c23a, s: [0.8, 1, 1.3], r: 0.12 },
  sweetpotato: { c: 0x7a3e4a, s: [0.7, 0.7, 1.4], r: 0.13 },
  taro: { c: 0x8a6a4a, s: [1, 1, 1], r: 0.18 },
  durian: { c: 0x9a9a3a, s: [1, 1.2, 1], r: 0.24 },
  banana: { c: 0xd8c24a, s: [0.55, 0.55, 1.7], r: 0.2 },
};
export const GOOD_NAMES = Object.keys(GOODS);

// A heap of produce as one mesh.
export function produceHeap(kind, n, w, l, h) {
  const gd = GOODS[kind], parts = [];
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    const x = (Math.random() - 0.5) * w * (1 - k * 0.6), z = (Math.random() - 0.5) * l * (1 - k * 0.6), y = k * h;
    const c = new THREE.Color(gd.c).offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.1);
    parts.push([new THREE.IcosahedronGeometry(gd.r, 0), c.getHex(), mat4(x, y, z, Math.random() * 3, Math.random() * 3, 0, gd.s[0], gd.s[1], gd.s[2])]);
  }
  const m = new THREE.Mesh(mergeColored(parts), M.vc); m.castShadow = true;
  return m;
}

function hanging(kind, first = false) {
  if (kind === 'banana' && first) {
    const { geometry, material } = assets.models.bananas;
    const m = useModel('bananas', new THREE.Mesh(geometry, material)); m.scale.setScalar(0.5); m.position.y = -0.55; return m;
  }
  const gd = GOODS[kind] || GOODS.pumpkin;
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(gd.r * 1.1, 1), paint(gd.c));
  m.scale.set(...gd.s); m.position.y = -0.35;
  return m;
}

// Wholesale boat of the floating markets. The bẹo pole at the bow shows what is for sale.
export function marketBoat(o = {}) {
  const goods = o.goods || GOOD_NAMES[Math.floor(Math.random() * GOOD_NAMES.length)];
  const len = o.len || 12 + Math.random() * 4, beam = 3 + Math.random() * 0.6;
  const g = hull(len, beam, 1.3, { paint: o.paint ?? PAINTS[Math.floor(Math.random() * PAINTS.length)], bow: 0.7, stern: 0.4, band2: 0xe8e2d0 });
  // cabin at the stern: family home on board
  const cab = new THREE.Group();
  cab.add(at(box(beam * 0.8, 1.6, 3.2, M.planks, 1.5), 0, 1.1, 0));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(beam * 0.5, beam * 0.5, 3.6, 12, 1, true, -Math.PI / 2, Math.PI), Math.random() < 0.5 ? M.tin : M.thatch);
  roof.rotation.x = Math.PI / 2; roof.position.y = 1.85; roof.castShadow = true; cab.add(roof);
  cab.position.z = -len * 0.3; g.add(cab);
  if (Math.random() < 0.6) { // hammock and laundry
    const line = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), paint([0xd8473a, 0x3a6fd8, 0xf0e070][Math.floor(Math.random() * 3)], { side: THREE.DoubleSide }));
    line.position.set(0, 2.1, -len * 0.3 + 2.0); cab.parent.add(line);
  }
  g.add(at(produceHeap(goods, 70, beam * 0.8, len * 0.4, 1.1), 0, 0.35, len * 0.08));
  // bẹo pole
  const pole = cyl(0.06, 0.08, 7, M.bambooPole, 6); pole.position.set(0, 3.8, len * 0.36); g.add(pole);
  const items = new THREE.Group(); items.position.set(0, 7.1, len * 0.36); g.add(items);
  for (let i = 0; i < 3; i++) {
    const h = new THREE.Group(); h.position.set((i - 1) * 0.3, -i * 0.15, 0);
    const str = cyl(0.01, 0.01, 0.4, M.dark, 3); str.position.y = -0.2; h.add(str);
    h.add(hanging(goods, i === 0)); items.add(h);
  }
  const ph = Math.random() * 10;
  onTick((t) => { items.rotation.z = Math.sin(t * 1.3 + ph) * 0.08; }, g);
  // crew: one at the bow, one in the cabin doorway
  g.add(at(person({ anim: 'idle', pose: Math.random() < 0.5 ? 'squat' : 'stand' }), 0.6, 0.35, len * 0.25, Math.PI));
  g.add(at(person({ anim: 'work', hat: 'none' }), -0.4, 0.35, -len * 0.08));
  g.userData.goods = goods;
  return g;
}

// Hủ tiếu (noodle soup) boat: a cook with a steaming pot.
export function noodleBoat() {
  const g = sampan({ rower: false, roof: true, paint: 0x2e6fa8 });
  g.add(at(cyl(0.3, 0.25, 0.5, paint(0x777777, { metalness: 0.6 }), 12), 0, 0.5, 1.2));
  g.add(at(person({ pose: 'sit', anim: 'work', hat: 'nonla', shirt: 0xc86b7f }), 0, 0.1, 0.4));
  smoke(g, 0, 0.9, 1.2, { n: 5, size: 0.25, rise: 2.5, spread: 0.4, opacity: 0.4 });
  return g;
}

export function coconutBoat() {
  const g = sampan({ len: 8, beam: 1.8, paint: 0x2f8a4f });
  g.add(at(produceHeap('coconut', 80, 1.3, 4.2, 0.9), 0, 0.15, 0.6));
  return g;
}

export function flowerBoat() {
  const g = sampan({ len: 8, beam: 1.8, paint: 0x2e6fa8 });
  const pots = [];
  for (let i = 0; i < 18; i++) {
    const x = ((i % 3) - 1) * 0.45, z = (Math.floor(i / 3) - 2.5) * 0.55 + 0.6;
    pots.push([new THREE.CylinderGeometry(0.18, 0.13, 0.28, 8), 0x9a4a2a, mat4(x, 0.35, z)]);
    pots.push([new THREE.IcosahedronGeometry(0.24, 1), [0xf2c12e, 0xe8892a, 0xd9452f, 0xf4e04d][i % 4], mat4(x, 0.68, z)]);
  }
  const m = new THREE.Mesh(mergeColored(pots), M.vc); m.castShadow = true; g.add(m);
  return g;
}

// Tourist or passenger boat with a canopy and benches.
export function canopyBoat(passengers = 6) {
  const len = 10, beam = 2.2;
  const g = hull(len, beam, 0.9, { paint: 0x1f5f8b, bow: 0.5, stern: 0.3, band2: 0xe8e2d0 });
  const roof = box(beam * 0.95, 0.08, len * 0.6, M.tin); roof.position.y = 2.1; g.add(roof);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.04, 0.04, 1.8, M.dark, 5), x * beam * 0.42, 1.2, z * len * 0.28));
  for (let i = 0; i < passengers; i++) {
    const x = (i % 2 ? 1 : -1) * 0.5, z = (Math.floor(i / 2) - 1) * 1.3;
    g.add(at(person({ pose: 'sit', anim: Math.random() < 0.3 ? 'wave' : 'idle', hat: Math.random() < 0.5 ? 'nonla' : 'none' }), x, 0.15, z));
  }
  g.add(at(person({ anim: 'idle', hat: 'none', shirt: 0xe9e4d8 }), 0, 0.2, -len * 0.4));
  return g;
}

// Steel barge riding low, loaded with sand, rice or bricks.
export function barge(cargo = 'sand') {
  const g = new THREE.Group();
  const len = 26, beam = 6;
  const hullC = [0x3a4a5a, 0x5a3a2a, 0x2a4a3a][Math.floor(Math.random() * 3)];
  const hm = box(beam, 1.4, len, paint(hullC, { metalness: 0.4, roughness: 0.6 }));
  hm.position.y = 0.1; g.add(hm);
  if (cargo === 'sand') {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xcfb07a, { roughness: 1 }));
    s.scale.set(beam * 0.45, 1.6, len * 0.42); s.position.y = 0.8; s.castShadow = true; g.add(s);
  } else if (cargo === 'rice') {
    const parts = [];
    for (let i = 0; i < 90; i++) parts.push([new THREE.BoxGeometry(0.9, 0.35, 0.55), i % 7 ? 0xe9e2cf : 0xc8b58a, mat4((Math.random() - 0.5) * (beam - 1.2), 0.9 + Math.floor(Math.random() * 3) * 0.35, (Math.random() - 0.5) * len * 0.75, 0, Math.random() * 0.4)]);
    const m = new THREE.Mesh(mergeColored(parts), M.vc); m.castShadow = true; g.add(m);
  } else if (cargo === 'bricks') {
    const parts = [];
    for (let i = 0; i < 24; i++) parts.push([new THREE.BoxGeometry(1.4, 1.2, 1.4), 0xb25a3a, mat4(((i % 3) - 1) * 1.6, 1.4, (Math.floor(i / 3) - 3.5) * 2.2)]);
    const m = new THREE.Mesh(mergeColored(parts), M.brick.clone()); m.material.vertexColors = true; m.castShadow = true; g.add(m);
  }
  const wh = new THREE.Group();
  wh.add(at(box(beam * 0.7, 2.4, 3, paint(0xe8e6de), 1), 0, 2, 0));
  wh.add(at(box(beam * 0.8, 0.15, 3.6, M.tin), 0, 3.3, 0));
  wh.add(at(box(beam * 0.6, 0.6, 0.05, paint(0x223344, { metalness: 0.5, roughness: 0.2 })), 0, 2.6, 1.53));
  wh.position.z = -len / 2 + 2.5; g.add(wh);
  g.add(at(person({ anim: 'idle', hat: 'none' }), 1.8, 0.8, -len / 2 + 5));
  return g;
}

// Ghe chở gạch: wooden cargo boat with eyes, used for bricks and pottery at Mang Thít.
export function cargoBoat(cargo = 'bricks') {
  const len = 16, beam = 4;
  const g = hull(len, beam, 1.6, { paint: 0x2e6fa8, bow: 0.8, stern: 0.5, band2: 0xd23a2a, eyeSize: 0.3 });
  const cab = at(box(beam * 0.8, 1.6, 3, M.planks, 1.5), 0, 1.3, -len * 0.33); g.add(cab);
  g.add(at(box(beam * 0.9, 0.1, 3.6, M.tin), 0, 2.15, -len * 0.33));
  if (cargo === 'bricks') {
    const parts = [];
    for (let i = 0; i < 12; i++) parts.push([new THREE.BoxGeometry(1.1, 0.8, 1.3), 0xffffff, mat4(((i % 2) - 0.5) * 1.3, 0.75, (Math.floor(i / 2) - 2.5) * 1.4 + 1)]);
    const m = new THREE.Mesh(mergeColored(parts), new THREE.MeshStandardMaterial({ map: M.brick.map, vertexColors: true })); m.castShadow = true; g.add(m);
  } else {
    const vase = assets.models.vase;
    for (let i = 0; i < 8; i++) {
      const m = useModel('vase', new THREE.Mesh(vase.geometry, vase.material)); m.scale.setScalar(0.8);
      m.position.set(((i % 2) - 0.5) * 1.4, 0.4, (Math.floor(i / 2) - 1.5) * 1.1 + 1); m.castShadow = true; g.add(m);
    }
  }
  g.add(at(person({ anim: 'idle' }), 0.8, 0.5, len * 0.3, Math.PI));
  return g;
}

// Offshore fishing boat (tàu cá) with wheelhouse, mast and national flag.
export function trawler() {
  const len = 17, beam = 4.8;
  const g = hull(len, beam, 2.4, { paint: 0xb3302a, band: 0.25, band2: 0x2e6fa8, bow: 1.3, stern: 0.6, eyeSize: 0.38 });
  const wh = new THREE.Group();
  wh.add(at(box(3, 2.2, 3, paint(0xf0efe8), 1), 0, 2.5, 0));
  wh.add(at(box(3.4, 0.15, 3.4, paint(0x2e6fa8)), 0, 3.7, 0));
  wh.add(at(box(2.6, 0.6, 0.05, paint(0x223344, { metalness: 0.5, roughness: 0.2 })), 0, 3.0, 1.53));
  wh.position.z = -len * 0.22; g.add(wh);
  const mast = cyl(0.08, 0.1, 9, paint(0xdddddd), 6); mast.position.set(0, 5.5, len * 0.12); g.add(mast);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1, 6, 1), M.flag);
  flag.geometry.translate(0.75, 0, 0); flag.position.set(0, 9.4, len * 0.12); g.add(flag);
  const fp = flag.geometry.attributes.position, base = Float32Array.from(fp.array);
  onTick((t) => {
    for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(t * 6 + base[i * 3] * 3) * 0.12 * base[i * 3] / 1.5);
    fp.needsUpdate = true;
  }, g);
  for (const s of [-1, 1]) { const o = cyl(0.05, 0.05, 8, M.bambooPole, 5); o.position.set(s * 2.8, 3.5, len * 0.05); o.rotation.z = s * 0.9; g.add(o); }
  for (let i = 0; i < 3; i++) g.add(at(person({ anim: i ? 'work' : 'idle', hat: i ? 'bucket' : 'none' }), (i - 1) * 1.2, 0.9, len * (0.25 - i * 0.05)));
  return g;
}

// The traveller's own boat: a long-tail sampan with a canopy.
export function playerBoat() {
  const g = sampan({ len: 8, beam: 1.7, paint: 0x2f8a4f, roof: true, shirt: 0x1b1b1f });
  return g;
}

export { colored };
