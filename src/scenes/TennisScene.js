/**
 * TennisScene.js — the ZERO-G TENNIS CHAMPIONSHIP vs. Vexo (GDD final section).
 *
 * Angled top-down court. Kai plays the bottom half, Vexo the top.
 * The ball lives in 3D: (x, y) on the court floor plus height z, so it can arc,
 * bounce and cast a shadow. Rules: first to 3 points wins a game, best of 3 games.
 *
 * SWING TIMING decides direction (Space):
 *   early (ball still in front of you)  → CROSS-COURT
 *   on time                              → CENTER
 *   late (ball almost past you)          → DOWN THE LINE
 *
 * Stats help (same StatSystem as the rest of the game):
 *   NAVIGATION  court speed = 90 + 4 × NAV
 *   PERCEPTION  ≥4: landing marker for Vexo's shots (≥7: shows sooner)
 *   SCIENCE     ≥5: hold Space for a curving SPIN shot
 *   ENGINEERING faster swing recovery (0.40 − 0.02 × ENG seconds)
 *   EMPATHY     talk Vexo into giving you a 1-point head start (in the dialogue)
 * Space twists: gravity switches to LOW every few rallies; FROST (press F,
 * once per game, if Orra is in your crew) slows the ball; star targets on
 * Vexo's side light up a constellation on the ceiling.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt, shadowTxt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { npcFrame } from '../art/world.js';
import { makeKaiTexture } from '../art/ArtFactory.js';
import { GAME_W, GAME_H } from '../config.js';

const COURT = { left: 120, right: 360, top: 42, bottom: 252, net: 147 };
const CHEERS = {
  bolt: ['GO CADET GO! I made a sign! It says GO!', 'That was a 10/10 swing! I am also the judge now.', 'Beep boop! (That is robot for WOW.)'],
  orra: ['Steady, little cadet. Like the tide.', 'Watch the shadow, not the ball.'],
  quill: ['Hoo! Footnote: that was MAGNIFICENT.', 'Angle of incidence! Beautiful physics!'],
};

/** Who wins a game/match from the current score (pure, unit-testable). */
export const gameWinner = (a, b, to = 3) => (a >= to ? 'kai' : b >= to ? 'vexo' : null);

export class TennisScene extends Phaser.Scene {
  constructor() { super('TennisScene'); }

  init(d) { this.mode = d?.mode ?? 'match'; this.from = d?.from ?? 'Level1'; }

  create() {
    this.inputs = new InputSystem(this);
    makeKaiTexture(this, G.state.player.suit, G.state.player.visor);
    Audio.playMusic('encounter');
    this.cameras.main.setBackgroundColor(0x0b0e2a);
    this.drawArena();
    const band = G.inventory.has('sweatband') ? 1 : 0;
    this.stat = {
      speed: 90 + 4 * (G.stats.effective('NAV') + band),
      per: G.stats.effective('PER') + band,
      spin: G.stats.effective('SCI') + band >= 5,
      recover: Math.max(0.16, 0.4 - 0.02 * (G.stats.effective('ENG') + band)),
    };
    this.diff = this.mode === 'practice' ? 0 : this.mode === 'legend' ? 3 : 1;

    // Players
    this.kai = this.add.sprite(240, COURT.bottom - 6, 'kai', 4).setOrigin(0.5, 1);
    this.kaiShadow = this.add.ellipse(240, COURT.bottom - 6, 12, 4, 0x000000, 0.4);
    const vexoKey = this.mode === 'practice' ? null : 'vexo';
    this.vexo = vexoKey ? this.add.sprite(240, COURT.top + 14, 'npcs', npcFrame('vexo')).setOrigin(0.5, 1) : this.add.sprite(240, COURT.top + 14, 'bolt', 0).setOrigin(0.5, 1).setScale(1.5).setTint(0xffb36b);
    this.vexoShadow = this.add.ellipse(240, COURT.top + 14, 12, 4, 0x000000, 0.4);
    this.racket = this.add.rectangle(0, 0, 3, 9, 0xffd447).setOrigin(0.5, 1).setVisible(false);
    // Ball
    this.ballShadow = this.add.ellipse(0, 0, 6, 3, 0x000000, 0.5);
    this.ballSprite = this.add.circle(0, 0, 3, 0xe9ff70).setStrokeStyle(1, 0x0b0e2a);
    this.marker = this.add.circle(0, 0, 6).setStrokeStyle(1, 0xff9f6b).setVisible(false);
    this.trail = [];

    // Score + UI
    this.scoreText = shadowTxt(this, 8, 6, '');
    this.gameText = shadowTxt(this, GAME_W - 8, 6, '', { originX: 1 });
    this.banner = txt(this, GAME_W / 2, 120, '', { originX: 0.5, scale: 2, color: UI.accent }).setDepth(50);
    this.cheer = txt(this, GAME_W / 2, GAME_H - 13, '', { originX: 0.5, color: 0x9fe4ff }).setDepth(50);
    keyIcon(this, 6, GAME_H - 20, 'SPACE'); txt(this, 30, GAME_H - 17, this.stat.spin ? 'Swing (hold = spin)' : 'Swing', { color: UI.dim });
    if (G.state.party.includes('orra')) { keyIcon(this, 150, GAME_H - 20, 'F'); txt(this, 167, GAME_H - 17, 'Frost slow (1/game)', { color: UI.dim }); }

    this.score = { kai: G.flag('tennisLead') && this.mode === 'match' ? 1 : 0, vexo: 0 };
    this.games = { kai: 0, vexo: 0 };
    this.gameNo = 1;
    this.pointsPlayed = 0;
    this.lowG = false;
    this.frostLeft = 1;
    this.starsLit = G.state.flags.tennisStars ?? 0;
    this.placeTargets();
    this.updateScore();
    if (this.score.kai) this.flash('Vexo gives you a 1-point head start!');
    this.time.delayedCall(1200, () => this.serve('vexo'));
  }

