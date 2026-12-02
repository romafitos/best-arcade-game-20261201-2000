// POLLEN PANIC — Bee Rush. The sunny meadow diorama: renderer, camera,
// lights, grass, hedges, trees and the beehive in the middle. Static set
// dressing only; everything that moves lives in its own module.
import * as THREE from 'three';
import { ARENA, COLORS } from './config.js';
import { part, toon } from './meshKit.js';
import { createRandom } from './seededRandom.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(1280, 720, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(42, 1280 / 720, 0.5, 200);
  camera.position.set(0, 33, 25);
  camera.lookAt(0, 0, 1.2);
  camera.updateMatrixWorld(true);
  return camera;
}

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6aa84f, 1.35));
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
  sun.position.set(-14, 30, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 80 });
  scene.add(sun);
}

function addGround(scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), toon(COLORS.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const random = createRandom(7);
  for (let i = 0; i < 70; i++) {
    const tuft = new THREE.Mesh(new THREE.CircleGeometry(random.range(0.8, 2.2), 7), toon(COLORS.grassDark));
    tuft.rotation.x = -Math.PI / 2;
    tuft.position.set(random.range(-30, 30), 0.02, random.range(-22, 20));
    tuft.receiveShadow = true;
    scene.add(tuft);
  }
  const path = new THREE.Mesh(new THREE.RingGeometry(ARENA.hiveRadius + 0.2, ARENA.hiveRadius + 1.4, 40), toon(COLORS.path));
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.04;
  path.receiveShadow = true;
  scene.add(path);
}

function addHedges(scene) {
  const random = createRandom(11);
  const w = ARENA.halfWidth + 2.6;
  const d = ARENA.halfDepth + 2.4;
  const place = (x, z) => {
    const bush = part(new THREE.IcosahedronGeometry(random.range(1.2, 1.9), 0), random.pick([0x3f9a2c, 0x4caf35, 0x37892a]), { rim: 0.1 });
    bush.position.set(x, 0.9, z);
    bush.receiveShadow = true;
    scene.add(bush);
  };
  for (let x = -w; x <= w; x += 2.4) { place(x, -d); place(x, d + 1.5); }
  for (let z = -d; z <= d; z += 2.4) { place(-w - 0.6, z); place(w + 0.6, z); }
  for (const [x, z] of [[-24, -14], [24, -15], [-25, 10], [25, 11]]) {
    const trunk = part(new THREE.CylinderGeometry(0.5, 0.7, 3, 8), 0x8a5a2b, { rim: 0.08 });
    trunk.position.set(x, 1.5, z);
    scene.add(trunk);
    const crown = part(new THREE.IcosahedronGeometry(3, 0), 0x2f8f3a, { rim: 0.12 });
    crown.position.set(x, 4.6, z);
    scene.add(crown);
  }
}

export function buildHive() {
  const hive = new THREE.Group();
  const rings = [[2.0, 0.0], [2.2, 0.75], [2.1, 1.5], [1.8, 2.25], [1.35, 2.95], [0.75, 3.5]];
  rings.forEach(([radius, y], i) => {
    const ring = part(new THREE.TorusGeometry(radius, 0.42, 8, 22), i % 2 ? COLORS.hive : 0xffc845, { rim: 0.1 });
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y + 0.4;
    hive.add(ring);
  });
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), toon(0x3a2108));
  door.position.set(0, 0.9, 2.45);
  hive.add(door);
  const sign = part(new THREE.BoxGeometry(2.6, 0.9, 0.15), 0xfff3c4, { rim: 0.06 });
  sign.position.set(0, 4.4, 0.6);
  hive.add(sign);
  return hive;
}

export function buildMeadow(scene) {
  scene.background = new THREE.Color(COLORS.sky);
  addLights(scene);
  addGround(scene);
  addHedges(scene);
  const hive = buildHive();
  scene.add(hive);
  const bankRing = new THREE.Mesh(
    new THREE.RingGeometry(ARENA.hiveRadius + 0.9, ARENA.hiveRadius + 1.3, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
  );
  bankRing.rotation.x = -Math.PI / 2;
  bankRing.position.y = 0.08;
  scene.add(bankRing);
  return { hive, bankRing };
}
