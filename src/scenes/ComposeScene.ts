/**
 * ComposeScene.ts — WRITE BACK, the last puzzle (Level 3): answer the Visitor in its own signs.
 *
 * Dr. Sato has written what the crew wants to say, in English: WE HELP YOU HOME.
 * The player writes it in the Visitor's glyphs, picking each sign from memory of
 * the Lexicon. The choices include look-alikes on purpose (WE and YOU are mirror
 * images; HELP and NOT both have a bar across the top; HOME and SHIP are both boxes),
 * so it is the decoding the player did earlier that solves it, not guessing.
 * E checks the whole line and says how many signs are right, like a Lexicon page.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { Sfx } from '../audio/sfx';
import { COLORS, GAME_H, GAME_W } from '../config';
import { store } from '../game';
import { Input } from '../input';
import { visitorShip } from '../art/backdrop';
import { burst, frame, hintBar, outlineColor, outlined } from '../ui/kit';
import { txt } from '../ui/text';
import { hintCost } from '../systems/hints';

/** What the crew wants to say, and the sign each word needs. */
const WORDS = ['WE', 'HELP', 'YOU', 'HOME'] as const;
const ANSWER = ['g_we', 'g_help', 'g_you', 'g_home'];
/** The signs to choose from: the four right ones and their look-alikes. */
const OPTIONS = ['g_you', 'g_not', 'g_we', 'g_ship', 'g_help', 'g_path', 'g_home', 'g_lost'];
const HINTS = [
  'WE and YOU are mirror images. Think of the Lexicon page with the two of us on it: which one opened toward us?',
  'HELP is a bar with a hook on its right end. NOT is a bar with a stem. HOME is a little house with a roof.',
  'WE is a bridge (open at the bottom). YOU is a cup (open at the top). Then the hook, then the house.',
];
const SLOT_X = [132, 204, 276, 348];
const SLOT_Y = 92;
const BOX = 38;

