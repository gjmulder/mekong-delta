// Buildings and riverside structures. Local frame: +z faces the river.
import { THREE, M, box, cyl, at, onTick, mergeColored, mat4, paint, gableRoof, hipRoof, smoke, sign } from './kit.js';
import { person, SHIRTS } from './people.js';
import { sampan } from './boats.js';

const R = Math.random;

function laundry(w) {
  const g = new THREE.Group();
  const line = cyl(0.01, 0.01, w, M.dark, 3); line.rotation.z = Math.PI / 2; g.add(line);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), paint(SHIRTS[Math.floor(R() * SHIRTS.length)], { side: THREE.DoubleSide }));
    c.position.set((i - 1.5) * w / 4.5, -0.35, 0); g.add(c);
  }
  return g;
}
// Võng: the hammock, found under every roof in the south.
export function hammock(len = 2.4, color = 0x3a7a5a) {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3((t - 0.5) * len, -Math.sin(Math.PI * t) * 0.5, 0)); }
  const g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.22, 6), paint(color, { side: THREE.DoubleSide }));
  g.scale.z = 0.25; g.castShadow = true;
  return g;
}
// Lu: the big glazed water jar beside every house.
const jarGeo = new THREE.LatheGeometry([[0, 0], [0.25, 0.02], [0.38, 0.25], [0.4, 0.45], [0.3, 0.7], [0.2, 0.78], [0.22, 0.82]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
export function waterJar() {
  const m = new THREE.Mesh(jarGeo, paint(0x6a3a22, { roughness: 0.35 })); m.castShadow = true; return m;
}

// Nhà sàn ven sông: a stilt house on the bank, front half over the water.
export function stiltHouse(o = {}) {
  const w = o.w || 7 + R() * 2, d = o.d || 5.5, deck = o.deck || 2.4, wallH = 2.3;
  const g = new THREE.Group();
  const zc = 0.5;
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, 0, d / 2, d / 2 + 2]) {
    const p = cyl(0.1, 0.12, deck + 5, M.bambooPole, 6); p.position.set(x, deck - (deck + 5) / 2, z + zc); g.add(p);
  }
  g.add(at(box(w + 0.4, 0.18, d + 2.4, M.planks, 2), 0, deck, zc + 1));
  const wm = o.wall === 'planks' ? M.planks : M.bamboo;
  g.add(at(box(w, wallH, 0.1, wm, 2), 0, deck + wallH / 2, zc - d / 2));
  for (const s of [-1, 1]) g.add(at(box(0.1, wallH, d, wm, 2), s * w / 2, deck + wallH / 2, zc));
  const side = (w - 1.2) / 2;
  for (const s of [-1, 1]) g.add(at(box(side, wallH, 0.1, wm, 2), s * (0.6 + side / 2), deck + wallH / 2, zc + d / 2));
  g.add(at(box(1.2, 2.0, 0.05, paint(0x1a1410)), 0, deck + 1.0, zc + d / 2 - 0.04));
  const roofMat = o.roof === 'tin' || (!o.roof && R() < 0.35) ? (R() < 0.5 ? M.tin : M.rust) : M.thatch;
  const roof = gableRoof(w + 0.6, d + 2.2, 1.9, roofMat, 0.4, 2.5);
  roof.position.set(0, deck + wallH, zc + 0.9); g.add(roof);
  // ladder to the water
  const lad = new THREE.Group();
  for (const s of [-1, 1]) lad.add(at(cyl(0.04, 0.04, 3.2, M.bambooPole, 5), s * 0.3, 0, 0));
  for (let i = 0; i < 6; i++) lad.add(at(cyl(0.03, 0.03, 0.6, M.bambooPole, 4), 0, -1.3 + i * 0.5, 0)).children.at(-1).rotation.z = Math.PI / 2;
  lad.position.set(w / 2 - 0.6, deck - 1.4, zc + d / 2 + 2.1); lad.rotation.x = -0.35; g.add(lad);
  // life on the porch
  if (R() < 0.7) { const h = hammock(2.2, [0x3a7a5a, 0xc84a3a, 0x2a5aa8][Math.floor(R() * 3)]); h.position.set(-w / 4, deck + 1.6, zc + d / 2 + 1); g.add(h); }
  if (R() < 0.7) { const l = laundry(3); l.position.set(w / 4, deck + 2.1, zc + d / 2 + 1.6); g.add(l); }
  if (R() < 0.8) g.add(at(waterJar(), -w / 2 + 0.6, deck + 0.1, zc + d / 2 + 0.6));
  const n = Math.floor(R() * 3);
  for (let i = 0; i < n; i++) g.add(at(person({ pose: R() < 0.6 ? 'sit' : 'stand', anim: 'idle', hat: R() < 0.3 ? 'nonla' : 'none' }), (R() - 0.5) * w * 0.6, deck + 0.1, zc + d / 2 + 0.9 + R() * 0.6, R() * 0.6 - 0.3));
  if (o.boat !== false && R() < 0.75) {
    const b = sampan({ rower: false, len: 5.5 }); b.position.set(w / 2 + 1.2, 0, zc + d / 2 + 3); b.rotation.y = Math.PI / 2 + (R() - 0.5) * 0.4; g.add(b);
  }
  return g;
}

