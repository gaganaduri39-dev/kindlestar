/**
 * Logo.ts — puts the logo (src/art/logo.ts) on screen.
 *
 * WHAT: the word is two pictures stacked exactly on top of each other, one dark
 * and one lit. The lit one is cropped to a strip that starts at the I and
 * widens one letter at a time, so the light seems to spread from the star.
 * Then the Visitor's count ticks in underneath: 1, 2, 3, 5, 7.
 * WHY two modes: the full animation plays once, when the game starts (Boot);
 * the title screen shows the finished logo straight away so the menu is never
 * kept waiting.
 */
import Phaser from 'phaser';
import { EMBERS, LOGO, STAR_SIZE } from '../art/logo';
import { Sfx } from '../audio/sfx';
import { COLORS } from '../config';

export const LOGO_W = LOGO.w;
export const LOGO_H = LOGO.h;

/**
 * Draws the logo with its top-left corner at (x, y).
 * `kindle` plays the lighting animation; without it the logo is already lit.
 * `scale` must be a whole number so the pixels stay square.
 * Returns how long the animation takes, in milliseconds.
 */
export function showLogo(scene: Phaser.Scene, x: number, y: number, kindle = false, scale = 1): number {
  const half = (STAR_SIZE - 1) / 2;
  scene.add.image(x, y, 'logo_unlit').setOrigin(0).setScale(scale);
  scene.add.image(x, y, 'logo_rule').setOrigin(0).setScale(scale);
  const lit = scene.add.image(x, y, 'logo_lit').setOrigin(0).setScale(scale);
  const star = scene.add.sprite(x + (LOGO.star.x - half) * scale, y + (LOGO.star.y - half) * scale, 'logo_star', 2).setOrigin(0).setScale(scale);
  /** The middle of the flame, on screen. */
  const flame = { x: x + LOGO.star.x * scale, y: y + LOGO.star.y * scale };

  // Step 0 lights only the I; each step after that reaches one more letter on both sides.
  const last = LOGO.edges.length - 1;
  const light = (step: number): void => {
    const from = LOGO.edges[Math.max(0, 1 - step)]!;
    const to = LOGO.edges[Math.min(last, 2 + step)]!;
    lit.setCrop(from, 0, to - from, LOGO.h);
  };
  const dot = (i: number): void => {
    const dx = x + LOGO.count.dots[i]! * scale;
    const dy = y + LOGO.count.y * scale;
    scene.add.rectangle(dx, dy, 2 * scale, scale, COLORS.violet).setOrigin(0);
    scene.add.rectangle(dx, dy + scale, 2 * scale, scale, 0x6b4fb0).setOrigin(0);
  };
  /** Once lit: the flame flickers between two frames and throws an ember now and then. */
  const burn = (): void => {
    scene.time.addEvent({ delay: 380, loop: true, callback: () => star.setFrame(star.frame.name === '2' ? 3 : 2) });
    EMBERS.forEach(([dx, dy, colour], i) => {
      const ember = scene.add.rectangle(flame.x, flame.y, scale, scale, Phaser.Display.Color.HexStringToColor(colour).color).setOrigin(0).setAlpha(0);
      // Whole-pixel hops, not a smooth glide, so it moves like the rest of the pixel art.
      const hops = 8;
      scene.tweens.addCounter({
        from: 0, to: hops, duration: 1500, delay: i * 700, repeat: -1, repeatDelay: 2000,
        onUpdate: (tween) => {
          const k = Math.floor(tween.getValue() ?? 0);
          const rise = Math.round((dy * k) / hops) + (k > 4 ? k - 4 : 0);
          ember.setPosition(flame.x + Math.round((dx * k) / hops) * scale, flame.y - rise * scale);
          ember.setAlpha(k === 0 || k >= hops ? 0 : 1);
        },
      });
    });
  };

  const total = LOGO.count.dots.length;
  if (!kindle) {
    for (let i = 0; i < total; i++) dot(i);
    burn();
    return 0;
  }

  // The count arrives first, in the dark.
  lit.setVisible(false);
  star.setVisible(false);
  let t = 150;
  let i = 0;
  for (const group of [1, 2, 3, 5, 7]) {
    for (let k = 0; k < group; k++) {
      const n = i++;
      scene.time.delayedCall(t, () => { dot(n); Sfx.pulse(1); });
      t += 45;
    }
    t += 90;
  }
  // Then the strike: a spark, it catches, and the light runs outward along the word.
  t += 120;
  scene.time.delayedCall(t, () => { star.setVisible(true).setFrame(0); Sfx.strike(); });
  scene.time.delayedCall(t + 80, () => star.setFrame(1));
  scene.time.delayedCall(t + 160, () => { star.setFrame(2); lit.setVisible(true); light(0); });
  for (let step = 1; step <= last - 2; step++) scene.time.delayedCall(t + 160 + step * 60, () => light(step));
  t += 160 + (last - 2) * 60;
  scene.time.delayedCall(t, burn);
  return t;
}
