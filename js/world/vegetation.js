// Vegetation, instanced in chunks along the route so distant chunks are culled.
import { THREE, M, mergeColored, mat4, cull, inZone, onTick, mergeGeometries } from './kit.js';
import { route, bankPoint, sample, rng, frame, halfWidth } from '../river.js';
import { assets, useModel } from '../state.js';
import { Q } from '../quality.js';

// Bend a vertical strip (PlaneGeometry along +y) into an arching leaf pointing along +x.
function leafGeo(len, width, droop, rise, segs = 8) {
  const g = new THREE.PlaneGeometry(width, len, 1, segs);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) / len;
    // y along the leaf becomes outward x with a rising-then-drooping arc
    p.setXYZ(i, t * len, rise * Math.sin(t * Math.PI * 0.5) - droop * t * t, x);
  }
  g.computeVertexNormals();
  return g;
}
function rotY(g, a) { g.rotateY(a); return g; }

function palmGeos() {
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, 4, 0), new THREE.Vector3(1.3, 8, 0), new THREE.Vector3(2.2, 11, 0)]);
  const trunk = new THREE.TubeGeometry(path, 6, 0.2, 5);
  const nuts = [];
  for (let i = 0; i < 6; i++) nuts.push(new THREE.SphereGeometry(0.22, 4, 3).translate(2.2 + Math.cos(i) * 0.3, 10.6 - (i % 2) * 0.2, Math.sin(i) * 0.3));
  const tg = mergeGeometries([trunk.deleteAttribute('uv') && trunk, ...nuts.map((n) => { n.deleteAttribute('uv'); return n; })]);
  const fronds = [];
  for (let i = 0; i < 9; i++) {
    const f = leafGeo(4.6 + (i % 3) * 0.4, 1.6, 2.4 + (i % 2), 1.2, 4);
    f.rotateZ(i < 3 ? 0.5 : 0); rotY(f, (i / 9) * Math.PI * 2 + (i % 2) * 0.2);
    f.translate(2.2, 11, 0); fronds.push(f);
  }
  return [[tg, M.trunk], [mergeGeometries(fronds), M.frond]];
}

function nipaGeos() {
  const fr = [];
  for (let i = 0; i < 9; i++) { const f = leafGeo(5.5 + (i % 3), 0.9, 1.6, 3.8); rotY(f, (i / 9) * Math.PI * 2); fr.push(f); }
  return [[mergeGeometries(fr), M.nipa]];
}

function bananaGeos() {
  const st = new THREE.CylinderGeometry(0.12, 0.18, 2.6, 6).translate(0, 1.3, 0); st.deleteAttribute('uv');
  const leaves = [];
  for (let i = 0; i < 7; i++) { const f = leafGeo(2.4, 0.8, 1.0, 0.8, 6); f.translate(0, 2.3, 0); rotY(f, i * 0.9); leaves.push(f); }
  st.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(st.attributes.position.count * 2), 2));
  return [[st, M.trunk], [mergeGeometries(leaves), M.bananaLeaf]];
}

function mangroveGeos() {
  const parts = [[new THREE.CylinderGeometry(0.12, 0.18, 3, 5), 0x5a4a3a, mat4(0, 2.6, 0)]];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    parts.push([new THREE.CylinderGeometry(0.05, 0.06, 2.4, 4), 0x4a3a2c, mat4(Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)]);
  }
  parts.push([new THREE.IcosahedronGeometry(2.1, 1), 0x2f5a2a, mat4(0, 4.8, 0, 0, 0, 0, 1.3, 0.75, 1.2)]);
  parts.push([new THREE.IcosahedronGeometry(1.5, 1), 0x3a6a30, mat4(0.9, 5.4, 0.4, 0, 0, 0, 1.1, 0.7, 1)]);
  return [[mergeColored(parts), M.vc]];
}

function fruitTreeGeos(fruit) {
  const parts = [[new THREE.CylinderGeometry(0.15, 0.22, 2.2, 6), 0x5a4a3a, mat4(0, 1.1, 0)],
    [new THREE.IcosahedronGeometry(2.0, 0), 0x3d6e2c, mat4(0, 3.3, 0, 0, 0, 0, 1.1, 0.85, 1.1)]];
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 1.9, y = 2.6 + (i % 4) * 0.4;
    parts.push([new THREE.SphereGeometry(0.16, 4, 3), fruit, mat4(Math.cos(a) * r * 0.95, y, Math.sin(a) * r * 0.95)]);
  }
  return [[mergeColored(parts), M.vc]];
}