// Nhà bè: a floating house on drums, with fish pens alongside on the Châu Đốc rafts.
export function floatingHouse(o = {}) {
  const w = o.w || 9, d = o.d || 7, pens = o.pens ?? 0;
  const g = new THREE.Group();
  g.add(at(box(w, 0.25, d, M.planks, 2), 0, 0.7, 0));
  for (let i = 0; i < 6; i++) { const b = cyl(0.45, 0.45, w * 0.9, paint(0x2a5aa8), 10); b.rotation.z = Math.PI / 2; b.position.set(0, 0.2, (i / 5 - 0.5) * (d - 1)); g.add(b); }
  const hw = w * 0.7, hd = d * 0.6, hh = 2.4;
  g.add(at(box(hw, hh, hd, R() < 0.5 ? M.planks : paint(0x5a8ab0), 2), 0, 0.8 + hh / 2, -d * 0.12));
  g.add(at(box(1, 1.9, 0.05, paint(0x1a1410)), 0, 0.8 + 0.95, -d * 0.12 + hd / 2 + 0.03));
  const roof = gableRoof(hw + 0.4, hd + 1.4, 1.4, R() < 0.5 ? M.tin : M.rust, 0.3); roof.position.set(0, 0.8 + hh, -d * 0.12); g.add(roof);
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 8), paint(0x9a4a2a)); p.position.set(-w / 2 + 0.5 + i * 0.5, 0.97, d / 2 - 0.4); g.add(p);
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), paint([0xd9452f, 0xf2c12e, 0xe86aa0][i % 3])); f.position.set(p.position.x, 1.3, p.position.z); g.add(f);
  }
  if (pens) {
    // Fish pens: square frames of walkway around dark water, nets below.
    const pw = 7;
    for (let i = 0; i < pens; i++) {
      const pg = new THREE.Group(); pg.position.set((i - (pens - 1) / 2) * (pw + 0.6), 0, d / 2 + pw / 2 + 0.6);
      for (const s of [-1, 1]) { pg.add(at(box(pw + 0.6, 0.2, 0.6, M.planks, 2), 0, 0.6, s * pw / 2)); pg.add(at(box(0.6, 0.2, pw, M.planks, 2), s * pw / 2, 0.6, 0)); }
      for (const s of [-1, 1]) { const b = cyl(0.35, 0.35, pw, paint(0x2a5aa8), 8); b.rotation.z = Math.PI / 2; b.position.set(0, 0.2, s * pw / 2); pg.add(b); }
      const water = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.6, pw - 0.6), paint(0x2a2a1c, { roughness: 0.3 }));
      water.rotation.x = -Math.PI / 2; water.position.y = 0.05; pg.add(water);
      // jumping fish at feeding time
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), paint(0xc8ccd0, { metalness: 0.6, roughness: 0.3 }));
      fish.scale.set(0.5, 0.6, 1.6); pg.add(fish);
      const ph = R() * 10;
      onTick((t) => {
        const k = (t * 0.7 + ph) % 2.5;
        fish.visible = k < 1;
        fish.position.set(Math.sin(ph) * 2, Math.sin(k * Math.PI) * 0.8, Math.cos(ph * 3) * 2 + k * 0.8 - 0.4);
        fish.rotation.x = -Math.cos(k * Math.PI) * 1.2;
      }, pg);
      g.add(pg);
    }
    g.add(at(person({ anim: 'work', hat: 'nonla' }), 0, 0.75, d / 2 + 0.3, Math.PI * 0.1));
  }
  g.add(at(person({ pose: 'sit', anim: 'idle', hat: 'none' }), -w / 3, 0.85, d / 2 - 0.5));
  return g;
}

