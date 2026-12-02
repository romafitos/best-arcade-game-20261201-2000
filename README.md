# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/romafitos/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/romafitos/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

POLLEN PANIC — Bee Rush. An original 3D arcade game built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

You are a bumblebee in a sunny meadow. Fly over flowers to grab pollen and bank it at the hive. One rule, learned in ten seconds: **every grain you carry multiplies the whole haul** — 3 grains bank ×3, 7 grains bank ×7, 10 grains bank ×10. But the chain trails behind you, slows you down, and one sting loses all of it.

## How it plays

- **Fly:** WASD / arrow keys, or hold the mouse button and the bee flies to the pointer. Controls answer in the same frame.
- **Grab pollen:** each flower holds one pollen ball (50 pts); golden blooms out by the hedges pay 150. Your chain trails behind you and the bee slows a little with every grain.
- **Bank at the hive:** fly into the glowing ring. Haul value = sum of grains × chain length. Big chains pay hugely — that is the risk you are paid for.
- **Wasps:** red scouts chase you; pink divers lock on, draw a red aim line, then dash down it; purple hornets circle the hive, so cashing in a big chain means timing your run past them. One sting: −1 life and the whole chain is lost.
- **Waves:** bank the wave's pollen goal to clear it (+500 × wave). Every wave adds wasps, more divers and hornets, and speeds them up.
- **Every death has a reason:** the game-over card names the wasp that got you, and shows final score, wave, pollen banked and your best haul.
- **Instant restart:** R, from anywhere. M mutes the procedural WebAudio sounds. P pauses.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ in a desktop browser. No build step, no network: models are built from three.js primitives in code, sounds are synthesised in code. three.js r170 (MIT) is vendored at `game/vendor/three.module.min.js`.

## Files

- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/src/` — one job per file: `config.js` (all tuning, carry multiplier, wave table), `seededRandom.js`, `gameRules.js` (state, pickup, banking, stings, waves), `flowerField.js` (flower/pollen logic), `waspBrains.js` (wasp AI), `meadowScene.js` (renderer, camera, set), `meshKit.js` (toon materials, outlines), `beeModel.js`, `waspModels.js`, `sceneSync.js` (3D view of the state), `hud.js` + `hud.css` (score, lives, wave, multiplier, cards), `input.js`, `soundSynth.js`, `shotDirector.js` (deterministic `?shot=` scenes), `main.js` (boot + loop).
- `screenshots/` — four real renders of the game: the Queen Hornet boss wave with a ×7 chain at stake, the wave-8 swarm (14 wasps) with a ×10 haul, a big haul banked, game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gibran&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
