/**
 * ReplyScene.ts — the end of Level 1: the cadet answers the Visitor.
 *
 * It has been counting primes, so we send the first four back: 2, 3, 5, 7.
 * Each press of E sends one pulse. Then a silence. Then it answers with the
 * next prime, 11, written in its own shapes: FIVE FIVE ONE, which the player
 * can now read. Nothing here is skippable: it is the payoff of the level.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { dim, frame, hintBar } from '../ui/kit';
import { txt } from '../ui/text';

const GROUPS = [2, 3, 5, 7];

export class ReplyScene extends Phaser.Scene {
  private keys!: Input;
  private slots: Phaser.GameObjects.Rectangle[] = [];
  private sent = 0;
  private phase: 'send' | 'wait' | 'done' = 'send';
  private caption!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Reply');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('title');
    this.keys.reset();
    this.slots = [];
    this.sent = 0;
    this.phase = 'send';
    dim(this, 0.9);
    frame(this, 40, 40, GAME_W - 80, 180, 'TRANSMIT');
    txt(this, GAME_W / 2, 56, 'Send it the primes: 2, 3, 5, 7', { originX: 0.5 });
    let x = 96;
    for (const n of GROUPS) {
      for (let i = 0; i < n; i++) { this.slots.push(this.add.rectangle(x, 86, 8, 8, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.steel)); x += 12; }
      x += 16;
    }
    this.caption = txt(this, GAME_W / 2, 112, 'Press E for each pulse.', { originX: 0.5, color: COLORS.dim });
    hintBar(this, GAME_W / 2, GAME_H - 34, [['E', 'send a pulse']]);
  }

  override update(): void {
    if (this.phase === 'send' && (this.keys.just('confirm') || this.keys.just('scan'))) {
      this.slots[this.sent]!.setFillStyle(COLORS.cyan);
      Sfx.pulse(1);
      this.sent++;
      if (this.sent === this.slots.length) this.waitForAnswer();
    } else if (this.phase === 'done' && this.keys.just('confirm')) {
      this.scene.stop();
      this.scene.resume('Station', { from: 'Reply', solved: true });
    }
  }

  private waitForAnswer(): void {
    this.phase = 'wait';
    this.caption.setText('Sent.');
    this.time.delayedCall(1200, () => this.caption.setText('...'));
    this.time.delayedCall(2600, () => this.caption.setText('Nothing.'));
    this.time.delayedCall(4600, () => this.caption.setText('...'));
    // The answer: eleven pulses, then its own shapes for the number.
    this.time.delayedCall(6200, () => {
      this.caption.setText('It is answering.').setTint(COLORS.violet);
      for (let i = 0; i < 11; i++) {
        this.time.delayedCall(i * 170, () => { this.add.rectangle(150 + i * 16, 136, 8, 8, COLORS.violet).setOrigin(0); Sfx.pulse(1); });
      }
    });
    this.time.delayedCall(8600, () => {
      ['g_five', 'g_five', 'g_one'].forEach((g, i) => {
        this.add.image(190 + i * 40, 156, `glyph_${g}`).setOrigin(0).setScale(2).setTint(COLORS.violet);
        txt(this, 199 + i * 40, 178, g === 'g_five' ? 'five' : 'one', { originX: 0.5, color: COLORS.good });
      });
      Sfx.confirm();
      this.cameras.main.flash(250, 201, 166, 255);
    });
    this.time.delayedCall(9800, () => {
      this.caption.setText('Five, five, one. Eleven. The next prime.').setTint(COLORS.text);
      txt(this, GAME_W / 2, 198, 'It heard us.', { originX: 0.5, color: COLORS.amber });
      this.phase = 'done';
    });
  }
}
