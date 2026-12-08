// Cửu Long: a 3D journey down the Mekong through Vietnam.
import * as THREE from 'three';
import { startTextures, initModelStandIns, streamModels } from './assets.js';
import { Q } from './quality.js';
import { buildRoute, buildTerrain, terrainMaterial, buildWater, route, frame, halfWidth, lerp, smoothstep } from './river.js';
import { createAtmosphere, mixMood } from './sky.js';
import { initMaterials, initTextures, tickAll, cullAll, bob } from './world/kit.js';
import { STOPS, TIMELINE, planFeatures, buildStops, vegMix } from './stops.js';
import { planCanals, populate, traffic } from './world/life.js';
import { Forest, scatterVegetation, scatterMangroves, hyacinth } from './world/vegetation.js';
import { playerBoat } from './world/boats.js';
import { createUI, createAudio } from './ui.js';
import { createMinimap } from './minimap.js';
import { t } from './i18n.js';

const CREDITS = [
  'Brown Mud, Coast Sand 01, Red Brick, Rough Plaster Brick: Rob Tuytel',
  'Leafy Grass: Charlotte Baglioni',
  'Bamboo Wall, Clay Roof Tiles: Amal Kumar',
  'Thatch Roof Angled: Rob Tuytel, Dimitrios Savva',
  'Weathered Brown Planks: Dimitrios Savva, Rico Cilliers',
  'Ceramic Vase 01: James Ray Cock',
  'Bananas: Alexander Shulha',
  'Fern 02: Rob Tuytel, Rico Cilliers',
];

const isMobile = Q.lite;
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.antialias, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = Q.shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, Q.far);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const audio = createAudio();
const state = {
  s: 0, v: 0, cruising: false, speed: 1, dwellUntil: 0, lastStop: -1,
  yaw: 0, pitch: 0.18, lastLook: -10, jump: null, finaleShown: false, held: 0,
};
let stopS = [], water, atmo, boat, minimap, ui;

const ui0 = createUI({
  stops: STOPS, timeline: TIMELINE,
  onJump: (i) => jumpTo(i), onCruise: () => setCruise(!state.cruising),
  onSpeed: (k) => { state.speed = k; }, onSound: (on) => audio(on),
  onRestart: () => { jumpTo(0); setCruise(true); },
});
ui = ui0;
ui.credits(CREDITS);

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

