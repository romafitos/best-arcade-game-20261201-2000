// POLLEN PANIC — Bee Rush. The heads-up display, drawn as big DOM text over
// the 3D meadow so it stays crisp at any size: SCORE at the top, bee lives
// top-left, WAVE top-right, the carry multiplier and the haul at stake,
// floating score pops, the title card and the game-over card.
import * as THREE from 'three';
import { carryMultiplier } from './config.js';
import { atStake } from './gameRules.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const BEE_ICON = '<svg viewBox="0 0 40 32" class="life"><ellipse cx="20" cy="19" rx="14" ry="11" fill="#ffd21f" stroke="#16110c" stroke-width="3"/><rect x="15" y="9" width="5" height="20" fill="#241a12"/><rect x="24" y="10" width="5" height="18" fill="#241a12"/><ellipse cx="14" cy="7" rx="8" ry="5" fill="#e8f7ff" stroke="#16110c" stroke-width="2"/><ellipse cx="27" cy="6" rx="8" ry="5" fill="#e8f7ff" stroke="#16110c" stroke-width="2"/></svg>';

export class Hud {
  constructor(root, camera) {
    this.camera = camera;
    this.root = root;
    root.innerHTML = `
      <div class="hud-top">
        <div class="lives"><div class="label">LIVES</div><div class="icons"></div></div>
        <div class="score"><div class="value">0</div><div class="label">SCORE <span class="hi"></span></div></div>
        <div class="wave"><div class="value">WAVE 1</div><div class="goal"></div></div>
      </div>
      <div class="bossbar"><div class="name">QUEEN HORNET</div><div class="track"><div class="fill"></div></div></div>
      <div class="carry"><span class="mult">x1</span><span class="stake"></span><span class="streak"></span></div>
      <div class="bee-tag"></div>
      <div class="pops"></div>
      <div class="banner"></div>
      <div class="card title-card"></div>
      <div class="card over-card"></div>
      <div class="hint">WASD / ARROWS or MOUSE to fly · R restart · M mute · P pause</div>`;
    this.el = (selector) => root.querySelector(selector);
  }

  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { left: (v.x * 0.5 + 0.5) * 100, top: (-v.y * 0.5 + 0.5) * 100 };
  }

  place(node, x, y, z) {
    const p = this.project(x, y, z);
    node.style.left = `${p.left}%`;
    node.style.top = `${p.top}%`;
  }

  render(game) {
    const playing = game.mode === 'play';
    this.el('.score .value').textContent = fmt(game.score);
    this.el('.score .hi').textContent = `· HI ${fmt(Math.max(game.best, game.table[0].score, game.score))}`;
    const bossbar = this.el('.bossbar');
    bossbar.style.display = playing && game.boss ? 'block' : 'none';
    if (game.boss) {
      this.el('.bossbar .fill').style.width = `${(100 * game.boss.health) / game.boss.maxHealth}%`;
      this.el('.bossbar .name').textContent = `QUEEN HORNET  ${game.boss.health} / ${game.boss.maxHealth}`;
    }
    this.el('.lives .icons').innerHTML = Array.from({ length: 3 }, (_, i) =>
      `<span class="${i < game.lives ? 'on' : 'off'}">${BEE_ICON}</span>`).join('');
    this.el('.wave .value').textContent = `WAVE ${game.wave}`;
    this.el('.wave .goal').textContent = `BANKED ${Math.min(game.banked, game.bankGoal)} / ${game.bankGoal}`;

    const count = game.carry.length;
    const carry = this.el('.carry');
    carry.style.display = playing ? 'flex' : 'none';
    carry.classList.toggle('hot', count >= 5);
    this.el('.carry .mult').textContent = `x${carryMultiplier(count)}`;
    this.el('.carry .stake').textContent = count
      ? `${fmt(atStake(game))} AT STAKE — BANK AT THE HIVE!`
      : 'GRAB POLLEN · LONGER CHAIN = BIGGER MULTIPLIER';
    const streak = this.el('.carry .streak');
    streak.style.display = game.streak > 1 ? 'inline-block' : 'none';
    streak.textContent = `STREAK x${game.streak}`;

    const tag = this.el('.bee-tag');
    tag.style.display = playing && count ? 'block' : 'none';
    tag.textContent = `x${count}`;
    tag.classList.toggle('hot', count >= 5);
    this.place(tag, game.bee.x, 4.2, game.bee.z);

    this.el('.pops').innerHTML = '';
    for (const p of game.popups) {
      const node = document.createElement('div');
      node.className = 'pop';
      node.textContent = p.text;
      node.style.color = p.color;
      node.style.fontSize = `${Math.round(34 * p.size)}px`;
      node.style.opacity = String(Math.min(1, 2.2 - (p.age / p.ttl) * 2));
      this.place(node, p.x, 3 + p.age * 2.2, p.z);
      this.el('.pops').appendChild(node);
    }

    const banner = this.el('.banner');
    banner.style.display = game.banner && playing ? 'block' : 'none';
    if (game.banner) banner.innerHTML = `<div class="big">${game.banner.text}</div><div class="sub">${game.banner.sub}</div>`;

    const title = this.el('.title-card');
    title.style.display = game.mode === 'title' ? 'block' : 'none';
    if (game.mode === 'title') {
      title.innerHTML = `
        <div class="logo">POLLEN PANIC</div>
        <div class="tagline">BEE RUSH — an original arcade game</div>
        <div class="rules">
          <div><b>1</b> Fly over flowers to grab pollen</div>
          <div><b>2</b> Every grain you carry multiplies the haul: <i>x2, x3 … x10</i></div>
          <div><b>3</b> Bank it at the hive — get stung and the whole chain is lost</div>
        </div>
        <div class="press">PRESS SPACE / CLICK TO PLAY</div>
        <div class="best">BEST ${fmt(game.best)}</div>`;
    }

    const over = this.el('.over-card');
    over.style.display = game.mode === 'over' ? 'block' : 'none';
    if (game.mode === 'over') {
      over.innerHTML = `
        <div class="go">GAME OVER</div>
        <div class="cause">${game.deathCause}</div>
        <div class="final-label">FINAL SCORE</div>
        <div class="final">${fmt(game.score)}</div>
        <div class="stats">
          <span>WAVE <b>${game.wave}</b></span>
          <span>BANKED <b>${game.totalBanked}</b></span>
          <span>BEST HAUL <b>${fmt(game.bestHaul)}</b></span>
          <span>STREAK <b>x${game.bestStreak}</b></span>
        </div>
        <div class="table">${game.table.map((row, i) =>
          `<div class="${row.fresh ? 'you' : ''}"><span>${i + 1}</span><span>${row.name}</span><span>${fmt(row.score)}</span></div>`).join('')}</div>
        <div class="press">PRESS R TO FLY AGAIN</div>`;
    }
  }
}
