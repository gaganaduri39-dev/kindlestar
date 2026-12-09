/**
 * backdrop.ts — the sky behind every scene: layered stars that drift at
 * different speeds, a faint band of the Milky Way, the Sun as one bright star,
 * and the Visitor as a violet point sending out slow rings.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';

export function starfield(scene: Phaser.Scene, opts: { visitor?: { x: number; y: number }; sun?: { x: number; y: number }; fixed?: boolean } = {}): void {
  // `fixed` pins the sky to the screen, for scenes whose camera scrolls.
  const before = scene.children.list.length;
  scene.cameras.main.setBackgroundColor(COLORS.bg);
  // A soft band of colour across the sky.
  const band = scene.add.graphics().setDepth(-10);
  for (let i = 0; i < 26; i++) {
    band.fillStyle(i % 2 ? 0x2a2f7a : 0x3a2a6b, 0.05 + 0.012 * (13 - Math.abs(13 - i)));
    band.fillRect(0, 60 + i * 5 + Math.round(Math.sin(i) * 3), GAME_W, 6);
  }
  const stars: { r: Phaser.GameObjects.Rectangle; speed: number }[] = [];
  for (let i = 0; i < 150; i++) {
    const layer = i % 3; // far, middle, near
    const tint = [0x8f96c4, 0xf4f1ff, 0xffe9a8][layer]!;
    const r = scene.add.rectangle(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H), layer === 2 && i % 9 === 0 ? 2 : 1, layer === 2 && i % 9 === 0 ? 2 : 1, i % 11 === 0 ? COLORS.cyan : tint).setDepth(-9).setAlpha(0.25 + layer * 0.25);
    if (i % 4 === 0) scene.tweens.add({ targets: r, alpha: 0.1, duration: Phaser.Math.Between(700, 2200), yoyo: true, repeat: -1 });
    stars.push({ r, speed: 0.6 + layer * 1.4 });
  }
  scene.events.on(Phaser.Scenes.Events.UPDATE, (_t: number, dt: number) => {
    for (const s of stars) {
      s.r.x -= (s.speed * dt) / 1000;
      if (s.r.x < 0) s.r.x += GAME_W;
    }
  });
  if (opts.sun) {
    const { x, y } = opts.sun;
    scene.add.rectangle(x, y, 2, 2, 0xfff6d8).setDepth(-8);
    scene.add.rectangle(x - 2, y, 6, 1, 0xfff6d8, 0.5).setDepth(-8).setOrigin(0, 0);
    scene.add.rectangle(x, y - 2, 1, 6, 0xfff6d8, 0.5).setDepth(-8).setOrigin(0, 0);
  }
  if (opts.visitor) {
    const { x, y } = opts.visitor;
    const core = scene.add.rectangle(x, y, 3, 3, COLORS.violet).setDepth(-8);
    scene.tweens.add({ targets: core, alpha: 0.4, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    for (let i = 0; i < 3; i++) {
      const ring = scene.add.circle(x, y, 3).setStrokeStyle(1, COLORS.violet).setDepth(-8).setAlpha(0);
      scene.tweens.add({ targets: ring, radius: 26, alpha: { from: 0.6, to: 0 }, duration: 3000, delay: i * 1000, repeat: -1 });
    }
  }
  if (opts.fixed) for (const o of scene.children.list.slice(before)) (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor(0);
}
