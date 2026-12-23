/**
 * ReplyScene.ts — the end of Level 1: the cadet answers the Visitor.
 *
 * The screen shows what the Visitor has been sending, as pulses: 1, 2, 3, 5, 7,
 * 11, then a gap. The player works out the next number in its count (13, the
 * next prime) and sends that many pulses: E adds one, A takes one back, Space
 * sends. Nothing on the screen says "primes" or prints the answer; WREN's hints
 * get there step by step if the player asks.
 * A wrong count gets no reply, and the player can try again. The right one gets
 * a silence, then the Visitor writes our number back in its own signs: FIVE
 * FIVE THREE, which the player can now read. That is the payoff of the level.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { visitorShip } from '../art/backdrop';
import { burst, dim, frame, hintBar, outlined } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

/** What the Visitor has sent so far (the same groups the radio picked up). */
const HEARD = [1, 2, 3, 5, 7, 11];
/** The next number in its count. */
const ANSWER = 13;
const MAX_PULSES = 20;
const HINTS = [
  'Look at the gaps. It counts 1, 2, 3, then jumps to 5, 7, 11. Some numbers are missing.',
  'It skips every number that splits into equal groups (4 is 2 and 2, 6 is 3 and 3). After the 1, what is left are primes.',
  'After 11, the next number that will not split is 13. Send thirteen pulses.',
];
const DOT = 6;
/** Where the Visitor sits on this screen. */
const ARK = { x: 364, y: 166 };

export class ReplyScene extends Phaser.Scene {
  private keys!: Input;
  private scope!: Phaser.GameObjects.Graphics;
  private scopeParts: Phaser.GameObjects.GameObject[] = [];
  private slotArt!: Phaser.GameObjects.Graphics;
  private count = 0;
  private tries = 0;
  private hintTier = -1;
  private phase: 'send' | 'wait' | 'done' = 'send';
  private caption!: Phaser.GameObjects.BitmapText;
  private answerLayer!: Phaser.GameObjects.Container;
  private ark!: Phaser.GameObjects.Sprite;
  private controls: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Reply');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('title');
    this.keys.reset();
    this.count = 0;
    this.tries = 0;
    this.hintTier = -1;
    this.phase = 'send';
    dim(this, 0.9);
    frame(this, 40, 32, GAME_W - 80, 196, 'TRANSMIT', 0x18143a, { accent: COLORS.violet, motif: 'scan' });

    // What it sent: its count, as groups of violet pulses, ending in a gap with a blinking mark.
    txt(this, 60, 46, 'It sent:', { color: COLORS.dim });
    let x = 60;
    for (const n of HEARD) {
      for (let i = 0; i < n; i++) { this.add.image(x, 62, 'ui_dot_w').setOrigin(0).setTint(COLORS.violet); x += DOT; }
      x += 9;
    }
    const gap = txt(this, x + 2, 59, '?', { color: COLORS.amber });
    this.tweens.add({ targets: gap, alpha: 0.2, duration: 450, yoyo: true, repeat: -1 });