const T0 = performance.now(), mark = (n) => { if (location.search.includes('debug')) console.log(n, Math.round(performance.now() - T0) + ' ms'); };
async function init() {
  mark('modules loaded');
  if (!renderer.getContext()) { ui.failed(t('noWebgl')); return; }
  // Nothing waits on the network from here: textures and models stream in and
  // replace flat-colour and procedural stand-ins as they arrive.
  ui.loading(0.05, t('ldRiver'));
  const tex = startTextures(renderer);
  initModelStandIns();
  // Give the Vietnamese webfont a moment, so painted signs get their diacritics;
  // system fonts are used if it is slow.
  await Promise.race([document.fonts.load('600 40px "Be Vietnam Pro"'), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
  initMaterials(tex); initTextures();
  ui.loading(0.15, t('ldRiver')); await nextFrame();
  mark('fonts+materials'); buildRoute();
  planFeatures();
  const fractions = STOPS.map((s) => s.f);
  const canals = planCanals(fractions);
  stopS = STOPS.map((s) => s.f * route.L);

  ui.loading(0.3, t('ldDelta')); await nextFrame();
  scene.add(buildTerrain(terrainMaterial(tex)));
  mark('terrain'); water = buildWater(); scene.add(water);
  atmo = createAtmosphere(scene, renderer, isMobile);

  ui.loading(0.6, t('ldVillages')); await nextFrame();
  buildStops(scene);
  populate(scene, canals, fractions);
  mark('stops+villages');

  ui.loading(0.8, t('ldPalms')); await nextFrame();
  const forest = new Forest(scene);
  scatterVegetation(forest, vegMix);
  scatterMangroves(forest);
  forest.build();
  hyacinth(scene);
  traffic(scene);
  mark('vegetation+traffic');

  boat = playerBoat(); scene.add(boat);
  minimap = createMinimap(document.getElementById('minimap'), STOPS, (i) => jumpTo(i));

  ui.loading(0.96, t('ldBoat')); await nextFrame();
  state.s = stopS[0] - 260;
  update(0.016, 0);
  renderer.compile(scene, camera);
  mark('compiled');
  ui.loading(1, t('ready'));
  ui.ready(() => { setCruise(true); });
  requestAnimationFrame(loop);
  streamModels(Q.skipModels);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---------- movement ----------
function setCruise(on) {
  state.cruising = on; state.dwellUntil = 0; ui.setCruising(on);
}
function currentIndex() {
  let k = -1; for (let i = 0; i < stopS.length; i++) if (state.s >= stopS[i] - 5) k = i; return k;
}
function jumpTo(i) {
  if (i === 'next') i = Math.min(STOPS.length - 1, currentIndex() + 1);
  if (i === 'prev') { const c = currentIndex(); i = Math.max(0, state.s - stopS[Math.max(0, c)] > 40 ? c : c - 1); }
  const target = stopS[i] - 100;
  const dist = Math.abs(target - state.s);
  state.dwellUntil = 0;
  if (dist < 900) state.jump = { from: state.s, to: target, t: 0, dur: 1.5 + dist / 400 };
  else {
    ui.fade(true);
    setTimeout(() => { state.s = target; state.lastStop = i - 1; state.jump = null; ui.fade(false); }, 650);
  }
}

// Lane and light at position s, interpolated between stops.
function between(s) {
  if (s <= stopS[0]) return [0, 0, 0];
  for (let i = 0; i < stopS.length - 1; i++) if (s < stopS[i + 1]) return [i, i + 1, smoothstep(0, 1, (s - stopS[i]) / (stopS[i + 1] - stopS[i]))];
  return [stopS.length - 1, stopS.length - 1, 0];
}

const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'BUTTON' && e.key === ' ') return;
  keys.add(e.key);
  if (e.key === ' ') { e.preventDefault(); setCruise(!state.cruising); }
  if (e.key === 'ArrowRight' || e.key === 'n') jumpTo('next');
  if (e.key === 'ArrowLeft' || e.key === 'p') jumpTo('prev');
  if (e.key === 'h' || e.key === 'H') ui.toggleUI(!ui.isUIShown());
});
addEventListener('keyup', (e) => keys.delete(e.key));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.held += e.deltaY * 0.5; state.dwellUntil = 0; }, { passive: false });
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  state.yaw -= (e.clientX - drag.x) * 0.005;
  state.pitch = Math.min(1.2, Math.max(-0.05, state.pitch + (e.clientY - drag.y) * 0.003));
  drag = { x: e.clientX, y: e.clientY }; state.lastLook = clock.elapsedTime;
});
canvas.addEventListener('pointerup', () => { drag = null; });

// ---------- per-frame ----------
const clock = new THREE.Clock();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpV = new THREE.Vector3();
let frameNo = 0, laneNow = 0;

