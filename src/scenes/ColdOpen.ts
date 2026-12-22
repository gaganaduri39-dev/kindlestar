/**
 * ColdOpen.ts — the opening, about eleven seconds, in two shots.
 *
 * Shot 1, far away: the station is a small shape a long way from the Sun, and
 * its radio pulses crawl toward home. This is why nobody can come and help.
 * Shot 2, close up: the windows are lit and the cadet is in the cupola. Then
 * the storm: rocks cross the screen, the hull takes hits, and the lights go
 * out one by one until only the cadet's visor is left.
 *
 * Black bars top and bottom frame it like a film; the caption sits in the
 * lower bar. ESC skips to character creation (only ESC, so a stray key cannot throw the opening away).
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield } from '../art/backdrop';
import { EXTERIOR, LIGHTS } from '../art/exterior';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Sfx } from '../audio/sfx';
import { hintBar } from '../ui/kit';
import { txt } from '../ui/text';

const BAR = 26;              // height of each black bar
const CLOSE = 2;             // how much bigger the station is in the close shot
/** When each caption appears (milliseconds) and what it says. */
const CAPTIONS: [at: number, line: string][] = [
  [400, 'KINDLESTAR Station. Out past the last planet.'],
  [2900, 'From here, a call home takes most of a day to arrive.'],
  [5500, 'Four people live aboard. You are the newest.'],
];
const STORM_AT = 8000;
const END_AT = 11400;

