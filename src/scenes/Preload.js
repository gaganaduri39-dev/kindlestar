/**
 * Preload.js — loads every asset behind an animated pixel-art loading screen.
 *
 * The idea comes from the story: Bolt is bringing the six star shards home.
 *   - The Kindlestar sits at the top. Each of its six points lights up as the
 *     load passes another sixth, with a little shard flying in from the dark.
 *   - Bolt hovers along a segmented progress bar, riding its leading edge.
 *   - When everything is in, the core ignites, a ring of sparks bursts out,
 *     and the game fades to the title screen.
 * A visible, moving loader matters: a blank screen for even 3 seconds makes
 * people think a game is broken.
 *
 * Shown progress chases the real progress at a capped speed, so a fast local
 * load still plays the whole animation (about 1.3 s) instead of flickering.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { GAME_W, GAME_H } from '../config.js';
import MAPS from '../data/maplist.json';
import { makeStarfield } from './Title.js';
import { starPixels, STAR_COLORS, litColor } from '../art/kindlestar.js';

const R = 26;                       // star tip radius (pixels)
const STAR_X = GAME_W / 2, STAR_Y = 84;
const SEGS = 30, SEG_W = 5, GAP = 1;
const BAR_W = SEGS * (SEG_W + GAP) - GAP, BAR_Y = 182, BAR_X = Math.round((GAME_W - BAR_W) / 2);
const MAX_SPEED = 0.9;              // shown progress per second (full bar ≈ 1.1 s minimum)
const LINES = [
  'Waking up Bolt...', 'Charging the Star Lens...', 'Polishing the mirrors...',
  'Untangling the circuits...', 'Teaching the Chimelings a new song...', 'Freezing a few ice bridges...',
];

/** Paints a set of star pixels into a new canvas texture. */
function starTexture(scene, key, pixels, colorOf) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, R * 2 + 1, R * 2 + 1);
  const ctx = tex.getContext();
  for (const p of pixels) { ctx.fillStyle = colorOf(p); ctx.fillRect(p.x, p.y, 1, 1); }
  tex.refresh();
}