// French-era colonial house or merchant's house.
export function colonialHouse(o = {}) {
  const w = o.w || 12, d = o.d || 9, floors = o.floors || 2, fh = 3.4;
  const g = new THREE.Group();
  const wall = o.wallMat || paint(o.color || 0xe8c56a, { map: M.plaster.map });
  g.add(at(box(w + 0.6, 0.5, d + 2.6, M.concrete, 2), 0, 0.25, 0.8));
  g.add(at(box(w, floors * fh, d, wall, 3), 0, 0.5 + floors * fh / 2, 0));
  const shutter = paint(o.shutter || 0x2f6b4a);
  for (let f = 0; f < floors; f++) {
    const n = Math.floor(w / 2.4);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (w / n);
      const y = 0.5 + f * fh + (f === 0 ? 1.4 : 1.7);
      const hgt = f === 0 ? 2.6 : 2.0;
      g.add(at(box(1.1, hgt, 0.12, shutter), x, y, d / 2 + 0.03));
      g.add(at(box(1.4, 0.18, 0.2, paint(0xf4f1ea)), x, y + hgt / 2 + 0.15, d / 2 + 0.06));
    }
    if (f > 0) {
      g.add(at(box(w, 0.15, 1.4, M.concrete), 0, 0.5 + f * fh, d / 2 + 0.7));
      g.add(at(box(w, 0.9, 0.08, paint(0xf4f1ea)), 0, 0.5 + f * fh + 0.5, d / 2 + 1.38));
    }
  }
  for (let i = 0; i <= 4; i++) g.add(at(cyl(0.22, 0.25, fh, paint(0xf4f1ea), 10), (i / 4 - 0.5) * (w - 0.4), 0.5 + fh / 2, d / 2 + 1.3));
  const roof = hipRoof(w + 1.4, d + 3, o.roofRise || 3.2, M.tiles);
  roof.position.set(0, 0.5 + floors * fh, 0.6); g.add(roof);
  if (o.ornate) {
    // carved pediment and corner finials (East-meets-West merchant style)
    g.add(at(box(4, 1.2, 0.3, paint(0xf4e7c0)), 0, 0.5 + floors * fh + 0.4, d / 2 + 1.0));
    for (const s of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 8), paint(0x3a8a6a)), s * (w / 2 + 0.6), 0.5 + floors * fh + 0.2, d / 2 + 2.0));
  }
  return g;
}

export function shophouseRow(n = 6) {
  const g = new THREE.Group();
  const colors = [0xf2d27a, 0xe8b8a0, 0xb8d8c8, 0xf4f1ea, 0xa8c8e8, 0xe8c56a];
  for (let i = 0; i < n; i++) {
    const w = 4.4, d = 11, floors = 2 + (R() < 0.4 ? 1 : 0), fh = 3.3;
    const u = new THREE.Group(); u.position.x = (i - (n - 1) / 2) * w;
    const wall = paint(colors[Math.floor(R() * colors.length)], { map: M.plaster.map });
    u.add(at(box(w - 0.05, floors * fh, d, wall, 3), 0, floors * fh / 2, 0));
    u.add(at(box(w - 0.6, 2.6, 0.1, paint(0x2a2622)), 0, 1.4, d / 2 + 0.02));
    for (let f = 1; f < floors; f++) u.add(at(box(1.6, 1.8, 0.1, paint(0x2f6b4a)), 0, f * fh + 1.5, d / 2 + 0.03));
    const aw = box(w - 0.4, 0.08, 1.8, paint([0xc84a3a, 0x2a6aa8, 0x3a8a4a][i % 3])); aw.position.set(0, 2.9, d / 2 + 0.9); aw.rotation.x = 0.25; u.add(aw);
    const roof = gableRoof(d, w, 1.4, M.tiles, 0.2); roof.rotation.y = Math.PI / 2; roof.position.y = floors * fh; u.add(roof);
    if (R() < 0.6) u.add(at(person({ anim: 'idle' }), (R() - 0.5) * 2, 0, d / 2 + 1.5, R() * 2));
    g.add(u);
  }
  return g;
}

