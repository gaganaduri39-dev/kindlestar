/**
 * Bolt.js — the tiny robot companion who floats along behind Kai.
 *
 * Follow behavior: Bolt eases toward a spot just behind Kai (based on the way
 * Kai is facing) using smooth interpolation, and bobs up and down on a sine
 * wave so it feels like it's hovering. No physics body; Bolt never blocks Kai.
 */
import Phaser from 'phaser';

export class Bolt extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'bolt', 0);
    scene.add.existing(this);
    this.setOrigin(0.5, 1);
    this.following = null;
    this.t = Math.random() * 10;
    this.baseY = y;
    if (!scene.anims.exists('bolt-hover')) {
      scene.anims.create({ key: 'bolt-hover', frames: scene.anims.generateFrameNumbers('bolt', { frames: [0, 1] }), frameRate: 6, repeat: -1 });
    }
    this.play('bolt-hover');
    this.shadow = scene.add.ellipse(x, y + 2, 8, 3, 0x000000, 0.3);
  }

  /** Start following a target (Kai). */
  follow(target) { this.following = target; }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    this.t += delta / 1000;
    let gx = this.x, gy = this.baseY;
    if (this.following) {
      const f = this.following;
      const behind = { down: [-14, -6], up: [14, 8], right: [-16, -2], left: [16, -2] }[f.facing];
      gx = f.x + behind[0];
      gy = f.y + behind[1];
      // Ease toward the goal: move 6% of the remaining distance each frame (frame-rate independent).
      const k = 1 - Math.pow(0.94, delta / 16.67);
      this.x += (gx - this.x) * k;
      this.baseY += (gy - this.baseY) * k;
      this.setFlipX(f.x < this.x);
    }
    const bob = Math.sin(this.t * 4) * 2;
    this.y = Math.round(this.baseY - 6 + bob);
    this.x = Math.round(this.x * 10) / 10;
    this.setDepth(this.baseY);
    this.shadow.setPosition(Math.round(this.x), Math.round(this.baseY)).setDepth(this.baseY - 1);
  }
}