function bambooGeos() {
  const parts = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.1, r = 0.4 + (i % 3) * 0.2;
    parts.push([new THREE.CylinderGeometry(0.05, 0.07, 9, 4), 0x9aa04a, mat4(Math.cos(a) * r, 4.3, Math.sin(a) * r, Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18)]);
  }
  for (let i = 0; i < 6; i++) parts.push([new THREE.IcosahedronGeometry(1.3, 0), 0x5e8a34, mat4(Math.cos(i) * 1.3, 6.5 + (i % 3) * 1.2, Math.sin(i) * 1.3, 0, 0, 0, 1, 1.4, 1)]);
  return [[mergeColored(parts), M.vc]];
}

function shrubGeos() {
  return [[mergeColored([[new THREE.IcosahedronGeometry(1, 1), 0x46772f, mat4(0, 0.7, 0, 0, 0, 0, 1.3, 0.8, 1.2)],
    [new THREE.IcosahedronGeometry(0.8, 1), 0x3a6a2a, mat4(0.7, 0.6, 0.3)]]), M.vc]];
}

function fernGeos() { const f = assets.models.fern; return [[f.geometry, f.material]]; }

const BUILDERS = { palm: palmGeos, nipa: nipaGeos, banana: bananaGeos, mangrove: mangroveGeos, bamboo: bambooGeos, shrub: shrubGeos, fern: fernGeos,
  mango: () => fruitTreeGeos(0xe9c23a), pomelo: () => fruitTreeGeos(0x9acb4a), rambutan: () => fruitTreeGeos(0xc8283a) };
const cache = {};
function geos(kind) { return cache[kind] || (cache[kind] = BUILDERS[kind]()); }

// Collect instances by chunk, then build InstancedMeshes per chunk.
export class Forest {
  constructor(scene) { this.scene = scene; this.buckets = new Map(); }
  add(kind, x, z, y, scale = 1, rot = Math.random() * Math.PI * 2, tilt = 0) {
    const key = kind + ':' + Math.floor(x / 700) + ':' + Math.floor(z / 700);
    if (!this.buckets.has(key)) this.buckets.set(key, { kind, items: [] });
    this.buckets.get(key).items.push([x, y, z, scale, rot, tilt]);
  }
  build() {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const { kind, items } of this.buckets.values()) {
      const grp = new THREE.Group();
      let cx = 0, cz = 0; for (const it of items) { cx += it[0]; cz += it[2]; } cx /= items.length; cz /= items.length;
      grp.position.set(cx, 0, cz);
      for (const [geo, mat] of geos(kind)) {
        const im = new THREE.InstancedMesh(geo, mat, items.length);
        items.forEach(([x, y, z, sc, r, tilt], i) => {
          e.set(tilt * Math.cos(r), r, tilt * Math.sin(r)); q.setFromEuler(e);
          m4.compose(v.set(x - cx, y, z - cz), q, s.set(sc, sc, sc)); im.setMatrixAt(i, m4);
        });
        if (kind === 'fern') useModel('fern', im);
        im.castShadow = false; im.receiveShadow = false;
        im.computeBoundingSphere();
        grp.add(im);
      }
      this.scene.add(grp);
      cull(grp, 1350);
    }
  }
}

