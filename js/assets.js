// Streams the CC0 assets (see CREDITS.md) without blocking the start.
// Textures begin as a flat average colour and sharpen when their JPEG arrives.
// Models begin as simple procedural stand-ins and are swapped when loaded.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { assets, modelUsers } from './state.js';

// Average colours measured from the files, used until each image has loaded.
const TEXTURES = {
  grass: ['assets/textures/leafy_grass.jpg', '#978359'],
  mud: ['assets/textures/brown_mud.jpg', '#5e564b'],
  sand: ['assets/textures/coast_sand_01.jpg', '#82725b'],
  planks: ['assets/textures/weathered_brown_planks.jpg', '#604b39'],
  thatch: ['assets/textures/thatch_roof_angled.jpg', '#545049'],
  bamboo: ['assets/textures/bamboo_wall.jpg', '#856b53'],
  tiles: ['assets/textures/clay_roof_tiles.jpg', '#59331c'],
  plaster: ['assets/textures/rough_plaster_brick.jpg', '#79694e'],
  brick: ['assets/textures/red_brick.jpg', '#8e6750'],
};
const MODELS = {
  fern: 'assets/models/fern_02/fern_02.gltf',
  vase: 'assets/models/ceramic_vase_01/ceramic_vase_01.gltf',
  bananas: 'assets/models/bananas/bananas.gltf',
};

function placeholder(color) {
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 4, 4);
  return c;
}

// Returns at once; images load in the background.
export function startTextures(renderer, onEach) {
  const loader = new THREE.ImageLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let done = 0;
  const total = Object.keys(TEXTURES).length;
  for (const [k, [url, color]] of Object.entries(TEXTURES)) {
    const t = new THREE.Texture(placeholder(color));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    assets.tex[k] = t;
    loader.load(url, (img) => { t.image = img; t.needsUpdate = true; onEach && onEach(++done / total); },
      undefined, () => { console.warn('Texture kept as flat colour:', url); onEach && onEach(++done / total); });
  }
  return assets.tex;
}

// Stand-ins normalised like the loaded models: height 1, base at y = 0.
function fallbackModel(name) {
  const shapes = {
    vase: () => new THREE.LatheGeometry([[0, 0], [0.3, 0.03], [0.42, 0.3], [0.38, 0.55], [0.22, 0.8], [0.2, 0.92], [0.26, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 12),
    bananas: () => new THREE.CapsuleGeometry(0.22, 0.55, 3, 6).translate(0, 0.5, 0),
    fern: () => new THREE.ConeGeometry(0.5, 1, 6, 1, true).translate(0, 0.5, 0),
  };
  const colors = { vase: 0x8a4a2a, bananas: 0xd8c040, fern: 0x3f6b2a };
  return { geometry: shapes[name](), material: new THREE.MeshStandardMaterial({ color: colors[name], roughness: 0.8, side: THREE.DoubleSide }) };
}
export function initModelStandIns() {
  for (const k of Object.keys(MODELS)) assets.models[k] = fallbackModel(k);
}

// Flatten a glTF scene into one geometry + material, height 1, on y = 0.
function flatten(gltf) {
  const geos = []; let material = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isMesh) {
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      geos.push(g);
      material = material || o.material;
    }
  });
  const geo = geos.length > 1 ? mergeGeometries(geos) : geos[0];
  geo.computeBoundingBox();
  const bb = geo.boundingBox, h = bb.max.y - bb.min.y || 1;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(1 / h, 1 / h, 1 / h);
  return { geometry: geo, material };
}

// Load models one after another (so they never compete with textures) and
// upgrade every mesh registered with useModel(). `skip` lists models to leave as stand-ins.
export async function streamModels(skip = []) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  for (const [k, url] of Object.entries(MODELS)) {
    if (skip.includes(k)) continue;
    try {
      const m = flatten(await loader.loadAsync(url));
      assets.models[k] = m;
      for (const mesh of modelUsers(k)) {
        mesh.geometry = m.geometry; mesh.material = m.material;
        if (mesh.isInstancedMesh) mesh.computeBoundingSphere();
      }
    } catch (e) { console.warn('Model kept as stand-in:', url, e); }
  }
}
