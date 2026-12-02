// POLLEN PANIC — Bee Rush. Boot and game loop: builds the meadow, wires
// input to the rules, plays the sound events, draws every frame. With
// ?shot=NAME&seed=N it renders one frozen deterministic scene instead.
import * as THREE from 'three';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { buildMeadow, createCamera, createRenderer } from './meadowScene.js';
import { createGame, startGame, stepGame } from './gameRules.js';
import { SceneSync } from './sceneSync.js';
import { buildShot } from './shotDirector.js';
import { SoundSynth } from './soundSynth.js';

const canvas = document.getElementById('meadow');
const renderer = createRenderer(canvas);
const camera = createCamera();
const scene = new THREE.Scene();
const { bankRing } = buildMeadow(scene);
const hud = new Hud(document.getElementById('hud'), camera);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

if (shot) {
  const game = buildShot(shot, seed);
  const sync = new SceneSync(scene, game, bankRing);
  sync.sync(game);
  hud.render(game);
  renderer.render(scene, camera);
  window.__shotReady = true;
} else {
  let game = createGame(seed);
  const sync = new SceneSync(scene, game, bankRing);
  const input = new Input(canvas, camera);
  const sound = new SoundSynth();
  let paused = false;
  let last = performance.now();

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.took('KeyM')) sound.muted = !sound.muted;
    if (input.took('KeyP') && game.mode === 'play') paused = !paused;
    if (input.took('KeyR')) { sound.wake(); startGame(game); paused = false; }
    if (game.mode !== 'play' && (input.took('Space') || input.took('Enter') || input.took('Pointer'))) {
      sound.wake();
      startGame(game);
    }
    if (!paused) stepGame(game, input.direction(game.bee), dt);
    for (const event of game.events) sound.play(event, game);
    game.events.length = 0;
    input.endFrame();
    sync.sync(game);
    hud.render(game);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