// Tiered temple with green glazed roofs (after the Bà Chúa Xứ temple at Sam mountain).
export function templeTiered() {
  const g = new THREE.Group();
  g.add(at(box(30, 1.2, 30, M.concrete, 3), 0, 0.6, 0));
  for (let i = 0; i < 7; i++) g.add(at(box(10, 0.2, 0.6, M.concrete), 0, 0.1 + i * 0.17, 15.3 + (6 - i) * 0.6));
  g.add(at(box(22, 6, 22, M.plasterYellow, 3), 0, 4.2, 0));
  for (let i = 0; i < 6; i++) g.add(at(cyl(0.45, 0.5, 6, paint(0xa8282a), 10), (i / 5 - 0.5) * 18, 4.2, 11.8));
  const tiers = [[27, 4.5], [20, 4], [13, 3.5]];
  let y = 7.2;
  for (const [s, h] of tiers) {
    const r = hipRoof(s, s, h, M.tilesGreen); r.position.y = y; g.add(r);
    g.add(at(box(s * 0.62, 2.0, s * 0.62, M.plasterYellow, 3), 0, y + h * 0.55 + 0.6, 0));
    y += h * 0.55 + 1.6;
  }
  const lotus = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.tilesGreen);
  lotus.position.y = y; g.add(lotus);
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 8), paint(0xd9b44a, { metalness: 0.6, roughness: 0.35 })), 0, y + 3.8, 0));
  smoke(g, 0, 6.5, 14, { n: 6, size: 0.5, rise: 6, spread: 1, opacity: 0.25 });
  for (let i = 0; i < 8; i++) g.add(at(person({ anim: 'idle', hat: R() < 0.3 ? 'nonla' : 'none', shirt: R() < 0.5 ? 0xe9e4d8 : undefined }), (R() - 0.5) * 16, 1.2, 13 + R() * 5, Math.PI + (R() - 0.5)));
  return g;
}

// Cham mosque with dome and minaret.
export function mosque() {
  const g = new THREE.Group();
  g.add(at(box(14, 7, 16, M.plasterWhite, 3), 0, 3.5, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), paint(0xe9e7e0)); dome.position.y = 7; g.add(dome);
  for (const s of [-1, 1]) {
    const mn = new THREE.Group(); mn.position.set(s * 6.2, 0, 7.2);
    mn.add(at(cyl(0.9, 1.0, 15, M.plasterWhite, 12), 0, 7.5, 0));
    mn.add(at(cyl(1.3, 1.3, 0.4, paint(0x2a6aa8), 12), 0, 12.5, 0));
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint(0x2a6aa8)); d2.position.y = 15; mn.add(d2);
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 6, 16, Math.PI * 1.5), paint(0xd9b44a, { metalness: 0.6 })); cr.position.y = 16.4; mn.add(cr);
    g.add(mn);
  }
  for (let i = 0; i < 4; i++) g.add(at(box(1.6, 3.2, 0.1, paint(0x2a6aa8)), (i - 1.5) * 3, 2.5, 8.03));
  return g;
}

// Pagoda hall with double roof and a three-arched gate (tam quan).
export function pagoda() {
  const g = new THREE.Group();
  g.add(at(box(16, 5, 14, M.plasterYellow, 3), 0, 2.5, 0));
  const r1 = hipRoof(19, 17, 3, M.tiles); r1.position.y = 5; g.add(r1);
  g.add(at(box(9, 1.6, 8, M.plasterYellow, 3), 0, 7.4, 0));
  const r2 = hipRoof(12, 11, 2.6, M.tiles); r2.position.y = 8.2; g.add(r2);
  for (let i = 0; i < 4; i++) g.add(at(cyl(0.35, 0.4, 5, paint(0xa8282a), 10), (i / 3 - 0.5) * 12, 2.5, 7.6));
  const gate = new THREE.Group(); gate.position.z = 22;
  for (const [x, w, h] of [[-5, 3, 4.5], [0, 4.5, 6], [5, 3, 4.5]]) {
    for (const s of [-1, 1]) gate.add(at(box(0.8, h, 0.8, M.plasterYellow), x + s * w / 2, h / 2, 0));
    const r = hipRoof(w + 1.6, 2.4, 1.3, M.tiles); r.position.set(x, h, 0); gate.add(r);
  }
  g.add(gate);
  smoke(g, 0, 3, 10, { n: 5, size: 0.4, rise: 5, spread: 0.8, opacity: 0.25 });
  return g;
}

