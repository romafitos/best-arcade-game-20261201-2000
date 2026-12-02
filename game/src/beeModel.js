// POLLEN PANIC — Bee Rush. The hero: a chunky low-poly bumblebee with
// flapping wings, big eyes and a pollen basket. Built once, posed per frame.
import * as THREE from 'three';
import { COLORS } from './config.js';
import { part, toon } from './meshKit.js';

export function buildBee() {
  const bee = new THREE.Group();
  const body = part(new THREE.SphereGeometry(0.9, 18, 12), COLORS.bee, { rim: 0.14 });
  body.scale.set(1, 0.85, 1.25);
  bee.add(body);

  for (const z of [-0.15, 0.45]) {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.26, 18), toon(COLORS.beeStripe));
    stripe.rotation.x = Math.PI / 2;
    stripe.position.z = z;
    stripe.scale.set(1, 1, 0.86);
    body.add(stripe);
  }

  const head = part(new THREE.SphereGeometry(0.62, 16, 12), COLORS.beeStripe, { rim: 0.1 });
  head.position.set(0, 0.12, -1.25);
  bee.add(head);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), toon(0xffffff));
    eye.position.set(0.26 * side, 0.22, -0.42);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(0x111111));
    pupil.position.set(0.02 * side, 0.02, -0.16);
    eye.add(pupil);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), toon(COLORS.beeStripe));
    antenna.position.set(0.22 * side, 0.7, -0.15);
    antenna.rotation.set(-0.5, 0, 0.35 * side);
    head.add(antenna);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), toon(COLORS.bee));
    tip.position.y = 0.38;
    antenna.add(tip);
  }

  const stinger = part(new THREE.ConeGeometry(0.18, 0.55, 8), COLORS.beeStripe, { rim: 0.06 });
  stinger.rotation.x = Math.PI / 2;
  stinger.position.z = 1.3;
  bee.add(stinger);

  const wingMaterial = new THREE.MeshToonMaterial({ color: COLORS.wing, transparent: true, opacity: 0.88 });
  const wings = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(0.35 * side, 0.68, -0.25);
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), wingMaterial);
    wing.scale.set(1, 0.08, 0.55);
    wing.position.x = 0.7 * side;
    hinge.add(wing);
    bee.add(hinge);
    wings.push({ hinge, side });
  }

  bee.userData.wings = wings;
  bee.scale.setScalar(1.35);
  return bee;
}

export function poseBee(bee, time, heading, hurtFlash) {
  bee.rotation.y = heading;
  bee.position.y = 1.6 + Math.sin(time * 6) * 0.18;
  for (const { hinge, side } of bee.userData.wings) {
    hinge.rotation.z = side * (0.35 + Math.sin(time * 48) * 0.55);
  }
  bee.visible = !hurtFlash || Math.floor(time * 14) % 2 === 0;
}
