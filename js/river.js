// River route, terrain heightfield and water surface.
// World axes: +x = east, +z = south, +y = up. One unit is roughly one metre,
// but distances along the river are compressed: the real route is ~250 km.
import * as THREE from 'three';
import { Q } from './quality.js';

const DIR = new THREE.Vector2(0.5, 0.866).normalize();   // overall flow: south-south-east
const PERP = new THREE.Vector2(-DIR.y, DIR.x);
const SAMPLES = 3000;

export const route = { L: 0, X: null, Z: null, TX: null, TZ: null };

// Features that shape the terrain; stops add to these before buildTerrain().
export const features = { islands: [], mountains: [], canals: [], villages: [] };

export function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- deterministic noise ----------
function hash2(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y) {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.2, y * 2.1 - 1.3) * 0.3 + vnoise(x * 4.3 - 2.7, y * 4.3 + 7.1) * 0.15;
}

// Seeded random for reproducible scattering.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- route ----------
export function buildRoute() {
  const pts = [];
  const N = 27, step = 360;
  for (let i = 0; i < N; i++) {
    const u = i * step;
    // Meander fades out over the last points so the estuary runs straight to sea.
    const fade = 1 - smoothstep(N - 5, N - 1, i);
    const m = (250 * Math.sin(i * 0.85 + 0.3) + 130 * Math.sin(i * 0.31 + 1.7)) * fade;
    pts.push(new THREE.Vector3(DIR.x * u + PERP.x * m, 0, DIR.y * u + PERP.y * m));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const sp = curve.getSpacedPoints(SAMPLES);
  route.L = curve.getLength();
  route.X = new Float32Array(SAMPLES + 1);
  route.Z = new Float32Array(SAMPLES + 1);
  route.TX = new Float32Array(SAMPLES + 1);
  route.TZ = new Float32Array(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i++) { route.X[i] = sp[i].x; route.Z[i] = sp[i].z; }
  for (let i = 0; i <= SAMPLES; i++) {
    const a = Math.max(0, i - 2), b = Math.min(SAMPLES, i + 2);
    let tx = route.X[b] - route.X[a], tz = route.Z[b] - route.Z[a];
    const l = Math.hypot(tx, tz) || 1;
    route.TX[i] = tx / l; route.TZ[i] = tz / l;
  }
  return route;
}

// Position and orientation at distance s along the route.
// right = (-tz, tx) is the right bank when looking downstream.
export function frame(s) {
  const f = Math.min(SAMPLES, Math.max(0, (s / route.L) * SAMPLES));
  const i = Math.min(SAMPLES - 1, Math.floor(f)), t = f - i;
  const x = lerp(route.X[i], route.X[i + 1], t), z = lerp(route.Z[i], route.Z[i + 1], t);
  let tx = lerp(route.TX[i], route.TX[i + 1], t), tz = lerp(route.TZ[i], route.TZ[i + 1], t);
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  // Beyond the ends, continue in a straight line.
  let ex = 0, ez = 0;
  if (s < 0) { ex = tx * s; ez = tz * s; }
  if (s > route.L) { ex = tx * (s - route.L); ez = tz * (s - route.L); }
  return { x: x + ex, z: z + ez, tx, tz, rx: -tz, rz: tx, yaw: Math.atan2(tx, tz) };
}

export function halfWidth(f) {
  let hw = 62 + 34 * f + 9 * Math.sin(f * 37) + 5 * Math.sin(f * 91 + 1);
  hw += 330 * smoothstep(0.885, 0.975, f);   // estuary
  return hw;
}

// Point at lateral offset `lat` (positive = right bank) at distance s.
export function pointAt(s, lat) {
  const fr = frame(s);
  return { x: fr.x + fr.rx * lat, z: fr.z + fr.rz * lat, yaw: fr.yaw, fr };
}

// Point on a bank: side +1 right, -1 left; d = distance inland from the water line.
export function bankPoint(s, side, d) {
  const hw = halfWidth(s / route.L);
  const p = pointAt(s, side * (hw + d));
  // Yaw that makes local +z face the river (toward the centre line).
  p.faceRiver = Math.atan2(-p.fr.rx * side, -p.fr.rz * side);
  return p;
}

// Nearest route sample to (x,z): returns { s, lat (signed), along }.
const COARSE = 25;
export function nearest(x, z) {
  const X = route.X, Z = route.Z;
  let best = 1e18, bi = 0;
  for (let i = 0; i <= SAMPLES; i += COARSE) {
    const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; }
  }
  const a = Math.max(0, bi - COARSE - 2), b = Math.min(SAMPLES, bi + COARSE + 2);
  for (let i = a; i <= b; i++) {
    const dx = X[i] - x, dz = Z[i] - z, d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; }
  }
  const dx = x - X[bi], dz = z - Z[bi];
  const tx = route.TX[bi], tz = route.TZ[bi];
  let along = dx * tx + dz * tz;
  const lat = dx * -tz + dz * tx;
  let s = (bi / SAMPLES) * route.L;
  if ((bi === 0 && along < 0) || (bi === SAMPLES && along > 0)) s += along; else along = 0;
  return { s, lat };
}

