// EMBERKEEPER — Penjaga Bara. Game loop and boot: parses ?shot= states,
// wires input to the world, drains the audio events, and draws every frame.
//
// ?shot=start|play|end&seed=N renders one frozen, seeded scene for the
// screenshots. Without it the game starts on its title screen.

import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { World } from './world.js';

// Headless smoke check: any uncaught error is reported through the page
// title so a screenshot run can prove the game booted cleanly.
window.addEventListener('error', (event) => {
  window.__emberError = String(event.message || event.error || 'error');
  document.title = `ERR:${window.__emberError}`;
});

function params() {
  return new URLSearchParams(window.location.search);
}

function boot() {
  const canvas = document.getElementById('game');
  const world = new World();
  const renderer = new Renderer(canvas);
  const input = new Input(canvas);
  const audio = new AudioEngine();
  const query = params();
  const shot = query.get('shot');
  const seed = query.get('seed') || '1';

  let paused = false;
  let runSeed = (Date.now() % 2147483647) >>> 0;

  if (shot === 'start' || shot === 'end' || shot === 'play') {
    world.setupShot(shot, `${shot}:${seed}`);
  } else {
    world.state = 'title';
  }

  function startFresh() {
    runSeed = (runSeed * 1103515245 + 12345) >>> 0;
    world.restart(runSeed);
    audio.ensure();
    paused = false;
  }

  function drainEvents() {
    for (const event of world.events) {
      if (event.type === 'ember') audio.ember(event.combo);
      else if (event.type === 'hit') audio.hit();
      else if (event.type === 'waveClear') audio.waveClear();
      else if (event.type === 'over') {
        audio.death();
        audio.gameOver();
      }
    }
    world.events.length = 0;
    // The danger drone follows the live multiplier.
    audio.setDanger(world.state === 'play' && world.multiplier === 3);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    // Instant restart, from anywhere.
    if (input.wasPressed('KeyR')) {
      startFresh();
    }
    if (input.wasPressed('KeyM')) {
      audio.toggleMute();
    }
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      if (world.state === 'play') paused = !paused;
    }
    // Start from the title screen: Space, Enter, or a click.
    if (world.state === 'title') {
      if (
        input.wasPressed('Space') ||
        input.wasPressed('Enter') ||
        input.pointer.down
      ) {
        startFresh();
      }
    }

    if (!paused && world.state === 'play') {
      world.step(dt, input.moveVector(), input.pointer);
      drainEvents();
    }
    // A frozen ?shot= scene renders at a fixed clock, so the same seed
    // always paints the same frame whatever the capture timing.
    renderer.draw(world, world.frozen ? 12.0 : now / 1000);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
