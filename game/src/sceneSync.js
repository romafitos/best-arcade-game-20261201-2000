// POLLEN PANIC — Bee Rush. Keeps the 3D diorama in step with the rules:
// flower meshes, the bee and its trailing pollen chain, the wasp pool,
// red aim lines for diving wasps and the glowing bank ring at the hive.
import * as THREE from 'three';
import { COLORS, POLLEN } from './config.js';
import { buildBee, poseBee } from './beeModel.js';
import { part, toon } from './meshKit.js';
import { buildDiver, buildHornet, buildQueen, buildScout, flapWasp } from './waspModels.js';

const PETAL_COLORS = [0xff5fa2, 0xffffff, 0x58b8ff, 0xff7a3d, 0xc58bff];
const BUILDERS = { scout: buildScout, diver: buildDiver, hornet: buildHornet, queen: buildQueen };
const RING_SIZE = { scout: 1.2, diver: 1.2, hornet: 2.2, queen: 3.4 };
const RING_COLOR = { scout: COLORS.scout, diver: COLORS.diver, hornet: COLORS.hornet, queen: 0xb026ff };

function buildFlower(index) {
  const flower = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 6), toon(0x2f8f2a));
  stem.position.y = 0.75;
  flower.add(stem);
  const petalColor = PETAL_COLORS[index % PETAL_COLORS.length];
  for (let i = 0; i < 6; i++) {
    const petal = part(new THREE.SphereGeometry(0.55, 10, 6), petalColor, { rim: 0.06 });
    const angle = (i / 6) * Math.PI * 2;
    petal.scale.set(1, 0.3, 0.6);
    petal.position.set(Math.cos(angle) * 0.7, 1.5, Math.sin(angle) * 0.7);
    petal.rotation.y = -angle;
    flower.add(petal);
  }
  const ball = part(new THREE.SphereGeometry(0.6, 14, 10), COLORS.pollen, { emissive: 0x6a4a00, rim: 0.08 });
  ball.position.y = 1.95;
  flower.add(ball);
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.45, 28), new THREE.MeshBasicMaterial({ color: COLORS.golden, transparent: true, opacity: 0.9 }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.1;
  flower.add(halo);
  flower.userData = { ball, halo };
  return flower;
}

function groundRing(color, inner, outer, opacity = 0.7) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  return ring;
}

export class SceneSync {
  constructor(scene, game, bankRing) {
    this.scene = scene;
    this.bankRing = bankRing;
    this.flowers = game.field.flowers.map((flower) => {
      const mesh = buildFlower(flower.index);
      mesh.position.set(flower.x, 0, flower.z);
      scene.add(mesh);
      return mesh;
    });
    this.bee = buildBee();
    scene.add(this.bee);
    this.beeShadow = groundRing(0xfff36b, 0.9, 1.35, 0.9);
    scene.add(this.beeShadow);
    this.trail = [];
    for (let i = 0; i < POLLEN.maxCarry; i++) {
      const ball = part(new THREE.SphereGeometry(0.62, 12, 10), COLORS.pollen, { emissive: 0x6a4a00, rim: 0.1 });
      scene.add(ball);
      this.trail.push(ball);
    }
    this.waspMeshes = { scout: [], diver: [], hornet: [], queen: [] };
    this.darts = [];
    this.aimLines = [];
  }

  waspMesh(kind, index) {
    const pool = this.waspMeshes[kind];
    while (pool.length <= index) {
      const mesh = BUILDERS[kind]();
      const size = RING_SIZE[kind];
      mesh.userData.ring = groundRing(RING_COLOR[kind], size, size + 0.45, 0.6);
      this.scene.add(mesh, mesh.userData.ring);
      pool.push(mesh);
    }
    return pool[index];
  }