    // Your answer: a row of empty pulse places that fill as you press E.
    txt(this, 60, 82, 'You send:', { color: COLORS.dim });
    // Drawn pixel by pixel each time (no stroked rectangles, whose edges can smear across two pixels).
    this.slotArt = this.add.graphics();
    this.caption = txt(this, 60, 116, 'What comes next in its count?', { maxWidth: 232 });
    this.answerLayer = this.add.container(0, 0);
    // The Visitor itself, off to the right: pulses fly to it when you send, and back from it when it answers.
    [this.ark] = visitorShip(this, ARK.x, ARK.y, 1, 0, false, 'big') as [Phaser.GameObjects.Sprite];
    // The exchange on a scope: its count as violet spikes, yours as cyan, and a scan line that keeps sweeping.
    const scopeBox = outlined(this, 56, 166, 238, 40, COLORS.panelEdge, COLORS.ink);
    this.scope = this.add.graphics();
    const scan = this.add.rectangle(58, 168, 1, 36, COLORS.good, 0.7).setOrigin(0);
    this.scopeParts = [scopeBox, this.scope, scan];
    this.tweens.add({ targets: scan, x: 291, duration: 2600, repeat: -1 });
    this.controls = hintBar(this, GAME_W / 2, GAME_H - 34, [['E', 'add a pulse'], ['A', 'take one back'], ['SPACE', 'send'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(): void {
    if (this.phase === 'send') {
      if (this.keys.just('confirm') && this.count < MAX_PULSES) { this.count++; Sfx.pulse(1); this.paint(); }
      if (this.keys.just('left') && this.count > 0) { this.count--; Sfx.move(); this.paint(); }
      if (this.keys.just('scan') && this.count > 0) this.send();
      if (this.keys.just('back')) { this.scene.stop(); this.scene.resume('Station', { from: 'Reply', solved: false }); return; }
      if (this.keys.just('hint')) {
        this.hintTier = Math.min(HINTS.length - 1, this.hintTier + 1);
        Sfx.select();
        this.caption.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, HINTS.length - 1)}`).setTint(COLORS.cyan);
      }
    } else if (this.phase === 'done' && this.keys.just('confirm')) {
      this.scene.stop();
      this.scene.resume('Station', { from: 'Reply', solved: true });
    }
  }

  private paint(): void {
    // The scope: a baseline, a spike for every pulse heard (in its groups), then a spike for each of yours.
    const sc = this.scope.clear();
    sc.fillStyle(COLORS.steel, 1).fillRect(60, 196, 230, 1);
    let sx = 62;
    for (const n of HEARD) { for (let i = 0; i < n; i++) { sc.fillStyle(COLORS.violet, 1).fillRect(sx, 180, 2, 16); sx += 4; } sx += 6; }
    for (let i = 0; i < this.count; i++) { sc.fillStyle(COLORS.cyan, 1).fillRect(sx, 174, 2, 22); sx += 4; }
    const g = this.slotArt.clear();
    for (let i = 0; i < MAX_PULSES; i++) {
      const x = 60 + i * 9;
      g.fillStyle(i < this.count ? COLORS.cyan : COLORS.steel, 1).fillRect(x, 97, 7, 7);
      if (i >= this.count) g.fillStyle(COLORS.wallDark, 1).fillRect(x + 1, 98, 5, 5);
    }
  }

  private send(): void {
    this.phase = 'wait';
    this.tries++;
    this.caption.setText('Sent.').setTint(COLORS.text);
    // Each pulse leaves its place in the row and crosses to the Visitor.
    for (let i = 0; i < this.count; i++) {
      const dot = this.add.image(60 + i * 9, 98, 'ui_dot').setOrigin(0);
      this.tweens.add({ targets: dot, x: ARK.x - 40, y: ARK.y, alpha: { from: 1, to: 0.2 }, duration: 700, delay: i * 55, ease: 'Sine.In', onComplete: () => dot.destroy() });
    }
    if (this.count !== ANSWER) {
      // No answer. The pulses fade and the player can try again.
      this.time.delayedCall(1100, () => this.caption.setText('...'));
      this.time.delayedCall(2300, () => {
        Sfx.wrong();
        this.caption.setText(this.tries >= 2 ? 'No answer. It only repeats its count. (H for a hint.)' : 'No answer. It only repeats its count.').setTint(COLORS.warn);
        this.count = 0;
        this.paint();
        this.phase = 'send';
      });
      return;
    }
    // The right count: the scope has done its job and clears away, because the Visitor's answer is drawn in that space.
    this.tweens.add({ targets: this.scopeParts, alpha: 0, duration: 400, onComplete: () => { for (const o of this.scopeParts) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(false); } });
    this.time.delayedCall(1200, () => this.caption.setText('...'));
    this.time.delayedCall(2600, () => this.caption.setText('Nothing.'));
    this.time.delayedCall(4400, () => this.caption.setText('...'));
    // The answer: thirteen pulses back, then our number in its own signs.
    this.time.delayedCall(5800, () => {
      this.caption.setText('It is answering.').setTint(COLORS.violet);
      for (let i = 0; i < ANSWER; i++) {
        this.time.delayedCall(i * 150, () => {
          // Each of its pulses flies out of the ark and lands in a row under yours.
          const dot = this.add.image(ARK.x - 40, ARK.y, 'ui_dot_w').setOrigin(0).setTint(COLORS.violet);
          this.answerLayer.add(dot);
          this.tweens.add({ targets: dot, x: 60 + i * 12, y: 148, duration: 420, ease: 'Sine.Out' });
          Sfx.pulse(1);
        });
      }
    });
    this.time.delayedCall(8200, () => {
      (['g_five', 'g_five', 'g_three'] as const).forEach((g, i) => {
        this.answerLayer.add(this.add.image(84 + i * 40, 160, `glyph_${g}`).setOrigin(0).setScale(2).setTint(COLORS.violet));
        this.answerLayer.add(txt(this, 93 + i * 40, 181, g === 'g_five' ? 'five' : 'three', { originX: 0.5, color: COLORS.good }));
      });
      Sfx.confirm();
      this.cameras.main.flash(250, 201, 166, 255);
      this.tweens.add({ targets: this.ark, scale: 1.06, duration: 160, yoyo: true }); // it stirs
      burst(this, ARK.x, ARK.y, COLORS.violet, 26);
    });
    this.time.delayedCall(9400, () => {
      this.caption.setText('Five, five, three: thirteen, written in its own signs.').setTint(COLORS.text);
      this.answerLayer.add(txt(this, 133, 202, 'It heard us.', { originX: 0.5, color: COLORS.amber }));
      for (const o of this.controls) o.destroy();
      hintBar(this, GAME_W / 2, GAME_H - 34, [['E', 'continue']]);
      this.phase = 'done';
    });
  }
}