  drawArena() {
    const g = this.add.graphics();
    // Ceiling constellation (lights up as you hit star targets)
    this.ceiling = [];
    const pts = [[60, 30], [80, 18], [100, 34], [400, 20], [420, 36], [440, 22], [430, 50]];
    pts.forEach(([x, y]) => this.ceiling.push(this.add.star(x, y, 4, 1.5, 4, 0x3a2a6b)));
    for (let i = 0; i < 70; i++) g.fillStyle(0x8c93c8, Math.random() * 0.6).fillRect(Math.random() * GAME_W, Math.random() * GAME_H, 1, 1);
    // Court (slight perspective: narrower at the top)
    g.fillStyle(0x1e6a5a, 1).fillPoints([{ x: COURT.left + 14, y: COURT.top }, { x: COURT.right - 14, y: COURT.top }, { x: COURT.right, y: COURT.bottom }, { x: COURT.left, y: COURT.bottom }], true);
    g.lineStyle(1, 0xf2f0ff, 0.9).strokePoints([{ x: COURT.left + 14, y: COURT.top }, { x: COURT.right - 14, y: COURT.top }, { x: COURT.right, y: COURT.bottom }, { x: COURT.left, y: COURT.bottom }], true);
    g.lineBetween(240, COURT.top, 240, COURT.bottom);
    // Net
    g.fillStyle(0xf2f0ff, 1).fillRect(COURT.left - 4, COURT.net - 1, COURT.right - COURT.left + 8, 2);
    g.fillStyle(0xf2f0ff, 0.3).fillRect(COURT.left - 4, COURT.net - 7, COURT.right - COURT.left + 8, 6);
    // Stands with the crew cheering
    g.fillStyle(0x1b2150, 1).fillRect(10, 90, 90, 120).fillRect(380, 90, 90, 120);
    let i = 0;
    for (const id of G.state.party) {
      const x = i % 2 ? 420 : 50, y = 120 + Math.floor(i / 2) * 40;
      if (id === 'bolt') this.add.image(x, y, 'bolt', 0).setScale(1);
      else if (id === 'orra') this.add.image(x, y, 'orra', 0).setScale(0.75);
      else if (id === 'quill') this.add.image(x, y, 'npcs', npcFrame('quill'));
      i++;
    }
    this.add.image(420, 200, 'npcs', npcFrame('pip')); this.add.image(50, 200, 'npcs', npcFrame('mib'));
  }

  placeTargets() {
    this.targets?.forEach((t) => t.destroy());
    this.targets = [0, 1, 2].map(() => {
      const t = this.add.star(Phaser.Math.Between(COURT.left + 30, COURT.right - 30), Phaser.Math.Between(COURT.top + 20, COURT.net - 30), 5, 3, 7, 0xffd447, 0.85);
      this.tweens.add({ targets: t, angle: 72, duration: 1500, repeat: -1 });
      return t;
    });
  }

