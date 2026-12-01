# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/romafitos/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/romafitos/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

EMBERKEEPER — Penjaga Bara. A complete arcade game built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

You are the keeper of the last lantern in a dark arena. Your flame burns down every second, faster on every wave. Collect embers to feed it — but the embers out in the deep dark are worth triple, and the shadows hunting you live out there. One rule, learned in ten seconds, mastered over a hundred rounds: stay lit, get rich, don't get eaten.

## How it plays

- **Move:** WASD / arrow keys, or hold the pointer to drag the keeper.
- **Collect embers:** every ember is worth 100 × your risk multiplier. A bright flame pays ×1; let it burn low for ×2, nearly out for ×3 — but if it dies, so do you. Chain pickups fast to build a combo.
- **Survive shadows:** purple blobs with red eyes chase your light. One touch costs a flame; three flames are all you have.
- **Waves:** clear every ember to raise the wave — more shadows, faster drain, bigger bonus.
- **Die with a reason:** your flame gutters out ("APIMU PADAM") or a shadow swallows you ("DITELAN BAYANGAN"). The game-over card shows the final score, embers, best wave, best combo, and time survived.
- **Instant restart:** R, from anywhere. M mutes the procedural WebAudio sounds. P pauses.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ in a desktop browser and play. No build step, no network, no assets to download — all art is drawn in code and all sound is synthesised in code.

## Files

- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` — the shell; `game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + pointer), `lantern.js` (hero, light, flames), `embers.js` (spawning, values, magnet), `shadows.js` (enemy AI), `world.js` (state, waves, score, screenshot scenes), `render.js` (all drawing + HUD), `audio.js` (procedural SFX), `main.js` (loop + `?shot=` states).
- `screenshots/` — four real renders of the game itself: cover (mid-wave, ×3 live), title, high wave, game over.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gibran&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
