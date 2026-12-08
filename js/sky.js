// Sky, sun, fog and light, driven by a time-of-day "mood" that the stops set.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { lerp } from './river.js';

export function createAtmosphere(scene, renderer, isMobile) {
  const sky = new Sky();
  sky.scale.setScalar(20000);
  scene.add(sky);
  const su = sky.material.uniforms;
  su.turbidity.value = 9;
  su.rayleigh.value = 2.2;
  su.mieCoefficient.value = 0.006;
  su.mieDirectionalG.value = 0.86;

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = !isMobile;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 1; sc.far = 900;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6b5a3a, 0.9);
  scene.add(hemi);

  scene.fog = new THREE.FogExp2(0xcfd8dc, 0.0011);

  const sunDir = new THREE.Vector3();
  const tmp = new THREE.Color();

  // Image-based lighting rendered from the sky itself, refreshed as the sun moves.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky(); envSky.material = sky.material; envScene.add(envSky);
  let envRT = null, envElev = -99, envAz = -999;
  function refreshEnv(mood) {
    if (Math.abs(mood.elev - envElev) < (isMobile ? 6 : 3) && Math.abs(mood.az - envAz) < (isMobile ? 12 : 6)) return;
    envElev = mood.elev; envAz = mood.az;
    const rt = pmrem.fromScene(envScene, 0, 0.1, 100);
    if (envRT) envRT.dispose();
    envRT = rt; scene.environment = rt.texture;
  }

  // mood: { elev (deg), az (compass deg, 90 = east), haze (fog density multiplier) }
  function apply(mood, water, focus) {
    const phi = THREE.MathUtils.degToRad(90 - mood.elev);
    const theta = THREE.MathUtils.degToRad(180 - mood.az);
    sunDir.setFromSphericalCoords(1, phi, theta);
    su.sunPosition.value.copy(sunDir);

    const e = THREE.MathUtils.clamp(mood.elev / 40, 0, 1);       // 0 = horizon, 1 = high
    const warm = new THREE.Color(1.0, 0.56, 0.3), white = new THREE.Color(1.0, 0.95, 0.86);
    const sunCol = tmp.copy(warm).lerp(white, Math.pow(e, 0.6));
    sun.color.copy(sunCol);
    sun.intensity = lerp(1.2, 3.2, Math.pow(e, 0.5));
    hemi.intensity = lerp(0.55, 1.0, e);
    hemi.color.setRGB(lerp(0.95, 0.72, e), lerp(0.75, 0.84, e), lerp(0.65, 1.0, e));

    const horizon = new THREE.Color(lerp(0.93, 0.80, e), lerp(0.74, 0.85, e), lerp(0.62, 0.88, e));
    scene.fog.color.copy(horizon);
    scene.fog.density = 0.0008 * mood.haze;
    renderer.toneMappingExposure = lerp(0.55, 0.5, e);
    scene.environmentIntensity = lerp(0.25, 0.5, e);
    refreshEnv(mood);

    sun.position.set(focus.x + sunDir.x * 400, sunDir.y * 400, focus.z + sunDir.z * 400);
    sun.target.position.set(focus.x, 0, focus.z);

    if (water) {
      const wu = water.material.uniforms;
      wu.uSunDir.value.copy(sunDir);
      wu.uSunColor.value.copy(sunCol);
      wu.uHorizon.value.copy(horizon);
      wu.uSky.value.setRGB(lerp(0.55, 0.36, e), lerp(0.6, 0.55, e), lerp(0.75, 0.82, e));
    }
  }

  return { sky, sun, hemi, apply, sunDir };
}

export function mixMood(a, b, t) {
  // Interpolate azimuth the short way round.
  let da = ((b.az - a.az + 540) % 360) - 180;
  return { elev: lerp(a.elev, b.elev, t), az: a.az + da * t, haze: lerp(a.haze, b.haze, t) };
}
