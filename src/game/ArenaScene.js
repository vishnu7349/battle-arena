import Phaser from 'phaser';
import { ARENA, characterById } from '../../shared/characters.js';

// Procedural Phaser scene: every visual is drawn in code (original art, no
// external assets). React owns the socket; this scene only renders the
// authoritative state the server broadcasts, via a shared `bridge` object.
export default class ArenaScene extends Phaser.Scene {
  constructor(bridge) {
    super('ArenaScene');
    this.bridge = bridge;
    this.fighters = new Map();
    this.lastRadius = ARENA.radius;
  }

  create() {
    this.drawArena();
    this.safeRing = this.add.graphics().setDepth(3);
    this.drawSafeRing(ARENA.radius);
    this.countdownText = this.add.text(ARENA.cx, ARENA.cy - 10, '', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '110px', color: '#ffd166',
      stroke: '#3b0764', strokeThickness: 12,
    }).setOrigin(0.5).setDepth(50);
    this.bannerText = this.add.text(ARENA.cx, 52, '', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '30px', color: '#ffffff',
      stroke: '#3b0764', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(50);

    // Ambient drifting embers.
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillCircle(4, 4, 4);
    g.generateTexture('dot', 8, 8);
    g.destroy();
    this.add.particles(0, 0, 'dot', {
      x: { min: 0, max: ARENA.width },
      y: { min: ARENA.height + 10, max: ARENA.height + 60 },
      lifespan: 7000,
      speedY: { min: -46, max: -18 },
      speedX: { min: -12, max: 12 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.75, end: 0 },
      tint: [0xffd166, 0xff7a29, 0xa78bfa, 0x22d3ee],
      frequency: 130,
      blendMode: 'ADD',
    }).setDepth(2);
  }

