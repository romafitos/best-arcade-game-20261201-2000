// POLLEN PANIC — Bee Rush. Keyboard and mouse input, read in the same
// frame it happens: WASD or arrows fly the bee, or hold the mouse button
// and the bee flies toward the pointer. R restarts instantly from anywhere.
import * as THREE from 'three';

const KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class Input {
  constructor(canvas, camera) {
    this.down = new Set();
    this.pressed = new Set();
    this.pointer = null;
    this.camera = camera;
    this.canvas = canvas;
    addEventListener('keydown', (event) => {
      if (!this.down.has(event.code)) this.pressed.add(event.code);
      this.down.add(event.code);
      if (KEYS[event.code] || event.code === 'Space') event.preventDefault();
    });
    addEventListener('keyup', (event) => this.down.delete(event.code));
    addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', (event) => { this.pressed.add('Pointer'); this.aim(event); });
    canvas.addEventListener('pointermove', (event) => { if (event.buttons) this.aim(event); });
    addEventListener('pointerup', () => { this.pointer = null; });
  }

  aim(event) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.6), hit)) this.pointer = hit;
  }

  direction(bee) {
    let dx = 0;
    let dz = 0;
    for (const code of this.down) {
      if (KEYS[code]) { dx += KEYS[code][0]; dz += KEYS[code][1]; }
    }
    if (!dx && !dz && this.pointer) {
      dx = this.pointer.x - bee.x;
      dz = this.pointer.z - bee.z;
      if (Math.hypot(dx, dz) < 0.4) dx = dz = 0;
    }
    return { dx, dz };
  }

  // True once per key press.
  took(code) {
    const hit = this.pressed.has(code);
    this.pressed.delete(code);
    return hit;
  }

  endFrame() {
    this.pressed.clear();
  }
}
