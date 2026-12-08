// Shared building kit: materials, geometry helpers, canvas textures,
// the animation registry and distance culling.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q } from '../quality.js';

export { THREE, mergeGeometries };

// ---------- registries ----------
const animators = [];
export function onTick(fn, obj = null) { animators.push({ fn, obj }); }
export function tickAll(t, dt) {
  for (const a of animators) if (!a.obj || shown(a.obj)) a.fn(t, dt);
}
function shown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

const cullables = [];
// Hide objects beyond `r` metres from the camera. Objects must sit at the scene root.
export function cull(obj, r = 1700) { r *= Q.cull; cullables.push({ obj, r2: r * r }); return obj; }
export function cullAll(cam) {
  for (const c of cullables) {
    const p = c.obj.position;
    const d = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2;
    c.obj.visible = d < c.r2;
  }
}

// Areas where scattered vegetation and filler houses must not go.
export const zones = [];
export function clearZone(x, z, r) { zones.push({ x, z, r2: r * r }); }
export function inZone(x, z) { for (const q of zones) if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.r2) return true; return false; }

// ---------- materials ----------
export const M = {};
const paintCache = new Map();
export function initMaterials(tex) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  M.planks = std({ map: tex.planks });
  M.planksPaint = std({ map: tex.planks, vertexColors: true, side: THREE.DoubleSide });
  M.bamboo = std({ map: tex.bamboo });
  M.thatch = std({ map: tex.thatch, side: THREE.DoubleSide });
  M.tiles = std({ map: tex.tiles, side: THREE.DoubleSide });
  M.tilesGreen = std({ map: tex.tiles, color: 0x5fae6a, side: THREE.DoubleSide, roughness: 0.5 });
  M.plaster = std({ map: tex.plaster });
  M.plasterYellow = std({ map: tex.plaster, color: 0xf2cf6a });
  M.plasterWhite = std({ map: tex.plaster, color: 0xf4f1ea });
  M.brick = std({ map: tex.brick });
  M.vc = std({ vertexColors: true, roughness: 0.8 });
  M.vcDouble = std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  M.straw = std({ color: 0xe6d29a, roughness: 0.9, side: THREE.DoubleSide });
  M.bambooPole = std({ color: 0xb59a5a, roughness: 0.7 });
  M.dark = std({ color: 0x222222 });
  M.tin = std({ color: 0x8d8f8a, metalness: 0.5, roughness: 0.55, side: THREE.DoubleSide });
  M.rust = std({ color: 0x7a4a32, metalness: 0.3, roughness: 0.7, side: THREE.DoubleSide });
  M.concrete = std({ color: 0xb8b5ac, roughness: 0.9 });
  M.steel = std({ color: 0xdfe3e6, metalness: 0.6, roughness: 0.4 });
  M.net = std({ color: 0x2a2a2a, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  M.cloth = std({ color: 0x0d0d10, roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide });
  M.leaf = std({ color: 0x3f7a2a, roughness: 0.8 });
  M.trunk = std({ color: 0x7d6a55, roughness: 0.95 });
  M.smoke = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.35, depthWrite: false });
  M.glow = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  M.ghost = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0x6a4a10, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
}
export function paint(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!paintCache.has(key)) paintCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
  return paintCache.get(key);
}

// ---------- geometry helpers ----------
// Box whose texture repeats every `ts` metres instead of stretching per face.
export function boxGeo(w, h, d, ts = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * dims[f][0] / ts, uv.getY(i) * dims[f][1] / ts);
  }
  return g;
}
export function box(w, h, d, mat, ts = 1) { const m = new THREE.Mesh(boxGeo(w, h, d, ts), mat); m.castShadow = m.receiveShadow = true; return m; }
export function cyl(rt, rb, h, mat, seg = 8, open = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat); m.castShadow = true; return m;
}
export function at(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }

// Paint a geometry with one vertex colour so several parts merge into one mesh.
export function colored(geo, color) {
  const c = new THREE.Color(color), n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
export function mergeColored(parts) {
  // parts: [geometry, color, matrix?]
  let geos = parts.map(([g, c, m]) => { if (m) g.applyMatrix4(m); return colored(g, c); });
  // Icosahedra are non-indexed; mergeGeometries needs all or none indexed.
  if (geos.some((g) => !g.index)) geos = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = mergeGeometries(geos);
  if (!out) throw new Error('mergeColored: incompatible geometries');
  return out;
}
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}