  flash(s, color = UI.accent) {
    this.banner.setText(s).setTint(color).setAlpha(1).setScale(2);
    this.tweens.killTweensOf(this.banner);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 1100, duration: 400 });
  }

  updateScore() {
    this.scoreText.setText(`YOU ${this.score.kai}  -  ${this.score.vexo} ${this.mode === 'practice' ? 'TRAINER' : 'VEXO'}`);
    this.gameText.setText(`GAME ${this.gameNo}   Games ${this.games.kai}-${this.games.vexo}${this.lowG ? '   LOW GRAVITY' : ''}`);
  }

  // ------------------------------------------------------------ ball control
  /** Launch the ball from (x, y) toward a target spot on the other side. */
  launch(x, y, tx, ty, power = 1, spin = 0) {
    const g = this.lowG ? 120 : 300;
    const speedScale = this.lowG ? 0.7 : 1;
    const dist = Math.hypot(tx - x, ty - y);
    const t = (dist / (170 * power)) / speedScale; // flight time
    this.ball = { x, y, z: 10, vx: (tx - x) / t, vy: (ty - y) / t, vz: (g * t) / 2 + 4, g, spin, bounces: 0, side: ty < COURT.net ? 'vexo' : 'kai', lastHit: y > COURT.net ? 'kai' : 'vexo', landX: tx, landY: ty, slow: 1 };
    this.marker.setVisible(false);
    if (this.ball.side === 'kai' && this.stat.per >= 4) this.marker.setPosition(tx, ty).setVisible(true).setAlpha(this.stat.per >= 7 ? 1 : 0.6);
  }

  serve(who) {
    this.rallyOver = false;
    this.server = who;
    this.pointsPlayed++;
    // Space twist: low gravity every 3rd point.
    const low = this.pointsPlayed % 3 === 0;
    if (low !== this.lowG) { this.lowG = low; this.flash(low ? 'LOW GRAVITY!' : 'NORMAL GRAVITY', 0x9fe4ff); }
    this.updateScore();
    if (who === 'vexo') {
      const quad = this.gameNo === 3 || this.mode === 'legend';
      this.vexo.x = 240;
      const go = () => this.launch(this.vexo.x, COURT.top + 14, Phaser.Math.Between(COURT.left + 25, COURT.right - 25), COURT.bottom - 30, quad ? 1.35 : 1 + this.diff * 0.1);
      if (quad) {
        // Quad-arm serve: four wind-ups, only the glowing one is real.
        let n = 0;
        this.flash('QUAD-ARM SERVE!', 0xff8fc7);
        this.time.addEvent({ delay: 260, repeat: 3, callback: () => { n++; this.vexo.setTint(n === 4 ? 0xffd447 : 0xffffff); this.tweens.add({ targets: this.vexo, scaleX: 1.3, duration: 100, yoyo: true }); if (n === 4) { this.vexo.clearTint(); go(); } } });
      } else this.time.delayedCall(500, go);
    } else {
      this.kai.x = 240;
      this.ball = { x: 240, y: COURT.bottom - 10, z: 18, vx: 0, vy: 0, vz: 0, g: 0, bounces: 0, side: 'kai', waitingServe: true, slow: 1 };
      this.flash('YOUR SERVE: press SPACE', UI.text);
    }
  }

  swing() {
    if (this.swingUntil > this.time.now || this.recoverUntil > this.time.now) return;
    this.swingUntil = this.time.now + 220;
    this.recoverUntil = this.time.now + 220 + this.stat.recover * 1000;
    this.swingHeld = this.time.now;
    this.racket.setVisible(true);
    Audio.sfx('move');
  }

  tryHit() {
    const b = this.ball;
    if (!b || this.rallyOver || b.side !== 'kai' || b.lastHit === 'kai' && !b.waitingServe) return;
    if (this.swingUntil < this.time.now) return;
    if (b.waitingServe) {
      b.waitingServe = false;
      this.launch(this.kai.x, this.kai.y - 4, Phaser.Math.Between(COURT.left + 30, COURT.right - 30), COURT.top + 30, 1.1);
      Audio.sfx('push');
      return;
    }
    const dx = b.x - this.kai.x, dy = b.y - this.kai.y;
    if (Math.abs(dx) > 18 || dy > 8 || dy < -26 || b.z > 34) return;
    // Timing → direction
    let tx, label;
    if (dy < -12) { tx = this.kai.x < 240 ? COURT.right - 25 : COURT.left + 25; label = 'CROSS-COURT'; }
    else if (dy < -4) { tx = 240 + Phaser.Math.Between(-30, 30); label = 'CENTER'; }
    else { tx = this.kai.x < 240 ? COURT.left + 22 : COURT.right - 22; label = 'DOWN THE LINE'; }
    const spin = this.stat.spin && this.inputs.isDown('element') && this.time.now - this.swingHeld > 120 ? (tx < 240 ? 90 : -90) : 0;
    const ty = Phaser.Math.Between(COURT.top + 18, COURT.net - 26);
    this.launch(b.x, b.y, tx, ty, 1.1 + this.diff * 0.03, spin);
    this.ball.lastHit = 'kai';
    this.rallyHits = (this.rallyHits ?? 0) + 1;
    Audio.sfx('push');
    this.cameras.main.shake(60, 0.003);
    const t = txt(this, this.kai.x, this.kai.y - 34, spin ? `${label} + SPIN` : label, { originX: 0.5, color: 0xffd447 });
    this.tweens.add({ targets: t, y: t.y - 10, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    if (Math.random() < 0.3) this.say();
  }

  say() {
    const crew = G.state.party.filter((p) => CHEERS[p]);
    const who = Phaser.Utils.Array.GetRandom(crew);
    if (who) this.cheer.setText(`${who.toUpperCase()}: ${Phaser.Utils.Array.GetRandom(CHEERS[who])}`);
  }

  vexoAI(dt) {
    const b = this.ball;
    const reaction = [0.45, 0.35, 0.28, 0.2][Math.min(3, this.diff + this.gameNo - 1)];
    const speed = [60, 85, 100, 120][Math.min(3, this.diff + this.gameNo - 1)];
    let target = 240;
    if (b && b.side === 'vexo' && b.lastHit === 'kai' && this.time.now > (this.reactAt ?? 0)) target = b.landX + (b.vx / Math.max(1, Math.abs(b.vy))) * 10;
    const dx = Phaser.Math.Clamp(target - this.vexo.x, -speed * dt, speed * dt);
    this.vexo.x = Phaser.Math.Clamp(this.vexo.x + dx, COURT.left + 10, COURT.right - 10);
    this.vexo.y = COURT.top + 14;
    if (!b || this.rallyOver || b.side !== 'vexo' || b.lastHit !== 'kai') return;
    if (this.reactAt === undefined || this.reactFor !== b) { this.reactFor = b; this.reactAt = this.time.now + reaction * 1000; }
    const close = Math.abs(b.x - this.vexo.x) < 16 && Math.abs(b.y - this.vexo.y) < 14 && b.z < 30;
    if (close) {
      const missChance = [0.35, 0.2, 0.12, 0.06][Math.min(3, this.diff + this.gameNo - 1)];
      if (Math.random() < missChance) { b.lastHit = 'whiff'; this.flash('WHIFF!', 0x5cf2a1); return; }
      const tx = this.kai.x < 240 ? Phaser.Math.Between(260, COURT.right - 25) : Phaser.Math.Between(COURT.left + 25, 220);
      this.launch(b.x, b.y, tx, Phaser.Math.Between(COURT.net + 30, COURT.bottom - 20), 1 + this.diff * 0.08 + (this.gameNo - 1) * 0.06);
      this.ball.lastHit = 'vexo';
      Audio.sfx('push');
    }
  }

  updateBall(dt) {
    const b = this.ball;
    if (!b || b.waitingServe || this.rallyOver) {
      if (b?.waitingServe) { b.x = this.kai.x + 6; b.y = this.kai.y - 6; }
      return;
    }
    const s = b.slow;
    b.x += b.vx * dt * s; b.y += b.vy * dt * s;
    if (b.spin) b.vx += b.spin * dt;
    b.vz -= b.g * dt * s; b.z += b.vz * dt * s;
    const newSide = b.y < COURT.net ? 'vexo' : 'kai';
    if (newSide !== b.side) { b.side = newSide; b.bounces = 0; if (newSide === 'kai' && this.stat.per >= 4) this.marker.setPosition(b.landX, b.landY).setVisible(true); }
    if (b.z <= 0) {
      b.z = 0; b.vz = Math.abs(b.vz) * 0.55; b.bounces++;
      Audio.sfx('blip', 300);
      this.marker.setVisible(false);
      const inX = b.x > COURT.left - 4 && b.x < COURT.right + 4;
      if (b.bounces === 1 && !inX) return this.point(b.lastHit === 'kai' ? 'vexo' : 'kai', 'OUT!');
      // Star targets: a shot that lands on a star is an instant winner.
      if (b.bounces === 1 && b.side === 'vexo' && b.lastHit === 'kai') {
        const hit = this.targets.find((t) => Math.hypot(t.x - b.x, t.y - b.y) < 16);
        if (hit) return this.starShot(hit);
      }
      if (b.bounces >= 2) return this.point(b.side === 'kai' ? 'vexo' : 'kai', b.side === 'kai' ? 'Missed!' : 'Point!');
    }
    if (b.y > COURT.bottom + 16) return this.point('vexo', 'Missed!');
    if (b.y < COURT.top - 16) return this.point('kai', 'Past Vexo!');
  }

  starShot(t) {
    this.starsLit = Math.min(7, this.starsLit + 1);
    G.state.flags.tennisStars = this.starsLit;
    this.ceiling.slice(0, this.starsLit).forEach((c) => c.setFillStyle(0xffe066));
    this.tweens.add({ targets: t, scale: 3, alpha: 0, duration: 400, onComplete: () => t.destroy() });
    this.targets = this.targets.filter((x) => x !== t);
    Audio.jingle('discovery');
    this.point('kai', `STAR SHOT! (${this.starsLit}/7 stars lit)`);
  }

  point(winner, why) {
    if (this.rallyOver) return;
    this.rallyOver = true;
    this.rallyHits = 0;
    this.marker.setVisible(false);
    this.score[winner]++;
    this.flash(why, winner === 'kai' ? UI.good : 0xff9f6b);
    Audio.sfx(winner === 'kai' ? 'success' : 'fail');
    this.updateScore();
    const gw = gameWinner(this.score.kai, this.score.vexo);
    this.time.delayedCall(1300, () => {
      if (gw) return this.endGame(gw);
      this.serve(this.pointsPlayed % 2 ? 'kai' : 'vexo');
    });
  }

  endGame(winner) {
    this.games[winner]++;
    this.flash(winner === 'kai' ? `GAME ${this.gameNo}: YOU!` : `GAME ${this.gameNo}: VEXO`, winner === 'kai' ? UI.good : 0xff9f6b);
    if (this.games.kai >= 2 || this.games.vexo >= 2) return this.time.delayedCall(1500, () => this.endMatch(this.games.kai >= 2));
    this.gameNo++;
    this.score = { kai: 0, vexo: 0 };
    this.frostLeft = 1;
    this.placeTargets();
    this.time.delayedCall(1600, () => this.serve('vexo'));
  }

  endMatch(won) {
    Audio.stopMusic();
    if (won) { Audio.jingle('shard'); this.flash('YOU WIN THE MATCH!', UI.accent); }
    else { this.flash('VEXO WINS... THIS TIME', 0xff9f6b); }
    this.time.delayedCall(1800, () => {
      this.scene.start(this.from, { room: 'rec_deck', spawn: 'court', tennis: { won, mode: this.mode } });
    });
  }

  useFrost() {
    if (!G.state.party.includes('orra') || this.frostLeft <= 0 || !this.ball || this.ball.waitingServe) return;
    this.frostLeft--;
    this.ball.slow = 0.35;
    Audio.sfx('frost');
    this.flash('FROST!', 0x9fe4ff);
    this.ballSprite.setFillStyle(0x9fe4ff);
    this.time.delayedCall(1500, () => { if (this.ball) this.ball.slow = 1; this.ballSprite.setFillStyle(0xe9ff70); });
  }

  update(_t, delta) {
    const dt = Math.min(0.05, delta / 1000);
    const v = this.inputs.moveVector();
    this.kai.x = Phaser.Math.Clamp(this.kai.x + v.x * this.stat.speed * dt, COURT.left - 10, COURT.right + 10);
    this.kai.y = Phaser.Math.Clamp(this.kai.y + v.y * this.stat.speed * dt, COURT.net + 16, COURT.bottom + 6);
    this.kai.setFrame(v.x > 0 ? 8 : v.x < 0 ? 12 : 4);
    if (this.inputs.justDown('element')) { this.swing(); }
    if (this.inputs.justDown('ability')) this.useFrost();
    this.tryHit();
    if (this.swingUntil < this.time.now) this.racket.setVisible(false);
    this.racket.setPosition(this.kai.x + 7, this.kai.y - 8).setAngle(this.swingUntil > this.time.now ? -60 + ((this.swingUntil - this.time.now) / 220) * 120 : 0);
    this.vexoAI(dt);
    this.updateBall(dt);
    const b = this.ball;
    if (b) {
      this.ballShadow.setPosition(b.x, b.y);
      this.ballSprite.setPosition(b.x, b.y - b.z).setDepth(b.y);
      this.ballShadow.setScale(Math.max(0.4, 1 - b.z / 80));
    }
    this.kai.setDepth(this.kai.y); this.vexo.setDepth(this.vexo.y);
    this.kaiShadow.setPosition(this.kai.x, this.kai.y);
    this.vexoShadow.setPosition(this.vexo.x, this.vexo.y);
    if (this.inputs.justDown('pause')) this.endMatch(false);
  }
}