function update(dt, t) {
  const L = route.L, endS = stopS[stopS.length - 1] + 120;
  // movement
  let v = 0;
  if (state.jump) {
    const j = state.jump; j.t += dt / j.dur;
    const k = smoothstep(0, 1, Math.min(1, j.t));
    state.s = lerp(j.from, j.to, k);
    if (j.t >= 1) { state.jump = null; state.lastStop = currentIndex() - 1; }
  } else {
    if (state.cruising && t > state.dwellUntil) v = 16 * state.speed;
    if (keys.has('ArrowUp') || keys.has('w')) v = 40;
    if (keys.has('ArrowDown') || keys.has('s')) v = -40;
    // ease into each stop when cruising
    const ci = currentIndex(), nextS = stopS[ci + 1];
    if (state.cruising && nextS !== undefined && v > 0) v *= 0.35 + 0.65 * smoothstep(20, 260, nextS - state.s);
    state.v = lerp(state.v, v, Math.min(1, dt * 1.5));
    state.s += state.v * dt + state.held * 0.15;
    state.held *= 0.85;
    // dwell at a stop
    const nowIdx = currentIndex();
    if (nowIdx > state.lastStop) {
      state.lastStop = nowIdx;
      if (state.cruising) state.dwellUntil = t + 14;
    }
  }
  state.s = Math.max(-200, Math.min(endS, state.s));
  if (state.s >= endS - 1 && !state.finaleShown) { state.finaleShown = true; setCruise(false); ui.showFinale(); }

  // boat on its lane
  const [a, b, k] = between(state.s);
  const lane = lerp(STOPS[a].lane, STOPS[b].lane, k);
  laneNow = lerp(laneNow, lane, Math.min(1, dt * 0.8)) || lane;
  const fr = frame(state.s), hw = halfWidth(state.s / L);
  const bx = fr.x + fr.rx * laneNow * hw, bz = fr.z + fr.rz * laneNow * hw;
  boat.position.set(bx, Math.sin(t * 1.3) * 0.06, bz);
  boat.rotation.y = fr.yaw;
  boat.rotation.z = Math.sin(t * 0.9) * 0.02;

  // light
  const mood = mixMood(STOPS[a].mood, STOPS[b].mood, k);
  atmo.apply(mood, water, boat.position);
  water.material.uniforms.uTime.value = t;

  // camera: orbit behind the boat; after a while without input, drift back.
  const atEnd = state.s > stopS[stopS.length - 1] - 20;
  if (t - state.lastLook > 5) {
    const ni = stopS.findIndex((x) => Math.abs(state.s - x) < 230);
    let targetYaw = ni >= 0 ? (STOPS[ni].look || 0) : 0;
    if (atEnd) { // turn toward the sunset over the delta
      const sd = atmo.sunDir; targetYaw = Math.atan2(sd.x, sd.z) - fr.yaw;
      targetYaw = Math.atan2(Math.sin(targetYaw), Math.cos(targetYaw));
    }
    state.yaw = lerp(state.yaw, targetYaw, Math.min(1, dt * 0.5));
    state.pitch = lerp(state.pitch, atEnd ? 0.08 : 0.18, Math.min(1, dt * 0.4));
  }
  const ang = fr.yaw + state.yaw, dist = 14;
  const dx = Math.sin(ang), dz = Math.cos(ang);
  const ch = 2.6 + Math.sin(state.pitch) * dist;
  camPos.set(bx - dx * dist * Math.cos(state.pitch), ch, bz - dz * dist * Math.cos(state.pitch));
  camLook.set(bx + dx * 24, 2.5, bz + dz * 24);
  if (dt > 0.2) camera.position.copy(camPos); else camera.position.lerp(camPos, Math.min(1, dt * 4));
  camera.lookAt(camLook);
  const dbg = window.__mekong && window.__mekong.cam;
  if (dbg) { camera.position.set(bx + dbg[0], dbg[1], bz + dbg[2]); camera.lookAt(bx + (dbg[3] || 0), 0, bz + (dbg[4] || 0)); }

  // UI
  const near = stopS.findIndex((x) => Math.abs(state.s - x) < 380);
  ui.showStop(near);
  const ci = currentIndex();
  if (near < 0) {
    const nx = STOPS[ci + 1];
    ui.setBetween(nx ? t('nextStop', nx.vi) : '');
  } else ui.setBetween('');
  ui.setVisited(ci);
  ui.setProgress(Math.max(0, state.s - stopS[0] + 260) / (endS - stopS[0] + 260));
  if (minimap) {
    const tt = ci < 0 ? 0 : ci + 1 < stopS.length ? (state.s - stopS[ci]) / (stopS[ci + 1] - stopS[ci]) : 0;
    minimap.update(ci, Math.max(0, Math.min(1, tt)), near);
  }
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, clock.getDelta()), t = clock.elapsedTime;
  update(dt, t);
  tickAll(t, dt);
  if (frameNo++ % 10 === 0) cullAll(camera.position);
  if (frameNo % 2 === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
}

// Debug hook for testing: window.__mekong.jump(i)
window.__mekong = { jump: (i) => jumpTo(i), state, renderer, scene };

init().catch((e) => {
  console.error(e);
  ui.failed(t('buildFail', e.message));
});