  aimLine(index) {
    while (this.aimLines.length <= index) {
      const line = new THREE.Group();
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff1f3d, transparent: true, opacity: 0.75 }));
      strip.rotation.x = -Math.PI / 2;
      line.add(strip);
      line.userData.strip = strip;
      this.scene.add(line);
      this.aimLines.push(line);
    }
    return this.aimLines[index];
  }

  sync(game) {
    const t = game.time;
    game.field.flowers.forEach((flower, i) => {
      const { ball, halo } = this.flowers[i].userData;
      ball.visible = flower.ready;
      halo.visible = flower.ready && flower.golden;
      ball.material = toon(flower.golden ? COLORS.golden : COLORS.pollen, flower.golden ? 0x803000 : 0x6a4a00);
      ball.scale.setScalar(flower.golden ? 1.35 + Math.sin(t * 6) * 0.1 : 1);
    });

    const bee = game.bee;
    this.bee.position.set(bee.x, 0, bee.z);
    poseBee(this.bee, t, bee.heading, bee.invuln > 0);
    this.beeShadow.position.set(bee.x, 0.09, bee.z);

    this.trail.forEach((ball, i) => {
      const grain = game.carry[i];
      ball.visible = Boolean(grain) && game.mode !== 'title';
      if (!grain) return;
      const sample = game.path[Math.min(game.path.length - 1, Math.round((i + 1) * POLLEN.trailGap * 11))] || bee;
      ball.position.set(sample.x, 1.5 + Math.sin(t * 7 + i) * 0.15, sample.z);
      ball.material = toon(grain.golden ? COLORS.golden : COLORS.pollen, grain.golden ? 0x803000 : 0x6a4a00);
    });

    const used = { scout: 0, diver: 0, hornet: 0, queen: 0 };
    let aims = 0;
    for (const wasp of game.wasps) {
      const mesh = this.waspMesh(wasp.kind, used[wasp.kind]++);
      mesh.visible = true;
      const lift = wasp.kind === 'queen' ? 3.2 : wasp.kind === 'hornet' ? 2.2 : 1.5 + Math.sin(t * 5 + wasp.x) * 0.15;
      mesh.position.set(wasp.x, lift, wasp.z);
      mesh.rotation.y = wasp.heading + Math.PI;
      mesh.userData.ring.visible = true;
      mesh.userData.ring.position.set(wasp.x, 0.1, wasp.z);
      if (wasp.kind === 'queen') {
        const warn = wasp.warn ? 1.4 + Math.abs(Math.sin(t * 18)) * 0.5 : 1;
        mesh.userData.ring.scale.setScalar(warn);
        mesh.userData.ring.material.color.set(wasp.warn ? 0xff1f3d : 0xb026ff);
      }
      flapWasp(mesh, t + wasp.x);
      if (wasp.kind === 'diver' && (wasp.phase === 'aim' || wasp.phase === 'dash')) {
        const line = this.aimLine(aims++);
        const { strip } = line.userData;
        const length = 15;
        line.visible = true;
        line.position.set(wasp.x, 0.12, wasp.z);
        line.rotation.y = wasp.heading;
        strip.scale.set(0.6, length, 1);
        strip.position.z = length / 2;
        strip.material.opacity = wasp.phase === 'aim' ? 0.45 + 0.4 * Math.abs(Math.sin(t * 16)) : 0.9;
      }
    }
    for (const kind of Object.keys(this.waspMeshes)) {
      this.waspMeshes[kind].forEach((mesh, i) => {
        if (i >= used[kind]) mesh.visible = mesh.userData.ring.visible = false;
      });
    }
    this.aimLines.forEach((line, i) => { if (i >= aims) line.visible = false; });

    while (this.darts.length < game.darts.length) {
      const dart = part(new THREE.ConeGeometry(0.55, 2.1, 8).rotateX(Math.PI / 2), 0xff2e5a, { emissive: 0x550010, rim: 0.08 });
      this.scene.add(dart);
      this.darts.push(dart);
    }
    this.darts.forEach((mesh, i) => {
      const dart = game.darts[i];
      mesh.visible = Boolean(dart);
      if (!dart) return;
      mesh.position.set(dart.x, 1.5, dart.z);
      mesh.rotation.y = Math.atan2(dart.vx, dart.vz);
    });

    const carrying = game.carry.length > 0;
    this.bankRing.material.color.set(carrying ? 0xfff36b : 0xffffff);
    this.bankRing.material.opacity = carrying ? 0.65 + 0.35 * Math.sin(t * 8) : 0.55;
  }
}
