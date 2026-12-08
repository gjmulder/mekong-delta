// People and animals, built from primitives.
import { THREE, M, onTick, mergeColored, mat4, at, cyl } from './kit.js';

const SKIN = [0xc58b5c, 0xb07a4e, 0xd19a6c, 0x9e6c44];
export const SHIRTS = [0x1b1b1f, 0x3b2a20, 0xe9e4d8, 0x8fb4d4, 0x6a3e2e, 0xc86b7f, 0x2f4a6b, 0x7c8b52, 0xd9b44a];

// opts: shirt, pants, hat ('nonla' | 'bucket' | 'none'), scarf, pose ('stand' | 'sit' | 'squat'),
// anim ('idle' | 'row' | 'cast' | 'work' | 'play' | 'wave' | 'none'), aodai (colour of a long tunic)
export function person(o = {}) {
  const r = Math.random;
  const shirt = o.shirt ?? SHIRTS[Math.floor(r() * SHIRTS.length)];
  const pants = o.pants ?? (r() < 0.75 ? 0x141416 : 0x3a3530);
  const skin = SKIN[Math.floor(r() * SKIN.length)];
  const pose = o.pose || 'stand';
  const hip = pose === 'stand' ? 0.82 : pose === 'squat' ? 0.38 : 0.2;
  const parts = [];
  if (pose === 'stand') {
    for (const s of [-1, 1]) parts.push([new THREE.CylinderGeometry(0.085, 0.075, 0.82, 7), pants, mat4(s * 0.09, 0.41, 0)]);
  } else if (pose === 'squat') {
    for (const s of [-1, 1]) {
      parts.push([new THREE.CylinderGeometry(0.085, 0.08, 0.45, 7), pants, mat4(s * 0.11, 0.42, 0.18, -1.2)]);
      parts.push([new THREE.CylinderGeometry(0.075, 0.07, 0.4, 7), pants, mat4(s * 0.11, 0.2, 0.36)]);
    }
  } else {
    for (const s of [-1, 1]) parts.push([new THREE.CylinderGeometry(0.085, 0.075, 0.6, 7), pants, mat4(s * 0.1, 0.12, 0.28, Math.PI / 2)]);
  }
  if (o.aodai) {
    parts.push([new THREE.CylinderGeometry(0.15, 0.27, 1.1, 10, 1, true), o.aodai, mat4(0, hip + 0.02, 0)]);
    parts.push([new THREE.CylinderGeometry(0.15, 0.19, 0.55, 10), o.aodai, mat4(0, hip + 0.28, 0)]);
  } else {
    parts.push([new THREE.CylinderGeometry(0.16, 0.2, 0.58, 10), shirt, mat4(0, hip + 0.28, 0)]);
  }
  parts.push([new THREE.CylinderGeometry(0.05, 0.06, 0.08, 6), skin, mat4(0, hip + 0.6, 0)]);
  parts.push([new THREE.SphereGeometry(0.105, 12, 9), skin, mat4(0, hip + 0.72, 0.005)]);
  parts.push([new THREE.SphereGeometry(0.104, 10, 8), 0x0c0b0a, mat4(0, hip + 0.745, -0.025)]);
  const body = new THREE.Mesh(mergeColored(parts), M.vc);
  body.castShadow = true;
  const g = new THREE.Group();
  const torso = new THREE.Group();
  g.add(torso); torso.add(body);

  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.21, hip + 0.52, 0);
    const ag = mergeColored([
      [new THREE.CylinderGeometry(0.05, 0.045, 0.56, 6), o.aodai ?? shirt, mat4(0, -0.28, 0)],
      [new THREE.SphereGeometry(0.045, 6, 5), skin, mat4(0, -0.58, 0)],
    ]);
    const arm = new THREE.Mesh(ag, M.vc); arm.castShadow = true;
    pivot.add(arm); pivot.rotation.z = s * 0.12;
    torso.add(pivot); arms.push(pivot);
  }
  if (o.scarf) {
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 5, 12), M.khanran);
    sc.rotation.x = Math.PI / 2; sc.position.y = hip + 0.6; torso.add(sc);
  }
  const hat = o.hat ?? (r() < 0.7 ? 'nonla' : 'none');
  if (hat === 'nonla') {
    // Nón lá: the conical leaf hat.
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.21, 20, 1, true), M.straw);
    h.position.y = hip + 0.9; h.castShadow = true; torso.add(h);
  } else if (hat === 'bucket') {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.12, 12), M.straw);
    h.position.y = hip + 0.84; torso.add(h);
  }
  g.userData = { arms, torso, hip };
  animatePerson(g, o.anim || 'idle', o.speed || 1);
  return g;
}

