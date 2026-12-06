/**
 * Player.js — Kai: movement, facing direction, and walk animation.
 *
 * Movement speed comes from the NAVIGATION stat (GDD §7.2):
 *   walk speed = 80 + 3 × NAV  pixels per second
 * Diagonal movement is normalized so moving diagonally isn't faster.
 *
 * The physics body is a small box at Kai's FEET (not the whole sprite), so Kai
 * can walk "in front of" walls and objects the way top-down games feel natural.
 */
import Phaser from 'phaser';
import { G } from '../systems/Game.js';

const DIRS = ['down', 'up', 'right', 'left'];

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'kai', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.facing = 'down';
    this.frozen = false; // true while talking / in menus

    this.setOrigin(0.5, 1);            // (x, y) is the point between Kai's feet
    this.body.setSize(10, 6);          // feet hitbox
    this.body.setOffset(3, 17);
    this.setCollideWorldBounds(true);

    Player.ensureAnims(scene);
    this.shadow = scene.add.ellipse(x, y - 1, 12, 4, 0x000000, 0.35);
  }

  /** Creates the walk/idle animations once per game. */
  static ensureAnims(scene) {
    if (scene.anims.exists('kai-walk-down')) return;
    DIRS.forEach((dir, d) => {
      const base = d * 4;
      scene.anims.create({ key: `kai-walk-${dir}`, frames: scene.anims.generateFrameNumbers('kai', { frames: [base + 1, base + 2, base + 3, base] }), frameRate: 8, repeat: -1 });
      scene.anims.create({ key: `kai-idle-${dir}`, frames: [{ key: 'kai', frame: base }] });
    });
  }

  get speed() { return 80 + 3 * G.stats.effective('NAV'); }

  /** Called every frame by the scene with the movement vector from InputSystem. */
  move(vec, dt = 1 / 60) {
    if (this.frozen) vec = { x: 0, y: 0 };
    const len = Math.hypot(vec.x, vec.y) || 1;
    const tx = (vec.x / len) * this.speed, ty = (vec.y / len) * this.speed;
    if (this.lowGravity) {
      // Low gravity: you accelerate and drift instead of stopping instantly.
      // Acceleration = 200 + 30 × NAVIGATION (GDD §7.2); Star Pilot perk reduces drift.
      const accel = 200 + 30 * G.stats.effective('NAV') + (G.xp.hasPerk('star_pilot') ? 120 : 0);
      const step = accel * dt;
      const ax = Phaser.Math.Clamp(tx - this.body.velocity.x, -step, step);
      const ay = Phaser.Math.Clamp(ty - this.body.velocity.y, -step, step);
      this.setVelocity(this.body.velocity.x + ax, this.body.velocity.y + ay);
    } else {
      this.setVelocity(tx, ty);
    }

    if (vec.x || vec.y) {
      // Face the direction of the strongest input; horizontal wins ties.
      if (Math.abs(vec.x) >= Math.abs(vec.y)) this.facing = vec.x > 0 ? 'right' : 'left';
      else this.facing = vec.y > 0 ? 'down' : 'up';
      this.anims.play(`kai-walk-${this.facing}`, true);
    } else {
      this.anims.play(`kai-idle-${this.facing}`, true);
    }
    this.setDepth(this.y);           // draw order by feet position: lower on screen = in front
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y) - 1).setDepth(this.y - 1);
  }

  /** A point a little in front of Kai, used to find what Kai is facing. */
  facingPoint(dist = 12) {
    const off = { down: [0, dist], up: [0, -dist - 6], right: [dist, -4], left: [-dist, -4] }[this.facing];
    return { x: this.x + off[0], y: this.y + off[1] };
  }
}