// Lò gạch: the beehive brick kilns of Mang Thít, with a chimney.
export function kiln() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.brick);
  dome.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 5; });
  dome.scale.set(7, 8, 7); dome.castShadow = dome.receiveShadow = true; g.add(dome);
  g.add(at(box(2, 2.6, 1, paint(0x1a1208)), 0, 1.3, 6.6));
  const ch = cyl(0.9, 1.3, 15, M.brick, 10); ch.position.set(0, 7.5, -7.5); g.add(ch);
  smoke(g, 0, 15, -7.5, { n: 7, size: 1.4, rise: 16, spread: 3, opacity: 0.3 });
  const parts = [];
  for (let i = 0; i < 6; i++) parts.push([new THREE.BoxGeometry(1.8, 1.2 + R(), 1.8), 0xffffff, mat4(8 + (i % 2) * 2.2, 0.7, (Math.floor(i / 2) - 1) * 2.2)]);
  const stacks = new THREE.Mesh(mergeColored(parts), new THREE.MeshStandardMaterial({ map: M.brick.map, vertexColors: true })); stacks.castShadow = true; g.add(stacks);
  g.add(at(person({ anim: 'work', hat: 'nonla', scarf: true }), 6, 0, 3));
  return g;
}

// Ancient brick foundations under a protective roof (Óc Eo culture sites).
export function ruins() {
  const g = new THREE.Group();
  const bm = M.brick;
  g.add(at(box(14, 0.8, 10, bm, 1.5), 0, 0.4, 0));
  g.add(at(box(10, 0.8, 7, bm, 1.5), 0, 1.2, 0));
  g.add(at(box(5, 1, 4, bm, 1.5), 0, 2.1, 0));
  for (let i = 0; i < 10; i++) g.add(at(box(0.8 + R(), 0.4 + R() * 0.8, 0.8 + R(), bm), (R() - 0.5) * 16, 0.3, (R() - 0.5) * 12, R()));
  for (const x of [-9, 9]) for (const z of [-7, 7]) g.add(at(cyl(0.15, 0.15, 6, M.steel, 6), x, 3, z));
  g.add(at(box(20, 0.15, 16, M.tin), 0, 6.1, 0));
  g.add(at(person({ pose: 'squat', anim: 'work', hat: 'bucket', shirt: 0xe9e4d8 }), 3, 1.6, 2));
  g.add(at(person({ anim: 'idle', hat: 'nonla' }), -5, 0, 6));
  return g;
}

// Open-sided workshop shed (used for coconut candy making in Bến Tre).
export function workshop() {
  const g = new THREE.Group();
  const w = 12, d = 8;
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) g.add(at(cyl(0.12, 0.12, 3.6, M.bambooPole, 6), x, 1.8, z));
  const roof = gableRoof(w + 1, d + 1, 2, M.thatch, 0.4); roof.position.y = 3.6; g.add(roof);
  for (const x of [-3, 0, 3]) {
    g.add(at(box(1.6, 0.9, 1.6, M.brick, 1), x, 0.45, -1.5));
    const wok = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint(0x2a2a2a, { metalness: 0.6, side: THREE.DoubleSide })); wok.position.set(x, 1.4, -1.5); g.add(wok);
    g.add(at(person({ anim: 'work', hat: 'none', shirt: 0xe9e4d8 }), x, 0, -0.4, Math.PI));
    smoke(g, x, 1.5, -1.5, { n: 4, size: 0.3, rise: 3, spread: 0.5, opacity: 0.35 });
  }
  g.add(at(box(5, 0.8, 1.4, M.planks), 0, 0.8, 2.2));
  for (let i = 0; i < 3; i++) g.add(at(person({ pose: 'sit', anim: 'work', hat: 'none' }), (i - 1) * 1.6, 0.2, 3.2, Math.PI));
  return g;
}

