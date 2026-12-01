// EMBERKEEPER — Penjaga Bara. Everything the eye sees: the dark arena,
// the lantern's pool of light, embers, shadows, the hero, and the HUD.
// Built for one-glance reading at 768x480: huge score, huge multiplier,
// flames and wave in the corners, a cause of death on the game-over card.

import { ARENA_MARGIN, COLORS, EMBER, VIEW_H, VIEW_W } from './config.js';
import { CAUSES } from './world.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    // Fixed star field, laid out once so every frame agrees.
    let s = 1234567;
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: next() * VIEW_W,
        y: next() * VIEW_H,
        r: 0.6 + next() * 1.5,
        tw: next() * Math.PI * 2,
      });
    }
  }

  draw(world, time) {
    const ctx = this.ctx;
    this.drawBackground(ctx, time);
    this.drawEmbers(ctx, world);
    this.drawShadows(ctx, world, time);
    this.drawHero(ctx, world, time);
    this.drawDarkness(ctx, world, time);
    this.drawGlowPass(ctx, world, time);
    if (world.state === 'title') {
      this.drawTitle(ctx, world);
    } else if (world.state === 'over') {
      this.drawGameOver(ctx, world);
    } else {
      this.drawHud(ctx, world);
    }
  }

  drawBackground(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, COLORS.bgEdge);
    g.addColorStop(1, COLORS.bgDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Faint stars, twinkling slowly.
    for (const st of this.stars) {
      const a = 0.12 + 0.1 * Math.sin(time * 0.7 + st.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = COLORS.starDim;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Arena border: a thin ember-gold frame.
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ARENA_MARGIN, ARENA_MARGIN + 44, VIEW_W - ARENA_MARGIN * 2, VIEW_H - ARENA_MARGIN * 2 - 44);
  }

  emberColorFor(zone) {
    if (zone === 3) return COLORS.emberBig;
    if (zone === 2) return COLORS.emberMid;
    return COLORS.emberSmall;
  }

  drawEmbers(ctx, world) {
    for (const e of world.embers.list) {
      const zone = world.hero.zoneAt(e.x, e.y);
      const color = this.emberColorFor(zone);
      const r = EMBER.radii[zone];
      const pulse = 1 + 0.18 * Math.sin(e.phase);
      // Halo first so the ember reads in the dark.
      const halo = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 4.2);
      halo.addColorStop(0, color);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.emberCore;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.42 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawShadows(ctx, world, time) {
    for (const s of world.shadows.list) {
      // Body: a dark violet blob, darker than the night around it.
      const body = ctx.createRadialGradient(
        s.x - s.r * 0.25, s.y - s.r * 0.3, s.r * 0.1,
        s.x, s.y, s.r * 1.35,
      );
      body.addColorStop(0, COLORS.shadowEdge);
      body.addColorStop(0.55, COLORS.shadowBody);
      body.addColorStop(1, 'rgba(10, 6, 24, 0)');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      // Wobbling rim so the blob feels alive.
      ctx.strokeStyle = 'rgba(122, 74, 199, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.35) {
        const rr = s.r * (1 + 0.1 * Math.sin(a * 3 + s.wobble));
        const px = s.x + Math.cos(a) * rr;
        const py = s.y + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      // Two red eyes, looking at the keeper. The nearest threat is the
      // easiest thing to see in the dark.
      const dx = world.hero.x - s.x;
      const dy = world.hero.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const ex = (dx / d) * 4;
      const ey = (dy / d) * 4;
      const blink = Math.sin(time * 2.1 + s.wobble) > -0.92 ? 1 : 0.15;
      ctx.fillStyle = COLORS.shadowEye;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(
          s.x + ex + side * s.r * 0.38,
          s.y + ey - s.r * 0.12,
          4.6, 5.6 * blink, 0, 0, Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  drawHero(ctx, world, time) {
    const h = world.hero;
    const flicker = 1 + 0.08 * Math.sin(time * 9.3) + 0.05 * Math.sin(time * 23.7);
    const blink = h.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    // Warm halo around the keeper.
    const halo = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 92 * flicker);
    halo.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    halo.addColorStop(1, 'rgba(255, 123, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 92 * flicker, 0, Math.PI * 2);
    ctx.fill();
    // Lantern body: a little brass cage with a bright flame inside.
    ctx.fillStyle = '#3a2a12';
    ctx.strokeStyle = '#c8902e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Handle.
    ctx.beginPath();
    ctx.arc(h.x, h.y - 20, 9, Math.PI, 0);
    ctx.stroke();
    // The flame: a teardrop that leans with movement.
    const fx = h.x + h.faceX * 3;
    const fy = h.y + h.faceY * 3 - 2;
    ctx.fillStyle = COLORS.flame;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 13 * flicker);
    ctx.quadraticCurveTo(fx + 8, fy + 2, fx + 4, fy + 8);
    ctx.quadraticCurveTo(fx, fy + 12, fx - 4, fy + 8);
    ctx.quadraticCurveTo(fx - 8, fy + 2, fx, fy - 13 * flicker);
    ctx.fill();
    ctx.fillStyle = COLORS.flameHot;
    ctx.beginPath();
    ctx.arc(fx, fy + 3, 4.5 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The dark itself: a radial mask centred on the keeper. Inside the
  // light pool the world shows; outside it the night swallows everything
  // except the glows drawn after this pass.
  drawDarkness(ctx, world, time) {
    const h = world.hero;
    const r = h.lightRadius();
    const g = ctx.createRadialGradient(h.x, h.y, r * 0.42, h.x, h.y, r * 2.1);
    g.addColorStop(0, 'rgba(4, 4, 12, 0)');
    g.addColorStop(0.55, 'rgba(4, 4, 12, 0.55)');
    g.addColorStop(1, 'rgba(3, 3, 10, 0.94)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // A thin gold ring marks the edge of the light: the x2 line.
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Embers and eyes shine through the dark: redrawn small and bright.
  drawGlowPass(ctx, world, time) {
    for (const e of world.embers.list) {
      const zone = world.hero.zoneAt(e.x, e.y);
      if (zone === 1) continue;
      const color = this.emberColorFor(zone);
      const r = EMBER.radii[zone];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.emberCore;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of world.shadows.list) {
      const dx = world.hero.x - s.x;
      const dy = world.hero.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      const ex = (dx / d) * 4;
      const ey = (dy / d) * 4;
      ctx.fillStyle = COLORS.shadowEye;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s.x + ex + side * s.r * 0.38, s.y + ey - s.r * 0.12, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawPanel(ctx, x, y, w, h, radius = 10) {
    ctx.fillStyle = COLORS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  drawFlameIcon(ctx, x, y, size, lit) {
    ctx.fillStyle = lit ? COLORS.flame : COLORS.flameOut;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.7, y, x + size * 0.32, y + size * 0.62);
    ctx.quadraticCurveTo(x, y + size * 0.9, x - size * 0.32, y + size * 0.62);
    ctx.quadraticCurveTo(x - size * 0.7, y, x, y - size);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = COLORS.flameHot;
      ctx.beginPath();
      ctx.arc(x, y + size * 0.28, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHud(ctx, world) {
    const h = world.hero;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    // Lives: three lantern flames, top left.
    this.drawPanel(ctx, 18, 14, 132, 52);
    const flames = h.flameColors();
    for (let i = 0; i < flames.length; i++) {
      this.drawFlameIcon(ctx, 44 + i * 38, 42, 15, flames[i] === COLORS.flame);
    }
    ctx.fillStyle = COLORS.hudText;
    ctx.font = `bold 15px ${FONT}`;

    // Score: huge, top centre.
    ctx.textAlign = 'center';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 48);
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = COLORS.hudGold;
    ctx.fillText('S C O R E', VIEW_W / 2, 86);

    // Wave: top right.
    this.drawPanel(ctx, VIEW_W - 190, 14, 172, 52);
    ctx.textAlign = 'right';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(`WAVE ${world.wave}`, VIEW_W - 36, 42);

    // Risk multiplier: big and yellow whenever the keeper leaves the
    // light. This is the scoring system, visible on screen. Only during
    // play: on title / game-over screens the card owns the middle.
    if (world.state === 'play') {
      const mult = world.multiplier;
      if (mult > 1) {
        const label = mult === 3 ? 'x3  DANGER' : 'x2  RISIKO';
        const sub = mult === 3
          ? 'api hampir padam — tiap bara 3x poin'
          : 'api meredup — tiap bara 2x poin';
        ctx.textAlign = 'center';
        ctx.font = `bold 48px ${FONT}`;
        ctx.fillStyle = COLORS.hudDanger;
        ctx.fillText(label, VIEW_W / 2, 148);
        ctx.font = `bold 17px ${FONT}`;
        ctx.fillStyle = COLORS.hudText;
        ctx.fillText(sub, VIEW_W / 2, 176);
      } else {
        ctx.textAlign = 'center';
        ctx.font = `bold 17px ${FONT}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fillText('biarkan apimu meredup untuk x2 / x3', VIEW_W / 2, 148);
      }

      // Combo chain, when hot.
      if (world.combo >= 3) {
        ctx.textAlign = 'center';
        ctx.font = `bold 26px ${FONT}`;
        ctx.fillStyle = COLORS.hudGold;
        ctx.fillText(`KOMBO x${world.combo}`, VIEW_W / 2, 212);
      }

      // Light meter: a thin flame bar under the score, so the shrinking
      // light is readable even before the ring closes in.
      const bw = 260;
      const bx = VIEW_W / 2 - bw / 2;
      const by = 104;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 10, 5);
      ctx.fill();
      ctx.fillStyle = h.light < 0.25 ? '#ff5d3b' : COLORS.flame;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * Math.max(0, h.light), 10, 5);
      ctx.fill();
    }

    // Controls, small, bottom centre.
    ctx.textAlign = 'center';
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText('WASD / panah gerak  ·  R restart  ·  M suara  ·  P jeda', VIEW_W / 2, VIEW_H - 16);
  }

  drawTitle(ctx, world) {
    // Dim the field behind the title card.
    ctx.fillStyle = 'rgba(4, 4, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.titleGold;
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText('EMBERKEEPER', VIEW_W / 2, 218);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('— PENJAGA BARA —', VIEW_W / 2, 268);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillText('Jaga apimu tetap menyala. Kumpulkan bara. Hindari bayangan.', VIEW_W / 2, 330);
    ctx.fillText('Biarkan apimu meredup dan poinmu berlipat: x2, lalu x3 — tapi jangan sampai padam.', VIEW_W / 2, 364);
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = COLORS.hudGold;
    ctx.fillText('TEKAN SPASI / KLIK UNTUK MAIN', VIEW_W / 2, 448);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('WASD / panah gerak  ·  R restart  ·  M suara', VIEW_W / 2, 492);
    if (world.best > 0) {
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillStyle = COLORS.hudText;
      ctx.fillText(`SKOR TERBAIK: ${world.best}`, VIEW_W / 2, 540);
    }
    // The HUD still shows on the title screen: a complete arcade game
    // reads as one from the very first frame.
    this.drawHud(ctx, world);
  }

  drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(4, 4, 12, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Card.
    const cw = 760;
    const ch = 430;
    const cx = VIEW_W / 2 - cw / 2;
    const cy = 120;
    this.drawPanel(ctx, cx, cy, cw, ch, 18);
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 18);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ff5d6e';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('GAME OVER', VIEW_W / 2, cy + 84);
    ctx.fillStyle = COLORS.hudDanger;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(CAUSES[world.cause] || 'APIMU PADAM', VIEW_W / 2, cy + 136);

    ctx.fillStyle = COLORS.hudText;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('SKOR AKHIR', VIEW_W / 2, cy + 192);
    ctx.font = `bold 76px ${FONT}`;
    ctx.fillText(String(world.score), VIEW_W / 2, cy + 268);

    ctx.font = `21px ${FONT}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    const mins = Math.floor(world.timeSurvived / 60);
    const secs = Math.floor(world.timeSurvived % 60);
    const survived = `${mins}:${String(secs).padStart(2, '0')}`;
    ctx.fillText(
      `Bara ${world.embersCollected}   ·   Wave ${world.wave}   ·   Kombo terbaik x${world.bestCombo}   ·   Bertahan ${survived}`,
      VIEW_W / 2, cy + 322,
    );
    if (world.score >= world.best && world.score > 0) {
      ctx.fillStyle = COLORS.hudGold;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('★ SKOR TERBAIK BARU ★', VIEW_W / 2, cy + 360);
    }
    ctx.fillStyle = COLORS.hudText;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('TEKAN R UNTUK MAIN LAGI', VIEW_W / 2, cy + 402);

    // HUD strip stays visible behind the card's dimming, so the final
    // score is never the only number on screen.
    this.drawHud(ctx, world);
  }
}
