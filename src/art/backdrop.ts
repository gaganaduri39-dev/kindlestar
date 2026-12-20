/**
 * backdrop.ts — the sky behind every scene: layered stars that drift at
 * different speeds, far dust clouds, the Sun as one bright star, and the Visitor
 * as a violet glint sending out slow rings.
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';

export function starfield(scene: Phaser.Scene, opts: { visitor?: { x: number; y: number }; sun?: { x: number; y: number }; fixed?: boolean } = {}): void {
  // `fixed` pins the sky to the screen, for scenes whose camera scrolls.
  const before = scene.children.list.length;
  scene.cameras.main.setBackgroundColor(COLORS.bg);
  scene.add.image(0, 0, 'dust').setOrigin(0).setDepth(-10);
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
  if (opts.visitor) visitorStar(scene, opts.visitor.x, opts.visitor.y, 2, -8);
  if (opts.fixed) for (const o of scene.children.list.slice(before)) (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor(0);
}

/**
 * The Visitor up close: the seed ark itself, its seeds pulsing, drifting gently
 * up and down, with its signal rings spreading behind it. `size` picks the
 * small drawing (36 pixels long) or the large one (132).
 */
export function visitorShip(scene: Phaser.Scene, x: number, y: number, scale: number, depth: number, rings = true, size: 'small' | 'big' = 'small'): Phaser.GameObjects.Sprite[] {
  const made: Phaser.GameObjects.Sprite[] = [];
  if (rings) made.push(scene.add.sprite(x, y, 'ping').setScale(size === 'big' ? 3 : scale * 1.5).setDepth(depth).play('visitor-ping'));
  const ship = scene.add.sprite(x, y, size === 'big' ? 'visitor_big' : 'visitor_ship').setScale(scale).setDepth(depth).play(size === 'big' ? 'visitor-big-pulse' : 'visitor-pulse');
  scene.tweens.add({ targets: ship, y: y - (size === 'big' ? 2 : scale), duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  made.push(ship);
  return made;
}

/** The Visitor far away: a twinkling glint with broken rings spreading from it. Both are stepped sprite animations. */
export function visitorStar(scene: Phaser.Scene, x: number, y: number, scale: number, depth: number): Phaser.GameObjects.Sprite[] {
  const ping = scene.add.sprite(x, y, 'ping').setScale(scale).setDepth(depth).play('visitor-ping');
  const glint = scene.add.sprite(x, y, 'visitor').setScale(scale).setDepth(depth).play('visitor-twinkle');
  return [ping, glint];
}