// ---------- terrain height ----------
function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}

export function sample(x, z) {
  const q = nearest(x, z);
  const f = q.s / route.L;
  const hw = halfWidth(Math.min(1, Math.max(0, f)));
  const d = Math.abs(q.lat) - hw;
  const n = fbm(x * 0.004, z * 0.004);
  let h;
  // Continuous across the waterline so the shore does not staircase on the grid.
  const land = 0.5 * n * smoothstep(0, 30, d) + 0.6 * smoothstep(250, 900, d) * n;
  if (d < 0) h = 0.45 - 3.2 * smoothstep(0, 16, -d) - 6 * smoothstep(0, hw * 0.6, -d);
  else h = 0.45 + 1.35 * smoothstep(0, 28, d) + land;

  let mount = 0;
  for (const m of features.mountains) {
    const r2 = ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r);
    if (r2 < 9) {
      const k = Math.exp(-r2) * (1 + 0.25 * fbm(x * 0.02, z * 0.02));
      h += m.h * k; mount = Math.max(mount, k);
    }
  }
  for (const c of features.canals) {
    const dc = segDist(x, z, c.ax, c.az, c.bx, c.bz);
    if (dc < c.w) h = Math.min(h, lerp(-2.0, h, smoothstep(c.w * 0.5, c.w, dc)));
  }
  const sink = smoothstep(0.95, 0.992, f);
  if (sink > 0) h = lerp(h, -4.2 + n * 1.2, sink);
  for (const isl of features.islands) {
    const a = (q.s - isl.s) / isl.len, b = (q.lat - isl.lat) / isl.w;
    const e = a * a + b * b + 0.15 * fbm(x * 0.01, z * 0.01);
    if (e < 1.3) h = Math.max(h, lerp(-2.5, 1.5 + 0.4 * n, smoothstep(1.15, 0.75, e)));
  }

  let village = 0;
  for (const v of features.villages) {
    const ds = Math.abs(q.s - v.s);
    if (ds < v.r) village = Math.max(village, 1 - smoothstep(v.r * 0.6, v.r, ds));
  }
  const mud = 1 - smoothstep(0.25, 1.3, h);
  const sand = sink * (1 - mount);
  const paddyNoise = fbm(x * 0.0021 + 11, z * 0.0021 - 4);
  const paddy = smoothstep(70, 140, d) * smoothstep(-0.25, 0.05, paddyNoise) * (1 - sink) *
    (1 - smoothstep(0.05, 0.25, mount)) * (1 - village * smoothstep(400, 250, d)) * (1 - mud);
  return { h, f, d, lat: q.lat, s: q.s, mud, sand, paddy, mount };
}

export function heightAt(x, z) { return sample(x, z).h; }