// Long black silk (lãnh Mỹ A) drying on bamboo racks.
export function silkRacks(n = 4) {
  const g = new THREE.Group();
  for (let r = 0; r < n; r++) {
    const rg = new THREE.Group(); rg.position.z = r * 2.4;
    for (const x of [-5, 5]) rg.add(at(cyl(0.06, 0.06, 3.2, M.bambooPole, 5), x, 1.6, 0));
    const bar = cyl(0.05, 0.05, 10.4, M.bambooPole, 5); bar.rotation.z = Math.PI / 2; bar.position.y = 3.1; rg.add(bar);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.6, 12, 4), M.cloth);
    cloth.position.y = 1.75; rg.add(cloth);
    const cp = cloth.geometry.attributes.position, base = Float32Array.from(cp.array), ph = R() * 5;
    onTick((t) => {
      for (let i = 0; i < cp.count; i++) { const y = base[i * 3 + 1]; cp.setZ(i, Math.sin(t * 1.4 + base[i * 3] * 0.8 + ph) * 0.18 * (1.3 - y) / 2.6); }
      cp.needsUpdate = true;
    }, rg);
    g.add(rg);
  }
  g.add(at(person({ anim: 'work', hat: 'nonla', shirt: 0xe9e4d8 }), -5.8, 0, 2));
  g.add(at(person({ anim: 'idle', hat: 'nonla' }), 5.6, 0, 4.6, -0.5));
  return g;
}

// Raised flower beds (giàn hoa) of Sa Đéc: rows of pots on platforms above wet ground.
export function flowerBeds(rows = 4, cols = 14) {
  const g = new THREE.Group();
  const cols4 = [0xf2c12e, 0xe8892a, 0xd9452f, 0xf4e04d, 0xe86aa0, 0xf0f0f0, 0xb04ad0];
  const potGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.3, 8);
  const flowerGeo = new THREE.IcosahedronGeometry(0.28, 1);
  const N = rows * cols * 2;
  const pots = new THREE.InstancedMesh(potGeo, paint(0x9a4a2a), N);
  const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < rows; r++) {
    const z = r * 3;
    g.add(at(box(cols * 0.7 + 0.4, 0.12, 1.6, M.planks, 1.5), 0, 0.9, z));
    for (let i = 0; i <= 4; i++) for (const s of [-0.7, 0.7]) g.add(at(cyl(0.05, 0.05, 1.8, M.bambooPole, 4), (i / 4 - 0.5) * cols * 0.7, 0, z + s));
    const c = cols4[(r * 3) % cols4.length], c2 = cols4[(r * 3 + 1) % cols4.length];
    for (let i = 0; i < cols; i++) for (const s of [-0.35, 0.35]) {
      const x = (i - (cols - 1) / 2) * 0.7;
      m4.makeTranslation(x, 1.11, z + s); pots.setMatrixAt(k, m4);
      m4.makeTranslation(x, 1.45, z + s); flowers.setMatrixAt(k, m4);
      flowers.setColorAt(k, new THREE.Color(i % 5 === 0 ? c2 : c)); k++;
    }
  }
  pots.castShadow = flowers.castShadow = true;
  g.add(pots, flowers);
  for (let i = 0; i < 3; i++) g.add(at(person({ anim: 'work', hat: 'nonla' }), (R() - 0.5) * cols * 0.6, 0, 1.5 + i * 3, R() * 3));
  return g;
}