export class ComposeScene extends Phaser.Scene {
  private keys!: Input;
  private at: number[] = [];
  private cursor = 0;
  private misses = 0;
  private hintTier = -1;
  private done = false;
  private boxes: Phaser.GameObjects.Graphics[] = [];
  private glyphs: Phaser.GameObjects.Image[] = [];
  private words: Phaser.GameObjects.BitmapText[] = [];
  private arrows: Phaser.GameObjects.BitmapText[] = [];
  private message!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('Compose');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('puzzle');
    this.misses = 0;
    this.hintTier = -1;
    this.done = false;
    this.cursor = 0;
    // Every slot starts on a wrong sign, so nothing is given away.
    this.at = [1, 3, 5, 7];
    this.boxes = []; this.glyphs = []; this.words = []; this.arrows = [];

    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.ink, 0.6).setOrigin(0);
    frame(this, 28, 26, GAME_W - 56, 206, 'WRITE BACK', 0x1a1438, { accent: COLORS.violet, motif: 'weave' });
    txt(this, GAME_W / 2, 40, 'Dr. Sato wrote what we want to say.', { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 54, 'Write it in its own signs.', { originX: 0.5 });
    WORDS.forEach((word, i) => {
      const x = SLOT_X[i]!;
      this.words.push(txt(this, x, SLOT_Y - 18, word, { originX: 0.5, color: COLORS.amber }));
      this.boxes.push(outlined(this, x - BOX / 2, SLOT_Y, BOX, BOX, COLORS.panelEdge, COLORS.wallDark));
      this.glyphs.push(this.add.image(x, SLOT_Y + BOX / 2, `glyph_${OPTIONS[this.at[i]!]!}`).setScale(3).setTint(COLORS.violet));
      this.arrows.push(txt(this, x, SLOT_Y + BOX + 6, `${i + 1}`, { originX: 0.5, color: COLORS.dim }));
      const hit = this.add.zone(x - BOX / 2, SLOT_Y, BOX, BOX).setOrigin(0).setInteractive();
      hit.on('pointerdown', () => { if (this.cursor === i) this.change(1); else { this.cursor = i; this.paint(); } });
    });
    // Who the message is for: the Visitor itself, large, in the lower right (as on the TRANSMIT screen).
    visitorShip(this, 356, 192, 1, 0, false, 'big');
    this.message = txt(this, 44, 158, '', { color: COLORS.cyan, maxWidth: 236 });
    hintBar(this, GAME_W / 2, GAME_H - 30, [['A', ''], ['D', 'word'], ['W', ''], ['S', 'sign'], ['E', 'send'], ['H', 'hint'], ['ESC', 'leave']]);
    this.paint();
  }

  override update(): void {
    if (this.done) return;
    if (this.keys.just('left')) { this.cursor = (this.cursor + WORDS.length - 1) % WORDS.length; Sfx.move(); this.paint(); }
    if (this.keys.just('right')) { this.cursor = (this.cursor + 1) % WORDS.length; Sfx.move(); this.paint(); }
    if (this.keys.just('up')) this.change(-1);
    if (this.keys.just('down')) this.change(1);
    if (this.keys.just('confirm')) this.check();
    if (this.keys.just('hint')) {
      this.hintTier = Math.min(HINTS.length - 1, this.hintTier + 1);
      Sfx.select();
      this.message.setText(`WREN: ${HINTS[this.hintTier]}${hintCost(this, this.hintTier, HINTS.length - 1)}`).setTint(COLORS.cyan);
    }
    if (this.keys.just('back')) this.leave(false);
  }

  private change(dir: number): void {
    this.at[this.cursor] = (this.at[this.cursor]! + dir + OPTIONS.length) % OPTIONS.length;
    Sfx.toggle();
    this.message.setText('');
    this.paint();
  }

  private check(): void {
    const right = this.at.filter((k, i) => OPTIONS[k] === ANSWER[i]).length;
    if (right === WORDS.length) return this.win();
    this.misses++;
    Sfx.wrong();
    this.cameras.main.shake(90, 0.003);
    this.message.setText(`${right} of ${WORDS.length} signs are right. It would not understand that yet.`).setTint(COLORS.warn);
  }

  private win(): void {
    this.done = true;
    Sfx.confirm();
    this.cameras.main.flash(200, 201, 166, 255);
    const clean = this.misses === 0;
    for (const x of SLOT_X) burst(this, x, SLOT_Y + BOX / 2, COLORS.violet, 12);
    this.message.setText(clean ? 'WE HELP YOU HOME. Written right first time: +10 XP' : 'WE HELP YOU HOME. It is ready to send.').setTint(COLORS.good);
    store.dispatch({ type: 'solvePuzzle', id: 'compose_l3', xp: clean ? 50 : 40, clockCost: 1 });
    // The payoff: the four signs cross to the Visitor one by one.
    SLOT_X.forEach((x, i) => {
      const sign = this.add.image(x, SLOT_Y + BOX / 2, `glyph_${ANSWER[i]!}`).setScale(3).setTint(COLORS.violet).setDepth(5);
      this.tweens.add({ targets: sign, x: 356, y: 190, scale: 1, alpha: 0.2, duration: 700, delay: 200 + i * 220, ease: 'Sine.In', onStart: () => Sfx.pulse(1), onComplete: () => sign.destroy() });
    });
    this.time.delayedCall(2200, () => this.leave(true));
  }

  private paint(): void {
    WORDS.forEach((_, i) => {
      const active = i === this.cursor;
      outlineColor(this.boxes[i]!, active ? COLORS.amber : COLORS.panelEdge);
      this.glyphs[i]!.setTexture(`glyph_${OPTIONS[this.at[i]!]!}`);
      this.words[i]!.setTint(active ? COLORS.amber : COLORS.text);
      this.arrows[i]!.setTint(active ? COLORS.amber : COLORS.dim);
    });
  }

  private leave(solved: boolean): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'Compose', solved });
  }
}