  drawArena() {
    const g = this.add.graphics().setDepth(0);
    // Night-sky backdrop.
    g.fillGradientStyle(0x1b0b3b, 0x1b0b3b, 0x3b0764, 0x120826, 1);
    g.fillRect(0, 0, ARENA.width, ARENA.height);
    // Stars.
    for (let i = 0; i < 130; i += 1) {
      g.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.15, 0.8));
      g.fillCircle(Math.random() * ARENA.width, Math.random() * ARENA.height, Math.random() * 1.7 + 0.4);
    }
    // Stone disc floor with concentric carved rings.
    g.fillStyle(0x2a1650, 1).fillCircle(ARENA.cx, ARENA.cy, ARENA.radius + 34);
    g.fillStyle(0x3a1f6e, 1).fillCircle(ARENA.cx, ARENA.cy, ARENA.radius + 18);
    g.fillGradientStyle(0x4c2a8a, 0x4c2a8a, 0x2c1560, 0x2c1560, 1);
    g.fillCircle(ARENA.cx, ARENA.cy, ARENA.radius);
    for (let r = ARENA.radius - 34; r > 40; r -= 52) {
      g.lineStyle(2, 0xffffff, 0.08).strokeCircle(ARENA.cx, ARENA.cy, r);
    }
    // Radial tile seams.
    g.lineStyle(2, 0x000000, 0.16);
    for (let i = 0; i < 16; i += 1) {
      const a = (Math.PI * 2 * i) / 16;
      g.lineBetween(
        ARENA.cx + Math.cos(a) * 46, ARENA.cy + Math.sin(a) * 46,
        ARENA.cx + Math.cos(a) * ARENA.radius, ARENA.cy + Math.sin(a) * ARENA.radius,
      );
    }
    // Golden centre emblem: an original sun-and-swords motif.
    g.fillStyle(0xffd166, 0.9).fillCircle(ARENA.cx, ARENA.cy, 34);
    g.fillStyle(0xff7a29, 1).fillCircle(ARENA.cx, ARENA.cy, 25);
    g.lineStyle(5, 0xfff7ed, 0.95);
    g.lineBetween(ARENA.cx - 18, ARENA.cy + 16, ARENA.cx + 18, ARENA.cy - 16);
    g.lineBetween(ARENA.cx + 18, ARENA.cy + 16, ARENA.cx - 18, ARENA.cy - 16);
    g.lineStyle(6, 0xffd166, 0.95).strokeCircle(ARENA.cx, ARENA.cy, ARENA.radius + 4);
    g.lineStyle(3, 0xff7a29, 0.8).strokeCircle(ARENA.cx, ARENA.cy, ARENA.radius + 16);

    // Rotating rune ring (a generated texture we simply spin).
    const ring = this.make.graphics({ x: 0, y: 0 }, false);
    const size = (ARENA.radius + 30) * 2;
    for (let i = 0; i < 36; i += 1) {
      const a = (Math.PI * 2 * i) / 36;
      const r = ARENA.radius + 24;
      ring.fillStyle(i % 3 === 0 ? 0xffd166 : 0xa78bfa, 0.95);
      ring.fillRect(size / 2 + Math.cos(a) * r - 3, size / 2 + Math.sin(a) * r - 3, 6, 6);
    }
    ring.generateTexture('rune-ring', size, size);
    ring.destroy();
    this.runeRing = this.add.image(ARENA.cx, ARENA.cy, 'rune-ring').setDepth(1).setAlpha(0.85);
    this.tweens.add({ targets: this.runeRing, angle: 360, duration: 60000, repeat: -1 });

    // Four torch pillars at the corners, flames flickering.
    const corners = [[86, 86], [ARENA.width - 86, 86], [86, ARENA.height - 86], [ARENA.width - 86, ARENA.height - 86]];
    for (const [x, y] of corners) {
      const pillar = this.add.graphics().setDepth(4);
      pillar.fillStyle(0x1e103f, 1).fillRoundedRect(x - 17, y - 6, 34, 54, 8);
      pillar.fillStyle(0x54359e, 1).fillRoundedRect(x - 21, y - 16, 42, 16, 6);
      pillar.lineStyle(2, 0xffd166, 0.7).strokeRoundedRect(x - 21, y - 16, 42, 16, 6);
      const flame = this.add.graphics().setDepth(5).setPosition(x, y - 26);
      flame.fillStyle(0xff7a29, 0.95).fillTriangle(-11, 8, 11, 8, 0, -24);
      flame.fillStyle(0xffd166, 1).fillTriangle(-6, 8, 6, 8, 0, -14);
      this.tweens.add({
        targets: flame, scaleY: 1.22, scaleX: 0.9, duration: 260 + Math.random() * 160,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
      const glow = this.add.circle(x, y - 26, 34, 0xff9a3c, 0.14).setDepth(4);
      this.tweens.add({ targets: glow, alpha: 0.05, scale: 1.25, duration: 700, yoyo: true, repeat: -1 });
    }
  }

  drawSafeRing(radius) {
    this.safeRing.clear();
    if (radius < ARENA.radius - 2) {
      // Danger zone shading outside the shrinking ring.
      this.safeRing.fillStyle(0xef4444, 0.13);
      this.safeRing.fillCircle(ARENA.cx, ARENA.cy, ARENA.radius);
      this.safeRing.fillStyle(0x2c1560, 0); // (kept simple; ring stroke carries the message)
    }
    this.safeRing.lineStyle(4, radius < ARENA.radius - 2 ? 0xef4444 : 0x7dd3fc, 0.9);
    this.safeRing.strokeCircle(ARENA.cx, ARENA.cy, radius);
  }

  makeFighterView(fighter) {
    const c = characterById(fighter.characterId);
    const container = this.add.container(fighter.x, fighter.y).setDepth(10);
    const shadow = this.add.ellipse(0, 24, 46, 15, 0x000000, 0.35);
    const body = this.add.graphics();
    this.drawBody(body, fighter.characterId, c.color);
    const name = this.add.text(0, -52, fighter.name, {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#1b0b3b', strokeThickness: 4,
    }).setOrigin(0.5);
    const tag = fighter.isBaba
      ? this.add.text(0, 38, '★ BABA ★', {
        fontFamily: 'Arial, sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#fbcfe8',
        stroke: '#431407', strokeThickness: 4,
      }).setOrigin(0.5)
      : fighter.isBot
      ? this.add.text(0, 36, 'BOT', {
        fontFamily: 'Arial, sans-serif', fontSize: '10px', fontStyle: 'bold', color: '#fde68a',
        stroke: '#1b0b3b', strokeThickness: 3,
      }).setOrigin(0.5)
      : null;
    const hpBar = this.add.graphics();
    container.add([shadow, body, name, hpBar, ...(tag ? [tag] : [])]);
    const view = { container, body, hpBar, name, characterId: fighter.characterId, flashUntil: 0, dead: false };
    this.fighters.set(fighter.id, view);
    return view;
  }

  drawBody(g, characterId, color) {
    g.clear();
    const dark = Phaser.Display.Color.IntegerToColor(color).darken(35).color;
    const light = Phaser.Display.Color.IntegerToColor(color).lighten(35).color;
    // Feet / base robe.
    g.fillStyle(dark, 1).fillEllipse(0, 18, 44, 22);
    if (characterId === 'baba') {
      // Baba: flowing orange robe with a gold sash.
      g.fillStyle(0xea580c, 1).fillTriangle(-26, 26, 26, 26, 0, -26);
      g.fillStyle(0xf97316, 1).fillCircle(0, -4, 19);
      g.lineStyle(6, 0xffd166, 1).lineBetween(-15, 14, 13, -12);
    } else if (characterId === 'kittu') {
      // Boulder body: chunky rounded square with rock cracks.
      g.fillStyle(color, 1).fillRoundedRect(-24, -24, 48, 48, 14);
      g.fillStyle(light, 1).fillRoundedRect(-24, -24, 48, 18, 14);
      g.lineStyle(2, dark, 0.8);
      g.lineBetween(-14, 6, -4, 14); g.lineBetween(10, 2, 16, 12);
    } else if (characterId === 'meena') {
      // Sleek teardrop runner body.
      g.fillStyle(color, 1).fillTriangle(-20, 22, 20, 22, 0, -30);
      g.fillStyle(light, 1).fillCircle(0, -8, 17);
    } else if (characterId === 'nila') {
      // Flowing moon-mage cloak.
      g.fillStyle(color, 1).fillTriangle(-24, 24, 24, 24, 0, -28);
      g.fillStyle(light, 0.85).fillCircle(0, -6, 16);
    } else {
      // Veerudu: classic round hero body.
      g.fillStyle(color, 1).fillCircle(0, 0, 24);
      g.fillStyle(light, 1).fillCircle(0, -8, 17);
    }
    // Head.
    g.fillStyle(0xf2c49b, 1).fillCircle(0, -14, 13);
    if (characterId === 'baba') {
      // Big white beard + moustache.
      g.fillStyle(0xf8fafc, 1);
      g.fillEllipse(0, 2, 30, 34);
      g.fillEllipse(0, -6, 26, 12);
    }
    // Signature headgear per character (all original).
    if (characterId === 'baba') {
      // Pink turban with a jewel.
      g.fillStyle(0xec4899, 1);
      g.fillEllipse(0, -26, 34, 20);
      g.fillCircle(0, -34, 10);
      g.fillStyle(0xf59e0b, 1).fillRect(-15, -22, 30, 5);
      g.fillStyle(0xef4444, 1).fillCircle(0, -34, 4.5);
      g.fillStyle(0xffd166, 1).fillCircle(0, -34, 2);
    } else if (characterId === 'veerudu') {
      g.fillStyle(0xff5722, 1);
      g.fillTriangle(-13, -20, -4, -20, -9, -38);
      g.fillTriangle(-5, -23, 5, -23, 0, -42);
      g.fillTriangle(4, -20, 13, -20, 9, -38);
      g.fillStyle(0xffd166, 1).fillRect(-13, -22, 26, 5);
    } else if (characterId === 'meena') {
      g.fillStyle(0xfacc15, 1);
      g.fillTriangle(2, -40, -8, -18, 0, -18);
      g.fillTriangle(0, -18, 9, -18, -3, -2);
      g.fillStyle(0x0e7490, 1).fillRect(-13, -24, 26, 5);
    } else if (characterId === 'kittu') {
      g.fillStyle(0x365314, 1).fillRoundedRect(-14, -30, 28, 10, 5);
      g.fillStyle(0x84cc16, 1).fillCircle(-8, -32, 5).fillCircle(6, -34, 6);
    } else {
      g.fillStyle(0xf5d0fe, 1);
      g.slice(8, -28, 11, Phaser.Math.DegToRad(70), Phaser.Math.DegToRad(290), false).fillPath();
      g.fillStyle(0x4c1d95, 1).fillCircle(13, -28, 9);
      g.fillStyle(0xfde68a, 1).fillStar?.(0, 0, 0, 0, 0);
    }
    if (characterId === 'baba') {
      // Baba's sunglasses and grin (belt hidden under the robe).
      g.fillStyle(0x111827, 1);
      g.fillRoundedRect(-13, -19, 11, 8, 3);
      g.fillRoundedRect(2, -19, 11, 8, 3);
      g.fillRect(-3, -17, 6, 3);
      g.lineStyle(2.5, 0x92400e, 1);
      g.beginPath(); g.arc(0, -6, 6, 0.25, Math.PI - 0.25, false); g.strokePath();
    } else {
      // Eyes (determined!) and belt.
      g.fillStyle(0x1f2937, 1).fillCircle(-5, -14, 2.2).fillCircle(5, -14, 2.2);
      g.lineStyle(2, 0x1f2937, 1).lineBetween(-8, -19, -2, -17).lineBetween(8, -19, 2, -17);
      g.fillStyle(0x111827, 0.85).fillRect(-16, 8, 32, 6);
      g.fillStyle(0xffd166, 1).fillRect(-4, 8, 8, 6);
    }
  }

  drawHpBar(view, fighter) {
    const w = 54;
    const ratio = Math.max(0, fighter.hp / fighter.maxHp);
    view.hpBar.clear();
    view.hpBar.fillStyle(0x000000, 0.55).fillRoundedRect(-w / 2 - 1, -44, w + 2, 9, 4);
    const colour = ratio > 0.5 ? 0x4ade80 : ratio > 0.28 ? 0xfacc15 : 0xef4444;
    if (ratio > 0) view.hpBar.fillStyle(colour, 1).fillRoundedRect(-w / 2, -43, w * ratio, 7, 3);
    if (fighter.id === this.bridge.myId) {
      view.hpBar.lineStyle(2, 0xffffff, 0.95).strokeRoundedRect(-w / 2 - 2, -45, w + 4, 11, 4);
    }
  }

  handleEvent(ev) {
    if (ev.type === 'slash') {
      const c = characterById(ev.characterId);
      const arc = this.add.graphics().setDepth(20).setPosition(ev.x, ev.y);
      const angle = Math.atan2(ev.dirY, ev.dirX);
      arc.lineStyle(9, c.color, 0.9);
      arc.beginPath();
      arc.arc(0, 0, 34, angle - 1.1, angle + 1.1, false);
      arc.strokePath();
      arc.lineStyle(4, 0xffffff, 0.95);
      arc.beginPath();
      arc.arc(0, 0, 34, angle - 0.8, angle + 0.8, false);
      arc.strokePath();
      this.tweens.add({ targets: arc, alpha: 0, scale: 1.35, duration: 190, onComplete: () => arc.destroy() });
    } else if (ev.type === 'special') {
      const c = characterById(ev.characterId);
      const ring = this.add.graphics().setDepth(19).setPosition(ev.x, ev.y);
      ring.lineStyle(10, c.color, 0.95).strokeCircle(0, 0, 26);
      ring.lineStyle(4, 0xffffff, 0.9).strokeCircle(0, 0, 18);
      const burst = this.add.particles(ev.x, ev.y, 'dot', {
        speed: { min: 90, max: 280 }, lifespan: 480, quantity: 26,
        scale: { start: 0.9, end: 0 }, tint: [c.color, 0xffffff], emitting: false, blendMode: 'ADD',
      }).setDepth(21);
      burst.explode(26);
      this.time.delayedCall(650, () => burst.destroy());
      this.tweens.add({
        targets: ring, scale: (ev.radius || 118) / 26, alpha: 0, duration: 340,
        ease: 'Cubic.easeOut', onComplete: () => ring.destroy(),
      });
      this.cameras.main.shake(140, 0.004);
    } else if (ev.type === 'hit') {
      const view = this.fighters.get(ev.targetId);
      if (view) view.flashUntil = this.time.now + 130;
      const text = this.add.text(ev.x + Phaser.Math.Between(-8, 8), ev.y - 58, `-${ev.amount}`, {
        fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '22px', color: '#fde047',
        stroke: '#7c2d12', strokeThickness: 5,
      }).setOrigin(0.5).setDepth(40);
      this.tweens.add({
        targets: text, y: text.y - 46, alpha: 0, scale: 1.25, duration: 750,
        ease: 'Cubic.easeOut', onComplete: () => text.destroy(),
      });
      const sparks = this.add.particles(ev.x, ev.y, 'dot', {
        speed: { min: 60, max: 190 }, lifespan: 320, quantity: 10,
        scale: { start: 0.7, end: 0 }, tint: [0xfde047, 0xff7a29, 0xffffff],
        emitting: false, blendMode: 'ADD',
      }).setDepth(21);
      sparks.explode(10);
      this.time.delayedCall(450, () => sparks.destroy());
    } else if (ev.type === 'elimination') {
      const burst = this.add.particles(ev.x, ev.y, 'dot', {
        speed: { min: 70, max: 320 }, lifespan: 800, quantity: 42,
        scale: { start: 1, end: 0 }, tint: [0xffffff, 0xffd166, 0xef4444],
        emitting: false, blendMode: 'ADD',
      }).setDepth(22);
      burst.explode(42);
      this.time.delayedCall(950, () => burst.destroy());
      this.cameras.main.shake(220, 0.006);
    } else if (ev.type === 'winner') {
      const confetti = this.add.particles(ev.x, ev.y - 30, 'dot', {
        speed: { min: 120, max: 380 }, angle: { min: 200, max: 340 },
        gravityY: 420, lifespan: 1500, quantity: 90,
        scale: { start: 1, end: 0.3 },
        tint: [0xffd166, 0xff7a29, 0x22d3ee, 0xa78bfa, 0x4ade80],
        emitting: false,
      }).setDepth(45);
      confetti.explode(90);
      this.time.delayedCall(1800, () => confetti.destroy());
    }
  }

  update(time) {
    const state = this.bridge.state;
    if (!state) return;

    for (const ev of this.bridge.events.splice(0)) this.handleEvent(ev);

    if (state.arenaRadius !== this.lastRadius) {
      this.lastRadius = state.arenaRadius;
      this.drawSafeRing(state.arenaRadius);
    }

    const seen = new Set();
    for (const fighter of state.fighters) {
      seen.add(fighter.id);
      let view = this.fighters.get(fighter.id);
      if (!view || view.characterId !== fighter.characterId) {
        if (view) view.container.destroy();
        view = this.makeFighterView(fighter);
      }
      const { container, body } = view;
      // Smooth interpolation toward the authoritative position.
      container.x += (fighter.x - container.x) * 0.38;
      container.y += (fighter.y - container.y) * 0.38;
      container.setDepth(10 + container.y / 100);
      const bob = fighter.moving && fighter.alive ? Math.sin(time / 85) * 3 : Math.sin(time / 420) * 1.4;
      body.y = bob;
      body.rotation = fighter.moving && fighter.alive ? fighter.dirX * 0.12 : 0;
      const flashing = time < view.flashUntil;
      body.setAlpha(flashing ? 0.45 : 1);
      if (!fighter.alive && !view.dead) {
        view.dead = true;
        this.tweens.add({ targets: container, alpha: 0.32, angle: 78, scale: 0.85, duration: 420 });
        view.name.setText(`💀 ${fighter.name}`);
      }
      if (fighter.alive && view.dead) {
        view.dead = false;
        container.setAlpha(1).setAngle(0).setScale(1);
        view.name.setText(fighter.name);
      }
      this.drawHpBar(view, fighter);
    }
    for (const [id, view] of this.fighters) {
      if (!seen.has(id)) { view.container.destroy(); this.fighters.delete(id); }
    }

    if (state.state === 'countdown') {
      this.countdownText.setText(state.countdown > 0 ? String(state.countdown) : 'FIGHT!');
      this.bannerText.setText('⚔️ GET READY ⚔️');
    } else if (state.state === 'playing') {
      this.countdownText.setText('');
      this.bannerText.setText(state.arenaRadius < ARENA.radius - 2 ? '🔥 THE RING IS SHRINKING! 🔥' : '');
    } else if (state.state === 'finished') {
      this.countdownText.setText('');
      this.bannerText.setText('🏆 BATTLE OVER 🏆');
    }
  }
}