// Scatter palms, orchards and bamboo along both banks; density by region.
export function scatterVegetation(forest, mix) {
  const r = rng(7);
  for (let s = 0; s < route.L * 0.99; s += 5 / Q.veg) {
    const f = s / route.L;
    const m = mix(f);
    for (const side of [-1, 1]) {
      if (r() > m.density) continue;
      const d = 3 + Math.pow(r(), 1.7) * 110;
      const p = bankPoint(s + (r() - 0.5) * 4, side, d);
      if (inZone(p.x, p.z)) continue;
      const smp = sample(p.x, p.z);
      if (smp.h < 0.4 || smp.paddy > 0.35 || smp.mount > 0.2) continue;
      const k = r();
      let kind = 'palm';
      if (k < m.banana) kind = 'banana';
      else if (k < m.banana + m.fruit) kind = ['mango', 'pomelo', 'rambutan'][Math.floor(r() * 3)];
      else if (k < m.banana + m.fruit + m.bamboo) kind = 'bamboo';
      else if (k < m.banana + m.fruit + m.bamboo + 0.08) kind = 'shrub';
      const sc = kind === 'palm' ? 0.75 + r() * 0.5 : 0.8 + r() * 0.5;
      forest.add(kind, p.x, p.z, smp.h - 0.1, sc, r() * Math.PI * 2, kind === 'palm' ? (r() - 0.5) * 0.25 : 0);
      if (d < 14 && r() < 0.3) {
        const q = bankPoint(s + (r() - 0.5) * 8, side, 1 + r() * 4);
        const sq = sample(q.x, q.z);
        if (sq.h > 0.1 && !inZone(q.x, q.z)) forest.add('fern', q.x, q.z, sq.h - 0.05, 1.2 + r() * 1.2);
      }
    }
    // Nipa palm (dừa nước) fringes the water in the lower delta.
    if (f > 0.68 && f < 0.97 && r() < 0.5) {
      const side = r() < 0.5 ? -1 : 1;
      const p = bankPoint(s, side, -3 - r() * 6);
      if (!inZone(p.x, p.z)) forest.add('nipa', p.x, p.z, -0.3, 0.8 + r() * 0.5);
    }
  }
  // Inland groves and clusters around farmhouses (far from the river).
  for (let i = 0; i < 1200 * Q.veg; i++) {
    const s = r() * route.L * 0.95, side = r() < 0.5 ? -1 : 1, d = 120 + r() * 900;
    const p = bankPoint(s, side, d);
    const smp = sample(p.x, p.z);
    if (smp.h < 0.4 || smp.paddy > 0.3 || smp.mount > 0.3 || inZone(p.x, p.z)) continue;
    for (let j = 0; j < 8; j++) {
      const x = p.x + (r() - 0.5) * 50, z = p.z + (r() - 0.5) * 50;
      forest.add(r() < 0.75 ? 'palm' : 'shrub', x, z, sample(x, z).h - 0.1, 0.7 + r() * 0.6);
    }
  }
}

// Mangroves on the estuary shallows and islands.
export function scatterMangroves(forest) {
  const r = rng(11);
  for (let i = 0; i < 2600 * Q.veg; i++) {
    const s = route.L * (0.86 + r() * 0.13), side = r() < 0.5 ? -1 : 1;
    const hw = halfWidth(s / route.L);
    const p = bankPoint(s, side, -hw * 0.15 + r() * 500);
    const smp = sample(p.x, p.z);
    if (smp.h > -1.6 && smp.h < 1.2 && !inZone(p.x, p.z)) forest.add('mangrove', p.x, p.z, Math.max(-1.2, smp.h - 0.2), 0.8 + r() * 0.6);
  }
}

// Water hyacinth (lục bình) rafts drifting downstream.
export function hyacinth(scene) {
  const leaf = [];
  for (let i = 0; i < 6; i++) leaf.push([new THREE.SphereGeometry(0.3, 5, 3), 0x3f7a26, mat4(Math.cos(i) * 0.4, 0.12, Math.sin(i) * 0.4, 0, 0, 0, 1, 0.35, 1)]);
  leaf.push([new THREE.SphereGeometry(0.09, 4, 3), 0xb08ae8, mat4(0.1, 0.38, 0, 0, 0, 0, 1, 1.6, 1)]);
  const geo = mergeColored(leaf);
  const N = Math.round(420 * Q.veg);
  const im = new THREE.InstancedMesh(geo, M.vc, N);
  im.frustumCulled = false;
  const r = rng(5);
  const items = Array.from({ length: N }, () => ({ s: r() * route.L * 0.93, lat: (r() - 0.5) * 1.6, sc: 0.6 + r() * 0.7, rot: r() * 6, sp: 0.6 + r() * 0.6 }));
  // clumps travel in rafts: offset some to neighbours
  for (let i = 1; i < N; i++) if (r() < 0.6) { items[i].s = items[i - 1].s + (r() - 0.5) * 6; items[i].lat = items[i - 1].lat + (r() - 0.5) * 0.04; }
  scene.add(im);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let acc = 0;
  onTick((t, dt) => {
    acc += dt; if (acc < 0.1) return; const step = acc; acc = 0;
    for (let i = 0; i < N; i++) {
      const it = items[i];
      it.s += it.sp * step; if (it.s > route.L * 0.93) it.s = 0;
      const fr = frame(it.s), hw = halfWidth(it.s / route.L);
      e.set(0, it.rot + t * 0.02, 0); q.setFromEuler(e);
      m4.compose(v.set(fr.x + fr.rx * it.lat * hw, 0.02, fr.z + fr.rz * it.lat * hw), q, sc.setScalar(it.sc));
      im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
  });
}