export class Preload extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    this.cameras.main.setBackgroundColor(UI.bg);
    this.target = 0;
    this.shown = 0;
    this.lit = 0;
    this.finished = false;

    makeStarfield(this, 110);
    this.buildStar();
    this.buildBar();

    this.title = txt(this, GAME_W / 2, 124, 'KINDLESTAR', { scale: 2, originX: 0.5, color: UI.text }).setAlpha(0);
    this.tweens.add({ targets: this.title, alpha: 1, duration: 500 });
    this.status = txt(this, GAME_W / 2, BAR_Y + 14, LINES[0], { originX: 0.5, color: UI.dim });
    this.pct = txt(this, BAR_X + BAR_W + 8, BAR_Y - 3, '0%', { color: UI.dim });

    this.load.on('progress', (p) => { this.target = p; });
    this.events.on('update', (_t, dt) => this.tick(dt));

    this.load.setPath('assets/');
    this.load.image('tiles', 'sprites/tiles.png');
    this.load.spritesheet('props', 'sprites/props.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('portraits', 'sprites/portraits.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('world', 'sprites/world.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('npcs', 'sprites/npcs.png', { frameWidth: 16, frameHeight: 24 });
    this.load.spritesheet('critters', 'sprites/critters.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('orra', 'sprites/orra.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('murmur', 'sprites/murmur.png', { frameWidth: 32, frameHeight: 32 });
    for (const m of MAPS) this.load.tilemapTiledJSON(m, `maps/${m}.json`);
  }

  create() {
    this.target = 1;
    this.loaded = true;
  }

  // ---------------------------------------------------------------- building
  buildStar() {
    const px = starPixels(R, 14);
    starTexture(this, 'ks_base', px, (p) => (p.edge ? STAR_COLORS.unlitEdge : p.core ? STAR_COLORS.unlitCore : STAR_COLORS.unlitFill));
    for (let i = 0; i < 6; i++) starTexture(this, `ks_shard${i}`, px.filter((p) => p.shard === i && !p.core), litColor);
    starTexture(this, 'ks_core', px.filter((p) => p.core), (p) => (p.t < 0.2 ? STAR_COLORS.coreLit : STAR_COLORS.litInner));
    const x = STAR_X - R, y = STAR_Y - R;
    this.add.image(x, y, 'ks_base').setOrigin(0);
    this.shards = [...Array(6)].map((_, i) => this.add.image(x, y, `ks_shard${i}`).setOrigin(0).setAlpha(0));
    this.core = this.add.image(x, y, 'ks_core').setOrigin(0).setAlpha(0);
    // The faint core "breathes" while it waits for the shards.
    this.coreHint = this.add.rectangle(STAR_X, STAR_Y, 3, 3, 0xffe066).setAlpha(0.25);
    this.tweens.add({ targets: this.coreHint, alpha: 0.7, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  buildBar() {
    const frame = this.add.graphics();
    frame.fillStyle(0x0b0e2a, 1).fillRect(BAR_X - 3, BAR_Y - 3, BAR_W + 6, 12);
    frame.lineStyle(1, 0x5a64a8, 1).strokeRect(BAR_X - 2.5, BAR_Y - 2.5, BAR_W + 5, 11);
    frame.fillStyle(0x1b2150, 1);
    for (let i = 0; i < SEGS; i++) frame.fillRect(BAR_X + i * (SEG_W + GAP), BAR_Y, SEG_W, 6);
    this.barFill = this.add.graphics();
    this.bolt = this.add.sprite(BAR_X, BAR_Y - 20, 'bolt', 0).setScale(2);
    if (!this.anims.exists('bolt-hover')) this.anims.create({ key: 'bolt-hover', frames: this.anims.generateFrameNumbers('bolt', { frames: [0, 1] }), frameRate: 8, repeat: -1 });
    this.bolt.play('bolt-hover');
  }

  // ---------------------------------------------------------------- animation
  tick(dt) {
    const now = this.time.now;
    if (this.shown < this.target) this.shown = Math.min(this.target, this.shown + (MAX_SPEED * dt) / 1000);

    // Segmented bar: filled segments are gold, the newest one flickers white.
    const filled = Math.floor(this.shown * SEGS);
    this.barFill.clear();
    for (let i = 0; i < filled; i++) {
      const head = i === filled - 1 && !this.finished;
      this.barFill.fillStyle(head && Math.floor(now / 90) % 2 ? 0xf2f0ff : i % 2 ? 0xffd447 : 0xffe066, 1);
      this.barFill.fillRect(BAR_X + i * (SEG_W + GAP), BAR_Y, SEG_W, 6);
      this.barFill.fillStyle(0xffe3b8, 1).fillRect(BAR_X + i * (SEG_W + GAP), BAR_Y, SEG_W, 1); // top shine
    }

    // Bolt rides the leading edge and bobs one pixel at a time.
    const edgeX = BAR_X + Math.max(filled, 1) * (SEG_W + GAP) - GAP;
    this.bolt.x = Math.round(Phaser.Math.Clamp(edgeX, BAR_X + 6, BAR_X + BAR_W - 6));
    this.bolt.y = BAR_Y - 20 + Math.round(Math.sin(now / 180));

    this.pct.setText(`${Math.floor(this.shown * 100)}%`);
    const line = LINES[Math.min(LINES.length - 1, Math.floor(this.shown * LINES.length))];
    if (this.status.text !== line && !this.finished) this.status.setText(line);

    // A shard lights for every sixth of the load.
    while (this.lit < 6 && this.shown >= (this.lit + 1) / 6 - 0.001) this.lightShard(this.lit++);

    if (this.loaded && this.shown >= 1 && !this.finished) this.finish();
  }

  /** The star point lights up on time, while a little shard streaks in from the dark to meet it. */
  lightShard(i) {
    const a = (i * Math.PI * 2) / 6 - Math.PI / 2;
    const tipX = STAR_X + Math.cos(a) * (R - 6), tipY = STAR_Y + Math.sin(a) * (R - 6);
    const fromX = STAR_X + Math.cos(a) * 70, fromY = STAR_Y + Math.sin(a) * 52;
    this.tweens.add({ targets: this.shards[i], alpha: 1, duration: 140 });
    const spark = this.add.rectangle(Math.round(fromX), Math.round(fromY), 2, 2, 0xffe066);
    this.tweens.add({ targets: spark, x: tipX, y: tipY, duration: 140, ease: 'Quad.In',
      onUpdate: () => { spark.x = Math.round(spark.x); spark.y = Math.round(spark.y); },
      onComplete: () => { spark.destroy(); this.burst(tipX, tipY, 4, 0xffe066, 10); } });
  }

  /** Pixel sparks flying outward from a point. */
  burst(x, y, n, color, dist) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.4;
      const p = this.add.rectangle(Math.round(x), Math.round(y), 1, 1, color);
      this.tweens.add({ targets: p, x: Math.round(x + Math.cos(a) * dist), y: Math.round(y + Math.sin(a) * dist), alpha: 0, duration: 380, ease: 'Quad.Out', onComplete: () => p.destroy() });
    }
  }

  /** All six shards are home: ignite the core, burst, then go to the title. */
  finish() {
    this.finished = true;
    this.time.delayedCall(320, () => {
      this.coreHint.destroy();
      this.core.setAlpha(1);
      this.burst(STAR_X, STAR_Y, 16, 0xf2f0ff, 34);
      this.burst(STAR_X, STAR_Y, 10, 0xffd447, 22);
      this.cameras.main.flash(180, 255, 240, 200);
      this.status.setText('All shards home!').setTint(UI.accent);
      this.tweens.add({ targets: this.bolt, y: this.bolt.y - 6, duration: 140, yoyo: true, ease: 'Quad.Out' });
      this.time.delayedCall(520, () => {
        this.cameras.main.fadeOut(260, 11, 14, 42);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Title'));
      });
    });
  }
}