function animatePerson(g, kind, speed) {
  const [L, R] = g.userData.arms, torso = g.userData.torso, ph = Math.random() * 10;
  if (kind === 'none') return;
  onTick((t) => {
    const k = t * speed + ph;
    switch (kind) {
      case 'row': { // chèo đứng: standing, pushing crossed oars forward
        const s = Math.sin(k * 1.7);
        L.rotation.x = R.rotation.x = -1.1 + s * 0.45;
        torso.rotation.x = 0.12 + s * 0.12;
        break;
      }
      case 'paddle': {
        const s = Math.sin(k * 2.2);
        L.rotation.x = -0.8 + s * 0.5; R.rotation.x = -0.8 - s * 0.5;
        torso.rotation.x = 0.2 + s * 0.08;
        break;
      }
      case 'cast': { // throwing a cast net (chài) every few seconds
        const c = (k * 0.35) % 1;
        const a = c < 0.3 ? -c / 0.3 * 2.4 : c < 0.4 ? -2.4 + (c - 0.3) / 0.1 * 2.6 : 0.2 - (c - 0.4) * 0.3;
        R.rotation.x = a; L.rotation.x = a * 0.6;
        torso.rotation.y = Math.sin(c * Math.PI * 2) * 0.3;
        break;
      }
      case 'work': {
        L.rotation.x = -0.9 + Math.sin(k * 3) * 0.4; R.rotation.x = -0.9 + Math.sin(k * 3 + 1.5) * 0.4;
        torso.rotation.x = 0.25;
        break;
      }
      case 'play': {
        L.rotation.x = -1.0 + Math.sin(k * 4) * 0.08; R.rotation.x = -0.7 + Math.sin(k * 6) * 0.15;
        torso.rotation.z = Math.sin(k * 0.8) * 0.04;
        break;
      }
      case 'wave': {
        R.rotation.x = -2.6; R.rotation.z = 0.3 + Math.sin(k * 5) * 0.3;
        break;
      }
      default:
        L.rotation.x = Math.sin(k * 0.7) * 0.06; R.rotation.x = -Math.sin(k * 0.7) * 0.06;
        torso.rotation.y = Math.sin(k * 0.3) * 0.15;
    }
  }, g);
}

// Water buffalo (trâu): the plough animal of the delta.
export function buffalo() {
  const c = 0x3b3a3c, parts = [
    [new THREE.CapsuleGeometry(0.55, 1.3, 6, 10), c, mat4(0, 1.15, 0, Math.PI / 2)],
    [new THREE.BoxGeometry(0.42, 0.45, 0.6), c, mat4(0, 1.25, 1.25, 0.4)],
    [new THREE.BoxGeometry(0.3, 0.25, 0.3), 0x2a2a2a, mat4(0, 1.05, 1.5, 0.4)],
  ];
  for (const [x, z] of [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]]) parts.push([new THREE.CylinderGeometry(0.11, 0.09, 0.85, 6), c, mat4(x, 0.42, z)]);
  for (const s of [-1, 1]) parts.push([new THREE.TorusGeometry(0.32, 0.05, 5, 10, Math.PI * 0.8), 0xcfc4ad, mat4(s * 0.32, 1.55, 1.15, 0, 0, s > 0 ? 0 : Math.PI)]);
  const m = new THREE.Mesh(mergeColored(parts), M.vc); m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  const ph = Math.random() * 10;
  onTick((t) => { m.rotation.x = Math.sin(t * 0.5 + ph) * 0.02; }, g);
  return g;
}

// A flock of ducks paddling in a loop; delta farmers herd ducks by boat through harvested fields.
export function duckFlock(n = 40, radius = 12) {
  const geo = mergeColored([
    [new THREE.SphereGeometry(0.22, 8, 6), 0xf3f1ea, mat4(0, 0.12, 0, 0, 0, 0, 1, 0.75, 1.4)],
    [new THREE.SphereGeometry(0.12, 8, 6), 0xf3f1ea, mat4(0, 0.33, 0.24)],
    [new THREE.ConeGeometry(0.05, 0.14, 5), 0xe39a2a, mat4(0, 0.31, 0.38, Math.PI / 2)],
  ]);
  const inst = new THREE.InstancedMesh(geo, M.vc, n);
  const seeds = Array.from({ length: n }, () => [Math.random() * Math.PI * 2, Math.random() * 0.5 + 0.75, (Math.random() - 0.5) * 4]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  const g = new THREE.Group(); g.add(inst);
  onTick((t) => {
    for (let i = 0; i < n; i++) {
      const [a0, rr, off] = seeds[i];
      const a = a0 * 0.15 + t * 0.12;
      const R = radius * rr;
      v.set(Math.cos(a) * R + off, 0, Math.sin(a) * R * 0.6 + Math.sin(a0) * 3);
      e.set(0, -a, 0); q.setFromEuler(e);
      m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, g);
  return g;
}

// White egrets (cò) flying low over the fields: the bird of Vietnamese lullabies.
export function egrets(n = 6, span = 120) {
  const g = new THREE.Group();
  const wingGeo = new THREE.PlaneGeometry(0.9, 0.3).rotateX(-Math.PI / 2).translate(0.45, 0, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf7f7f4, side: THREE.DoubleSide });
  const birds = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 6), mat); body.rotation.x = Math.PI / 2; b.add(body);
    const wl = new THREE.Mesh(wingGeo, mat), wr = new THREE.Mesh(wingGeo, mat); wr.rotation.y = Math.PI;
    b.add(wl, wr);
    b.userData = { wl, wr, ph: Math.random() * 6, off: new THREE.Vector3((Math.random() - 0.5) * 10, Math.random() * 4, (Math.random() - 0.5) * 10) };
    g.add(b); birds.push(b);
  }
  onTick((t) => {
    for (const b of birds) {
      const { wl, wr, ph, off } = b.userData;
      const k = ((t * 0.02 + ph * 0.1) % 1);
      b.position.set(off.x + (k - 0.5) * span, 18 + off.y + Math.sin(t + ph) * 1.5, off.z);
      b.rotation.y = Math.PI / 2;
      const f = Math.sin(t * 5 + ph) * 0.6;
      wl.rotation.z = f; wr.rotation.z = f;
    }
  }, g);
  return g;
}
export { at, cyl };