// Gable roof: two sloping slabs meeting at a ridge along local x.
export function gableRoof(w, d, rise, mat, over = 0.5, ts = 2) {
  const g = new THREE.Group();
  const half = d / 2 + over, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(boxGeo(w + over * 2, 0.12, slope, ts), mat);
    p.position.set(0, rise / 2, s * half / 2);
    p.rotation.x = s * ang;
    p.castShadow = p.receiveShadow = true;
    g.add(p);
  }
  return g;
}
// Hip roof (four sloping faces).
export function hipRoof(w, d, rise, mat) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true);
  g.rotateY(Math.PI / 4);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.5, uv.getY(i) * d / 3);
  const m = new THREE.Mesh(g, mat);
  m.scale.set(w, rise, d);
  m.position.y = rise / 2;
  m.castShadow = true;
  return m;
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const T = {};
export function initTextures() {
  // Palm frond: a rachis with leaflets, alpha-tested.
  T.frond = canvasTex(64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#6b7a2a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    for (let y = 6; y < h - 4; y += 5) {
      const len = (w / 2 - 2) * Math.sin(Math.PI * (0.15 + 0.85 * y / h)) ;
      const shade = 70 + Math.floor(Math.random() * 40);
      g.strokeStyle = `rgb(${shade - 20},${shade + 60},${30})`; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - len, y + 10); g.stroke();
      g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + len, y + 10); g.stroke();
    }
  });
  T.banana = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#5c9a2e';
    g.beginPath(); g.moveTo(w / 2, 0);
    g.quadraticCurveTo(w + 4, h * 0.4, w / 2, h); g.quadraticCurveTo(-4, h * 0.4, w / 2, 0); g.fill();
    g.strokeStyle = 'rgba(30,60,10,0.5)';
    for (let y = 10; y < h; y += 9) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(4, y + 14); g.moveTo(w / 2, y); g.lineTo(w - 4, y + 14); g.stroke(); }
    g.fillStyle = '#9ab060'; g.fillRect(w / 2 - 1.5, 0, 3, h);
  });
  // Vietnamese flag: red field, yellow five-pointed star.
  T.flag = canvasTex(96, 64, (g, w, h) => {
    g.fillStyle = '#da251d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcd00'; g.beginPath();
    const cx = w / 2, cy = h / 2, R = h * 0.3, r = R * 0.382;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.fill();
  });
  // Khăn rằn: the black-and-white checked scarf of the south.
  T.khanran = canvasTex(32, 32, (g, w, h) => {
    g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#111'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) g.fillRect(i * 8, j * 8, 8, 8);
  });
  T.khanran.magFilter = THREE.NearestFilter;
  T.nipa = canvasTex(32, 256, (g, w, h) => {
    g.fillStyle = '#8a9a40'; g.fillRect(w / 2 - 1, 0, 2, h);
    for (let y = 4; y < h; y += 4) {
      const len = (w / 2 - 1) * (0.5 + 0.5 * Math.sin(Math.PI * y / h));
      g.strokeStyle = `rgb(${50 + (y % 20)},${110 + (y % 30)},40)`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - len, y + 3); g.moveTo(w / 2, y); g.lineTo(w / 2 + len, y + 3); g.stroke();
    }
  });
  M.frond = new THREE.MeshStandardMaterial({ map: T.frond, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  M.bananaLeaf = new THREE.MeshStandardMaterial({ map: T.banana, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 });
  M.nipa = new THREE.MeshStandardMaterial({ map: T.nipa, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  M.flag = new THREE.MeshStandardMaterial({ map: T.flag, side: THREE.DoubleSide, roughness: 0.7 });
  M.khanran = new THREE.MeshStandardMaterial({ map: T.khanran, roughness: 0.9 });
}

// A painted signboard with Vietnamese text (diacritics need a full Unicode font).
export function signTexture(lines, opts = {}) {
  const { bg = '#1d4f91', fg = '#ffffff', w = 512, h = 128, font = 'bold 54px "Be Vietnam Pro", "Noto Sans", Arial, sans-serif' } = opts;
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((ln, i) => {
      g.font = i === 0 ? font : font.replace(/\d+px/, (m) => Math.round(parseInt(m) * 0.6) + 'px');
      g.fillText(ln, w / 2, h * (i + 0.5) / n + (n > 1 ? (i === 0 ? 4 : -4) : 0));
    });
  });
}
export function sign(lines, width = 6, opts = {}) {
  const tex = signTexture(lines, opts);
  const asp = (opts.h || 128) / (opts.w || 512);
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(width, width * asp), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide }));
  board.position.y = (opts.postH ?? 2.2) + width * asp / 2;
  g.add(board);
  if ((opts.postH ?? 2.2) > 0) for (const s of [-1, 1]) g.add(at(cyl(0.08, 0.08, (opts.postH ?? 2.2) + width * asp, M.dark, 6), s * width * 0.42, ((opts.postH ?? 2.2) + width * asp) / 2, -0.05));
  return g;
}

// Smoke puffs rising from a point (kiln chimneys, noodle boats, incense).
export function smoke(parent, x, y, z, { n = 8, size = 1.2, rise = 12, spread = 2, opacity = 0.35 } = {}) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mat = M.smoke.clone(); mat.opacity = opacity;
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const p = new THREE.Mesh(geo, mat); p.userData.phase = i / n; parent.add(p); puffs.push(p);
  }
  onTick((t) => {
    for (const p of puffs) {
      const k = (t * 0.08 + p.userData.phase) % 1;
      p.position.set(x + Math.sin(k * 6 + p.userData.phase * 9) * spread * k, y + k * rise, z + k * spread * 0.8);
      p.scale.setScalar(size * (0.4 + k * 1.6));
    }
    mat.opacity = opacity;
  }, parent);
  return puffs;
}

// Gentle bobbing on the water.
export function bob(obj, amp = 0.08, speed = 1, roll = 0.02) {
  const p = Math.random() * 10, y0 = obj.position.y, rx = obj.rotation.x, rz = obj.rotation.z;
  onTick((t) => {
    obj.position.y = y0 + Math.sin(t * speed + p) * amp;
    obj.rotation.z = rz + Math.sin(t * speed * 0.8 + p) * roll;
    obj.rotation.x = rx + Math.sin(t * speed * 0.6 + p * 2) * roll * 0.5;
  }, obj);
}
