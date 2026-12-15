/**
 * LevelUp.ts — the level-up screen: +1 to a stat, then choose 1 of 3 Protocols.
 * The first level-up always offers the same three, so demos are predictable (GDD §5.4).
 */
import Phaser from 'phaser';
import { COLORS, GAME_W } from '../config';
import { STATS, STAT_CAP } from '../core/state';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { STAT_INFO } from '../systems/stats';
import { dim, frame, hintBar, pips } from '../ui/kit';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';

export const PROTOCOLS: Record<string, { name: string; effect: string }> = {
  pattern_recognition: { name: 'Pattern Recognition', effect: 'Lexicon hints unlock one attempt sooner.' },
  active_listener: { name: 'Active Listener', effect: 'Better odds on lines where you speak to how someone feels.' },
  field_engineer: { name: 'Field Engineer', effect: 'The water wall gives you four more moves.' },
};

export class LevelUp extends Phaser.Scene {
  private keys!: Input;
  private menu: Menu | null = null;
  private heading!: Phaser.GameObjects.BitmapText;
  private bars!: Phaser.GameObjects.Graphics;

  constructor() {
    super('LevelUp');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    dim(this, 0.85);
    frame(this, 70, 34, GAME_W - 140, 192, 'LEVEL UP');
    txt(this, GAME_W / 2, 46, `LEVEL ${store.state.level}`, { scale: 2, originX: 0.5, color: COLORS.amber });
    this.heading = txt(this, 96, 78, '', { color: COLORS.dim });
    this.bars = this.add.graphics();
    hintBar(this, GAME_W / 2, 238, [['W', ''], ['S', 'choose'], ['E', 'select']]);
    Sfx.levelUp();
    for (let i = 0; i < 16; i++) {
      const spark = this.add.rectangle(GAME_W / 2, 54, 2, 2, i % 2 ? COLORS.amber : COLORS.cyan);
      const a = (i / 16) * Math.PI * 2;
      this.tweens.add({ targets: spark, x: GAME_W / 2 + Math.cos(a) * 90, y: 54 + Math.sin(a) * 30, alpha: 0, duration: 700, ease: 'Quad.Out' });
    }
    this.next();
  }

  override update(): void {
    this.menu?.update(this.keys);
    // While choosing a stat: each one is a row of squares, and the highlighted row shows the square it would gain.
    this.bars.clear();
    if (this.menu && store.state.statPoints > 0) {
      const chosen = this.menu.index;
      STATS.forEach((stat, i) => pips(this.bars, 200, 97 + i * 15, store.state.stats[stat], STAT_CAP, COLORS.cyan, i === chosen && store.state.stats[stat] < STAT_CAP ? 1 : 0));
    }
  }

  private next(): void {
    this.menu?.destroy();
    this.menu = null;
    const s = store.state;
    if (s.statPoints > 0) {
      this.heading.setText('Raise one stat:');
      this.menu = new Menu(this, 106, 94, STATS.map((stat) => ({
        label: STAT_INFO[stat].name,
        detail: STAT_INFO[stat].effect,
        enabled: s.stats[stat] < STAT_CAP,
        run: () => { store.dispatch({ type: 'spendStatPoint', stat }); this.next(); },
      })), 15, 176, 290);
    } else if (s.protocolChoicesPending > 0) {
      const open = Object.entries(PROTOCOLS).filter(([id]) => !s.protocols.includes(id));
      if (open.length === 0) { store.dispatch({ type: 'chooseProtocol', protocol: `extra_${s.level}` }); return this.next(); }
      this.heading.setText('Choose a Protocol:');
      this.menu = new Menu(this, 106, 94, open.map(([id, p]) => ({
        label: p.name,
        detail: p.effect,
        run: () => { store.dispatch({ type: 'chooseProtocol', protocol: id }); this.next(); },
      })), 15, 176, 290);
    } else {
      autosave();
      this.scene.stop();
      this.scene.resume('Station', { from: 'LevelUp' });
    }
  }
}