// Open pavilion for đờn ca tài tử, the chamber music of the south.
export function musicPavilion() {
  const g = new THREE.Group();
  g.add(at(box(8, 0.8, 8, M.planks, 2), 0, 0.4, 0));
  for (const x of [-3.6, 3.6]) for (const z of [-3.6, 3.6]) g.add(at(cyl(0.18, 0.2, 3.4, paint(0xa8282a), 8), x, 2.5, z));
  const r = hipRoof(9.6, 9.6, 2.6, M.tiles); r.position.y = 4.2; g.add(r);
  g.add(at(box(6, 0.1, 4, paint(0xb03a3a)), 0, 0.85, -0.5));
  // musicians: moon lute (đàn kìm), zither (đàn tranh), guitar, and a singer in áo dài
  const lute = () => { const l = new THREE.Group(); l.add(at(cyl(0.25, 0.25, 0.08, M.planks, 14), 0, 0, 0)); l.children[0].rotation.x = Math.PI / 2; const n = cyl(0.03, 0.03, 0.9, M.planks, 4); n.rotation.z = 1.0; n.position.set(0.35, 0.25, 0); l.add(n); return l; };
  const p1 = person({ pose: 'sit', anim: 'play', hat: 'none', shirt: 0x1b1b1f, scarf: true }); at(p1, -1.6, 0.9, -1, 0.3); g.add(p1);
  const l1 = lute(); l1.position.set(-1.5, 1.6, -0.6); g.add(l1);
  const p2 = person({ pose: 'sit', anim: 'play', hat: 'none', shirt: 0x3b2a20 }); at(p2, 0, 0.9, -1.4); g.add(p2);
  const zither = box(1.4, 0.08, 0.3, M.planks); zither.position.set(0, 1.25, -0.9); zither.rotation.y = 0.2; g.add(zither);
  const p3 = person({ pose: 'sit', anim: 'play', hat: 'none', shirt: 0xe9e4d8 }); at(p3, 1.6, 0.9, -1, -0.3); g.add(p3);
  const l3 = lute(); l3.position.set(1.4, 1.6, -0.6); g.add(l3);
  g.add(at(person({ aodai: 0xc8283a, anim: 'idle', hat: 'none' }), 0, 0.8, 1.2));
  return g;
}

// Cable-stayed bridge across the river (after the Cần Thơ and Rạch Miễu bridges).
export function cableBridge(span, o = {}) {
  const g = new THREE.Group();
  const deckY = o.deckY || 32, towerH = o.towerH || 95, total = span + 700;
  const deck = box(total, 1.6, 14, M.concrete, 4); deck.position.y = deckY; g.add(deck);
  // approaches slope down onto land at both ends
  const lights = [];
  for (const s of [-1, 1]) {
    const ap = box(320, 1.5, 14, M.concrete, 4);
    ap.position.set(s * (total / 2 + 150), deckY / 2 - 0.5, 0); ap.rotation.z = -s * Math.atan2(deckY, 320); g.add(ap);
    for (let i = 0; i < 6; i++) g.add(at(box(2, deckY, 6, M.concrete, 2), s * (span / 2 + 60 + i * 50), deckY / 2 - 1, 0));
  }
  const cableMat = new THREE.LineBasicMaterial({ color: 0xf4f4f0 });
  const pts = [];
  for (const s of [-1, 1]) {
    const tx = s * span * 0.32;
    for (const z of [-6, 6]) g.add(at(box(3, towerH, 3, M.concrete, 3), tx, towerH / 2 - 4, z).rotateX(-Math.sign(z) * 0.05));
    g.add(at(box(3, 3, 14, M.concrete), tx, deckY - 3, 0));
    g.add(at(box(3, 3, 9, M.concrete), tx, towerH - 10, 0));
    for (let i = 1; i <= 14; i++) for (const dir of [-1, 1]) for (const z of [-6.5, 6.5]) {
      pts.push(tx, towerH - 14 - i * 1.6, z * 0.6, tx + dir * i * 13, deckY + 0.8, z);
    }
    for (let i = -8; i <= 8; i++) lights.push(tx + i * 25);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, cableMat));
  for (const x of lights) for (const z of [-7, 7]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), M.glow), x, deckY + 4, z));
  // traffic
  const cars = [];
  for (let i = 0; i < 16; i++) {
    const c = box(i % 4 ? 1.8 : 2.5, i % 4 ? 1.4 : 3, i % 4 ? 4 : 10, paint([0xd8d8d8, 0xc83a3a, 0x2a5aa8, 0x3a3a3a, 0xf2c12e][i % 5]));
    c.userData = { off: R() * total, lane: i % 2 ? 3 : -3, sp: (i % 2 ? 1 : -1) * (12 + R() * 6) };
    g.add(c); cars.push(c);
  }
  onTick((t) => {
    for (const c of cars) { const x = ((c.userData.off + t * c.userData.sp) % total + total) % total - total / 2; c.position.set(x, deckY + 1.5, c.userData.lane); }
  }, g);
  return g;
}

