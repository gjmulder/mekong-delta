// Ambient life along the whole river: houses, traffic, fishermen, farmers, birds.
import { THREE, cull, clearZone, inZone, bob, onTick, at } from './kit.js';
import { route, frame, halfWidth, bankPoint, pointAt, sample, rng, features } from '../river.js';
import { stiltHouse, liftNet, monkeyBridge } from './houses.js';
import { sampan, marketBoat, barge, canopyBoat, coconutBoat } from './boats.js';
import { person, buffalo, duckFlock, egrets } from './people.js';
import { Q } from '../quality.js';

// Side canals carved into the terrain (call before buildTerrain).
export function planCanals(stopFractions) {
  const r = rng(21), list = [];
  for (let s = 400; s < route.L * 0.86; s += 300 + r() * 350) {
    if (stopFractions.some((f) => Math.abs(f * route.L - s) < 260)) continue;
    const side = r() < 0.5 ? -1 : 1, fr = frame(s), hw = halfWidth(s / route.L);
    const ang = (r() - 0.5) * 0.8, len = 300 + r() * 500, w = 9 + r() * 5;
    const dx = fr.rx * side, dz = fr.rz * side;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ux = dx * ca - dz * sa, uz = dx * sa + dz * ca;
    const ax = fr.x + dx * (hw - 10), az = fr.z + dz * (hw - 10);
    const c = { ax, az, bx: ax + ux * len, bz: az + uz * len, w, s, side, ux, uz };
    features.canals.push(c); list.push(c);
  }
  return list;
}

export function populate(scene, canals, stopFractions) {
  const r = rng(33);
  const nearStop = (s, m = 220) => stopFractions.some((f) => Math.abs(f * route.L - s) < m);

  // Monkey bridges and boats in the side canals.
  for (const c of canals) {
    const k = 40 + r() * 60;
    const x = c.ax + c.ux * k, z = c.az + c.uz * k;
    const mb = monkeyBridge(c.w * 2.2);
    mb.position.set(x, 0, z); mb.rotation.y = Math.atan2(-c.ux, -c.uz);
    scene.add(cull(mb, 1200)); clearZone(x, z, c.w + 4);
    if (r() < 0.7) {
      const b = sampan({ anim: 'paddle' });
      b.position.set(c.ax + c.ux * (k + 30), 0, c.az + c.uz * (k + 30)); b.rotation.y = Math.atan2(c.ux, c.uz);
      scene.add(cull(b, 1200)); bob(b, 0.05, 1.2, 0.02);
    }
  }

  // Clusters of stilt houses along both banks.
  for (let s = 120; s < route.L * 0.9; s += 90 + r() * 160) {
    if (nearStop(s)) continue;
    const side = r() < 0.5 ? -1 : 1, n = 1 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const si = s + i * (16 + r() * 8);
      const p = bankPoint(si, side, -1.5);
      if (inZone(p.x, p.z)) continue;
      const h = stiltHouse({ deck: 2.2 + r() * 0.8 });
      h.position.set(p.x, 0, p.z); h.rotation.y = p.faceRiver + (r() - 0.5) * 0.15;
      scene.add(cull(h, 1400));
      clearZone(p.x, p.z, 11);
    }
    if (r() < 0.35) {
      const p = bankPoint(s + 60, side, -0.5);
      if (!inZone(p.x, p.z)) { const ln = liftNet(); ln.position.set(p.x, 0, p.z); ln.rotation.y = p.faceRiver; scene.add(cull(ln, 1000)); clearZone(p.x, p.z, 8); }
    }
  }

  // Fishermen casting nets from small boats.
  for (let s = 200; s < route.L * 0.93; s += 250 + r() * 300) {
    const hw = halfWidth(s / route.L), lat = (r() < 0.5 ? -1 : 1) * hw * (0.55 + r() * 0.3);
    const p = pointAt(s, lat);
    const b = sampan({ anim: 'cast', len: 5 });
    b.position.set(p.x, 0, p.z); b.rotation.y = p.yaw + r() * 6;
    scene.add(cull(b, 1200)); bob(b);
  }

  // Farmers, buffalo, ducks and egrets in the rice fields.
  for (let i = 0; i < Q.fields; i++) {
    const s = r() * route.L * 0.9, side = r() < 0.5 ? -1 : 1, d = 140 + r() * 380;
    const p = bankPoint(s, side, d);
    const sm = sample(p.x, p.z);
    if (sm.paddy < 0.6 || inZone(p.x, p.z)) continue;
    const g = new THREE.Group(); g.position.set(p.x, sm.h, p.z);
    const kind = r();
    if (kind < 0.35) {
      g.add(at(buffalo(), 0, 0, 0, r() * 6));
      g.add(at(person({ anim: 'idle', hat: 'nonla', scarf: true }), 2, 0, 1.5));
    } else if (kind < 0.6) {
      g.add(duckFlock(40, 10));
      g.add(at(person({ anim: 'idle', hat: 'nonla' }), 14, 0, 0));
    } else {
      for (let j = 0; j < 4 + Math.floor(r() * 4); j++) g.add(at(person({ pose: 'squat', anim: 'work', hat: 'nonla' }), (r() - 0.5) * 20, 0, (r() - 0.5) * 12, r() * 6));
    }
    if (r() < 0.6) g.add(egrets(5 + Math.floor(r() * 5), 160));
    scene.add(cull(g, 1300));
  }
}

// Boats travelling up and down the river.
export function traffic(scene) {
  const r = rng(44), boats = [];
  const kinds = [() => sampan({}), () => sampan({ roof: true }), () => barge(['sand', 'rice', 'sand'][Math.floor(r() * 3)]), () => marketBoat({}), () => canopyBoat(5), () => coconutBoat()];
  for (let i = 0; i < Q.traffic; i++) {
    const k = Math.floor(r() * kinds.length);
    const b = kinds[k]();
    const dir = r() < 0.5 ? 1 : -1;
    b.userData.trip = { s: r() * route.L * 0.92, dir, lat: dir * (0.25 + r() * 0.4), sp: k === 2 ? 4 : 2.5 + r() * 3 };
    scene.add(b); boats.push(b);
    bob(b, k === 2 ? 0.03 : 0.07, 1, 0.015);
  }
  onTick((t, dt) => {
    for (const b of boats) {
      const tr = b.userData.trip;
      tr.s += tr.sp * tr.dir * dt;
      if (tr.s > route.L * 0.93) tr.s = 50; if (tr.s < 40) tr.s = route.L * 0.92;
      const fr = frame(tr.s), hw = halfWidth(tr.s / route.L);
      let lat = tr.lat * hw;
      for (const is of features.islands) {
        if (Math.abs(tr.s - is.s) < is.len * 1.3 && Math.abs(lat - is.lat) < is.w * 1.3) lat = is.lat + Math.sign(lat - is.lat || 1) * is.w * 1.4;
      }
      b.position.x = fr.x + fr.rx * lat; b.position.z = fr.z + fr.rz * lat;
      b.rotation.y = fr.yaw + (tr.dir < 0 ? Math.PI : 0);
    }
  });
  return boats;
}
