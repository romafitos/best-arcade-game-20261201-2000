// POLLEN PANIC — Bee Rush. The three wasp breeds, each with its own
// silhouette and colour so the nearest threat is readable at a glance:
// red scouts that chase, pink divers that aim then dash, purple hornets.
import * as THREE from 'three';
import { COLORS } from './config.js';
import { part, toon } from './meshKit.js';

function angryEyes(head, size) {
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2 * size, 10, 8), toon(0xfff35c, 0x554400));
    eye.position.set(0.22 * side * size, 0.12 * size, -0.4 * size);
    head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34 * size, 0.08 * size, 0.08 * size), toon(0x111111));
    brow.position.set(0.22 * side * size, 0.32 * size, -0.42 * size);
    brow.rotation.z = -0.5 * side;
    head.add(brow);
  }
}

function waspBody(color, size, stingerLength) {
  const wasp = new THREE.Group();
  const abdomen = part(new THREE.SphereGeometry(0.7 * size, 14, 10), color, { rim: 0.12 * size });
  abdomen.scale.set(0.8, 0.75, 1.35);
  abdomen.position.z = 0.55 * size;
  wasp.add(abdomen);
  for (const z of [0.1, 0.55, 1.0]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.6 * size, 0.6 * size, 0.16 * size, 14), toon(0x161010));
    band.rotation.x = Math.PI / 2;
    band.position.z = z * size;
    band.scale.set(0.92, 1, 0.92);
    wasp.add(band);
  }
  const head = part(new THREE.SphereGeometry(0.5 * size, 12, 10), 0x2a1414, { rim: 0.09 * size });
  head.position.z = -0.6 * size;
  angryEyes(head, size);
  wasp.add(head);
  const stinger = part(new THREE.ConeGeometry(0.16 * size, stingerLength * size, 8), 0xfafafa, { rim: 0.05 });
  stinger.rotation.x = Math.PI / 2;
  stinger.position.z = (1.45 + stingerLength / 2) * size;
  wasp.add(stinger);
  const wingMaterial = new THREE.MeshToonMaterial({ color: 0xdcecff, transparent: true, opacity: 0.8 });
  const wings = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(0.25 * side * size, 0.5 * size, -0.1 * size);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.6 * size, 10, 6), wingMaterial);
    wing.scale.set(1, 0.07, 0.45);
    wing.position.x = 0.55 * side * size;
    hinge.add(wing);
    wasp.add(hinge);
    wings.push({ hinge, side });
  }
  wasp.userData.wings = wings;
  return wasp;
}

export function buildScout() {
  const wasp = waspBody(COLORS.scout, 1.1, 0.5);
  wasp.scale.setScalar(1.2);
  return wasp;
}

export function buildDiver() {
  const wasp = waspBody(COLORS.diver, 1.0, 1.1);
  wasp.scale.setScalar(1.25);
  return wasp;
}

export function buildHornet() {
  const wasp = waspBody(COLORS.hornet, 1.7, 0.8);
  for (let i = 0; i < 5; i++) {
    const spike = part(new THREE.ConeGeometry(0.18, 0.6, 6), 0xffd21f, { rim: 0.05 });
    spike.position.set((i - 2) * 0.28, 1.0, -1.0);
    spike.rotation.z = (i - 2) * -0.25;
    wasp.add(spike);
  }
  wasp.scale.setScalar(1.3);
  return wasp;
}

export function buildQueen() {
  const queen = waspBody(0xb026ff, 2.2, 1.0);
  const crown = new THREE.Group();
  const band = part(new THREE.CylinderGeometry(0.75, 0.85, 0.4, 10), 0xffd21f, { rim: 0.06 });
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const point = part(new THREE.ConeGeometry(0.2, 0.6, 6), 0xffd21f, { rim: 0.05 });
    point.position.set(Math.cos(a) * 0.7, 0.45, Math.sin(a) * 0.7);
    crown.add(point);
  }
  crown.position.set(0, 1.25, -1.3);
  queen.add(crown);
  queen.scale.setScalar(1.25);
  return queen;
}

export function flapWasp(wasp, time, rate = 40) {
  for (const { hinge, side } of wasp.userData.wings) {
    hinge.rotation.z = side * (0.3 + Math.sin(time * rate) * 0.6);
  }
}