export function flagpole(h = 10) {
  const g = new THREE.Group();
  g.add(at(cyl(0.08, 0.12, h, M.steel, 8), 0, h / 2, 0));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6, 8, 1), M.flag);
  flag.geometry.translate(1.2, 0, 0); flag.position.set(0, h - 1, 0); g.add(flag);
  const fp = flag.geometry.attributes.position, base = Float32Array.from(fp.array);
  onTick((t) => { for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(t * 5 + base[i * 3] * 2.4) * 0.15 * base[i * 3] / 2.4); fp.needsUpdate = true; }, g);
  return g;
}

// Concrete border marker.
export function borderMarker() {
  const g = new THREE.Group();
  g.add(at(box(1.6, 0.4, 1.6, M.concrete), 0, 0.2, 0));
  g.add(at(box(0.9, 2.2, 0.6, paint(0xeeeeea)), 0, 1.5, 0));
  const s = sign(['VIỆT NAM'], 0.85, { postH: 0, bg: '#c8102e', fg: '#ffcd00', w: 256, h: 96, font: 'bold 52px Arial, sans-serif' });
  s.position.set(0, 0.8, 0.31); g.add(s);
  return g;
}

// Vó: a lift net on crossed bamboo arms, lowered and raised from the bank.
export function liftNet() {
  const g = new THREE.Group();
  const arms = new THREE.Group(); arms.position.set(0, 0, 6);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = cyl(0.04, 0.04, 7, M.bambooPole, 4); b.rotation.z = Math.PI / 2; b.rotation.y = a; b.position.y = 0.6; arms.add(b); }
  const net = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6, 4, 4), M.net); net.rotation.x = -Math.PI / 2; net.position.y = 0.1; arms.add(net);
  g.add(arms);
  const lever = cyl(0.06, 0.06, 8, M.bambooPole, 5); lever.position.set(0, 2.2, 3); lever.rotation.x = 1.0; g.add(lever);
  g.add(at(person({ anim: 'idle', hat: 'nonla' }), 0, 0, -0.5));
  const ph = R() * 10;
  onTick((t) => { const k = Math.max(0, Math.sin(t * 0.25 + ph)); arms.position.y = -1.2 + k * 2.2; lever.rotation.x = 1.0 - k * 0.3; }, g);
  return g;
}

// Cầu khỉ: the "monkey bridge" of bamboo across a canal.
export function monkeyBridge(len = 18) {
  const g = new THREE.Group();
  const n = Math.round(len / 3);
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * len;
    for (const s of [-1, 1]) { const l = cyl(0.05, 0.05, 4.5, M.bambooPole, 4); l.position.set(x, 1.0, 0); l.rotation.x = s * 0.3; g.add(l); }
  }
  const walk = cyl(0.07, 0.07, len, M.bambooPole, 5); walk.rotation.z = Math.PI / 2; walk.position.y = 2.6; g.add(walk);
  const rail = cyl(0.04, 0.04, len, M.bambooPole, 4); rail.rotation.z = Math.PI / 2; rail.position.set(0, 3.6, 0.35); g.add(rail);
  const p = person({ anim: 'idle', hat: 'nonla' }); p.position.set(-len * 0.15, 2.65, 0); p.rotation.y = Math.PI / 2; g.add(p);
  return g;
}

// Đáy: stake nets on rows of poles in the estuary current.
export function stakeNets(n = 10) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const x = i * 7;
    g.add(at(cyl(0.12, 0.14, 9, M.trunk, 5), x, 1.5, 0));
    if (i % 2 === 0) {
      const net = new THREE.Mesh(new THREE.ConeGeometry(2.2, 10, 8, 1, true), M.net); net.rotation.x = -Math.PI / 2; net.position.set(x + 3.5, 0.2, -5); g.add(net);
    }
  }
  return g;
}

export function promenade(len = 160) {
  const g = new THREE.Group();
  g.add(at(box(len, 1.8, 8, M.concrete, 3), 0, 0.9, 0));
  for (let i = 0; i < len / 12; i++) {
    const x = (i - len / 24) * 12;
    g.add(at(cyl(0.08, 0.1, 4.5, paint(0x2a2a2a), 6), x, 4, 3.5));
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M.glow), x, 6.3, 3.5));
    if (R() < 0.5) g.add(at(person({ anim: 'idle', hat: R() < 0.3 ? 'nonla' : 'none' }), x + R() * 6, 1.8, (R() - 0.5) * 5, R() * 6));
  }
  return g;
}