// ---------- terrain mesh ----------
export function buildTerrain(material) {
  let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
  for (let i = 0; i <= SAMPLES; i += 10) {
    const u = route.X[i] * DIR.x + route.Z[i] * DIR.y, v = route.X[i] * PERP.x + route.Z[i] * PERP.y;
    umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v);
  }
  umin -= 700; umax += 900; vmin -= Q.terrainPad; vmax += Q.terrainPad;
  const cell = Q.terrainCell;
  const nu = Math.ceil((umax - umin) / cell) + 1, nv = Math.ceil((vmax - vmin) / cell) + 1;
  const H = new Float32Array(nu * nv), MIX = new Float32Array(nu * nv * 3);
  const PX = new Float32Array(nu * nv), PZ = new Float32Array(nu * nv);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const u = umin + i * cell, v = vmin + j * cell;
      const x = DIR.x * u + PERP.x * v, z = DIR.y * u + PERP.y * v;
      const k = i * nv + j, r = sample(x, z);
      PX[k] = x; PZ[k] = z; H[k] = r.h;
      MIX[k * 3] = r.mud; MIX[k * 3 + 1] = r.sand; MIX[k * 3 + 2] = r.paddy;
    }
  }
  const group = new THREE.Group();
  const chunk = 48;
  for (let i0 = 0; i0 < nu - 1; i0 += chunk) {
    const i1 = Math.min(nu - 1, i0 + chunk);
    const cu = i1 - i0 + 1;
    const pos = new Float32Array(cu * nv * 3), nor = new Float32Array(cu * nv * 3), mix = new Float32Array(cu * nv * 3);
    for (let i = i0; i <= i1; i++) {
      for (let j = 0; j < nv; j++) {
        const k = i * nv + j, o = ((i - i0) * nv + j) * 3;
        pos[o] = PX[k]; pos[o + 1] = H[k]; pos[o + 2] = PZ[k];
        const hl = H[Math.max(0, i - 1) * nv + j], hr = H[Math.min(nu - 1, i + 1) * nv + j];
        const hd = H[i * nv + Math.max(0, j - 1)], hu = H[i * nv + Math.min(nv - 1, j + 1)];
        const gu = (hr - hl) / (2 * cell), gv = (hu - hd) / (2 * cell);
        // gradient in world xz
        const gx = gu * DIR.x + gv * PERP.x, gz = gu * DIR.y + gv * PERP.y;
        const l = Math.hypot(gx, 1, gz);
        nor[o] = -gx / l; nor[o + 1] = 1 / l; nor[o + 2] = -gz / l;
        mix[o] = MIX[k * 3]; mix[o + 1] = MIX[k * 3 + 1]; mix[o + 2] = MIX[k * 3 + 2];
      }
    }
    const idx = [];
    for (let i = 0; i < cu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const a = i * nv + j, b = (i + 1) * nv + j, c = a + 1, d = b + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aMix', new THREE.BufferAttribute(mix, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

// Terrain material: grass, mud and sand textures blended by aMix, with a
// procedural rice-paddy pattern of dikes and varied crop stages.
export function terrainMaterial(tex) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tGrass = { value: tex.grass };
    sh.uniforms.tMud = { value: tex.mud };
    sh.uniforms.tSand = { value: tex.sand };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMix;\nvarying vec3 vMix;\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix = aMix;\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tGrass; uniform sampler2D tMud; uniform sampler2D tSand;
varying vec3 vMix; varying vec3 vWP;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <map_fragment>', `
vec2 wp = vWP.xz;
vec3 cg = mix(vec3(0.20, 0.36, 0.09), texture2D(tGrass, wp * 0.045).rgb * vec3(0.7, 0.95, 0.5), 0.45);
vec3 cg2 = texture2D(tGrass, wp * 0.007).rgb;
cg *= 0.75 + 0.5 * cg2.g;
vec3 cm = texture2D(tMud, wp * 0.06).rgb * vec3(1.05, 0.95, 0.85);
vec3 cs = texture2D(tSand, wp * 0.05).rgb;
// rice paddies: rotated grid of fields, each at its own crop stage
vec2 pw = mat2(0.94, -0.34, 0.34, 0.94) * wp;
vec2 cellSz = vec2(46.0, 30.0);
vec2 cell = floor(pw / cellSz);
float r = h21(cell);
vec3 young = vec3(0.42, 0.66, 0.16), green = vec3(0.24, 0.48, 0.10), ripe = vec3(0.78, 0.66, 0.24), flooded = vec3(0.36, 0.40, 0.38);
vec3 pad = r < 0.15 ? flooded : (r < 0.55 ? green : (r < 0.82 ? young : ripe));
float rows = 0.9 + 0.1 * sin(pw.x * 3.0);
pad *= rows * (0.8 + 0.4 * cg2.g);
vec2 fp = fract(pw / cellSz) * cellSz;
float edge = min(min(fp.x, cellSz.x - fp.x), min(fp.y, cellSz.y - fp.y));
float dike = 1.0 - smoothstep(0.6, 1.4, edge);
pad = mix(pad, vec3(0.40, 0.34, 0.20), dike);
vec3 col = mix(cg, pad, vMix.z);
col = mix(col, cs, vMix.y);
col = mix(col, cm, vMix.x);
diffuseColor.rgb *= col;`);
  };
  return mat;
}

// ---------- water ----------
export function buildWater() {
  const mid = frame(route.L * 0.5);
  const end = frame(route.L * 0.975);
  const geo = new THREE.PlaneGeometry(26000, 26000, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 1, 1) },
    uSky: { value: new THREE.Color(0.5, 0.65, 0.85) },
    uHorizon: { value: new THREE.Color(0.8, 0.82, 0.85) },
    uSilt: { value: new THREE.Color(0.30, 0.235, 0.14) },
    uSea: { value: new THREE.Color(0.10, 0.27, 0.30) },
    uMouth: { value: new THREE.Vector2(end.x, end.z) },
    uFlow: { value: new THREE.Vector2(end.tx, end.tz) },
  }]);
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `
varying vec3 vW;
#include <fog_pars_vertex>
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: `
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSky; uniform vec3 uHorizon;
uniform vec3 uSilt; uniform vec3 uSea; uniform vec2 uMouth; uniform vec2 uFlow;
varying vec3 vW;
#include <fog_pars_fragment>
void wave(vec2 p, vec2 d, float f, float a, float sp, inout vec2 g){
  float ph = dot(d, p) * f + uTime * sp;
  g += d * (a * f * cos(ph));
}
void main(){
  vec2 p = vW.xz;
  float dist = length(cameraPosition - vW);
  float att = 1.0 / (1.0 + dist * 0.012);
  vec2 g = vec2(0.0);
  wave(p, normalize(vec2(0.8, 0.6)), 0.21, 0.05, 1.3, g);
  wave(p, normalize(vec2(-0.5, 0.86)), 0.33, 0.04, 1.7, g);
  wave(p, normalize(vec2(0.2, -0.98)), 0.57, 0.05, 2.3, g);
  wave(p, normalize(vec2(-0.9, -0.3)), 0.91, 0.03, 2.9, g);
  wave(p, normalize(vec2(0.6, -0.8)), 1.7, 0.015, 3.7, g);
  wave(p, normalize(vec2(-0.3, 0.95)), 2.9, 0.008, 4.6, g);
  g *= att;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - vW);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 R = reflect(-V, n);
  vec3 sky = mix(uHorizon, uSky, clamp(R.y * 2.5, 0.0, 1.0));
  float seaK = smoothstep(-300.0, 1200.0, dot(p - uMouth, uFlow));
  vec3 base = mix(uSilt, uSea, seaK);
  float lit = 0.55 + 0.45 * max(dot(n, uSunDir), 0.0);
  vec3 col = base * lit * (0.45 + 0.55 * uSunColor);
  col = mix(col, sky, fres * 0.85);
  float spec = pow(max(dot(R, uSunDir), 0.0), 220.0) * 4.0 + pow(max(dot(R, uSunDir), 0.0), 18.0) * 0.12;
  col += uSunColor * spec * smoothstep(-0.05, 0.1, uSunDir.y);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(mid.x, 0, mid.z);
  mesh.frustumCulled = false;
  return mesh;
}