export class ColdOpen extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('ColdOpen');
  }

  create(): void {
    this.leaving = false;
    Music.play('dark');
    starfield(this, { sun: { x: 52, y: 84 } });
    this.cameras.main.fadeIn(400, 5, 6, 26);

    this.add.rectangle(0, 0, GAME_W, BAR, COLORS.ink).setOrigin(0).setDepth(50);
    this.add.rectangle(0, GAME_H - BAR, GAME_W, BAR, COLORS.ink).setOrigin(0).setDepth(50);
    const caption = txt(this, GAME_W / 2, GAME_H - BAR + 8, '', { originX: 0.5 }).setDepth(51);
    const say = (line: string, colour: number = COLORS.text): void => {
      caption.setText(line).setTint(colour).setAlpha(0);
      this.tweens.add({ targets: caption, alpha: 1, duration: 300 });
    };
    for (const [at, line] of CAPTIONS) this.time.delayedCall(at, () => { say(line); Sfx.blip(); });
    for (const o of hintBar(this, GAME_W - 34, 9, [['ESC', 'skip']])) (o as Phaser.GameObjects.BitmapText).setDepth(51);

    // ---- shot 1: far away ----
    const far = this.station(252, 92, 1);
    this.tweens.add({ targets: far, x: 240, duration: 5200 });
    // Radio pulses leave the dish and crawl toward the Sun. They never get close.
    const pulses = this.time.addEvent({
      delay: 520, loop: true, callback: () => {
        const dot = this.add.rectangle(far.x + 30, far.y + 77, 2, 2, COLORS.cyan);
        this.tweens.add({ targets: dot, x: dot.x - 70, alpha: 0, duration: 4200, onComplete: () => dot.destroy() });
      },
    });

    // ---- shot 2: close up ----
    this.time.delayedCall(5200, () => {
      this.cameras.main.flash(180, 5, 6, 26);
      pulses.remove();
      far.destroy();
      const x = Math.round((GAME_W - EXTERIOR.w * CLOSE) / 2);
      const y = BAR + Math.round((GAME_H - 2 * BAR - EXTERIOR.h * CLOSE) / 2);
      const near = this.station(x, y, CLOSE);
      this.tweens.add({ targets: near, x: x - 10, duration: END_AT - 5200 });
      // An arrow picks out the cadet in the cupola.
      // (Things inside the container are placed in station pixels; the container does the scaling.)
      const arrow = txt(this, 0, 0, 'v', { color: COLORS.amber, originX: 0.5 }).setScale(1 / CLOSE);
      near.add(arrow.setPosition(91, 9).setVisible(false));
      this.time.delayedCall(700, () => arrow.setVisible(true));
      this.tweens.add({ targets: arrow, y: arrow.y + 2, duration: 350, yoyo: true, repeat: -1 });
      this.time.delayedCall(STORM_AT - 5200, () => { arrow.destroy(); this.storm(near, say); });
    });

    this.time.delayedCall(END_AT, () => this.leave());
    // Skipping, once the key that started the game has been let go.
    this.time.delayedCall(500, () => {
      // Only ESC skips (the phone's pause button sends ESC): a stray E or click no longer throws the opening away.
      this.input.keyboard?.on('keydown', (event: KeyboardEvent) => { if (event.key === 'Escape') this.leave(); });
    });
  }

  /** The station with every light on. The lights are kept in a list on the container so the storm can reach them. */
  private station(x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const lights = LIGHTS.map((light) => this.add.image(light.x, light.y, light.key).setOrigin(0));
    const box = this.add.container(x, y, [this.add.image(0, 0, 'station_ext').setOrigin(0), ...lights]).setScale(scale);
    box.setData('lights', lights);
    // Two running lights, blinking in turn.
    const red = this.add.rectangle(6, 51, 1, 2, COLORS.alert).setOrigin(0);
    const green = this.add.rectangle(180, 66, 1, 2, COLORS.good).setOrigin(0);
    box.add([red, green]);
    this.time.addEvent({ delay: 600, loop: true, callback: () => { red.setVisible(!red.visible); green.setVisible(!red.visible); } });
    return box;
  }

  /** Rocks cross the screen, three of them hit the hull, and the lights go out from the far end inward. */
  private storm(near: Phaser.GameObjects.Container, say: (line: string, colour?: number) => void): void {
    say('Then the storm hit.', COLORS.alert);
    this.cameras.main.shake(1600, 0.005);

    // Fast streaks of grit.
    for (let i = 0; i < 46; i++) {
      const y = Phaser.Math.Between(BAR, GAME_H - BAR - 30);
      const streak = this.add.rectangle(GAME_W + Phaser.Math.Between(0, 220), y, Phaser.Math.Between(5, 16), 1, i % 4 === 0 ? COLORS.orange : COLORS.text).setAlpha(0.8).setDepth(20);
      this.tweens.add({ targets: streak, x: -40, y: y + 26, duration: Phaser.Math.Between(450, 1000), delay: i * 36, onComplete: () => streak.destroy() });
    }
    // Tumbling rocks: they flip as they go, in steps, like the rest of the pixel art.
    const kinds = ['rock_big', 'rock_mid', 'rock_small', 'rock_mid', 'rock_small', 'rock_big', 'rock_small', 'rock_mid'];
    kinds.forEach((key, i) => {
      const y = BAR + 10 + ((i * 53) % (GAME_H - 2 * BAR - 60));
      const rock = this.add.image(GAME_W + 30 + i * 22, y, key).setScale(CLOSE).setDepth(i % 2 ? 21 : 5);
      this.tweens.add({ targets: rock, x: -40, y: y + 44, duration: 1500 + (i % 3) * 350, delay: 120 + i * 190, onComplete: () => rock.destroy() });
      this.time.addEvent({ delay: 130, repeat: 20, callback: () => { if (rock.active) rock.setFlip(!rock.flipX, rock.flipX); } });
    });
    // Three hits on the hull.
    const hits: [at: number, x: number, y: number][] = [[350, 160, 46], [800, 118, 60], [1250, 40, 50]];
    for (const [at, hx, hy] of hits) {
      this.time.delayedCall(at, () => {
        const burst = this.add.sprite(hx, hy, 'burst', 0);
        near.add(burst);
        this.time.delayedCall(90, () => burst.setFrame(1));
        this.time.delayedCall(190, () => burst.setFrame(2));
        this.time.delayedCall(300, () => burst.destroy());
        Sfx.wrong();
      });
    }
    // Lights out, one at a time, each with a last flicker.
    const lights = near.getData('lights') as Phaser.GameObjects.Image[];
    lights.forEach((light, i) => {
      const at = 420 + i * 110;
      this.time.delayedCall(at, () => light.setVisible(false));
      this.time.delayedCall(at + 60, () => light.setVisible(true));
      this.time.delayedCall(at + 120, () => { light.setVisible(false); Sfx.toggle(); });
    });
    this.time.delayedCall(420 + lights.length * 110 + 500, () => say('Everything went dark.'));
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Create'));
  }
}
