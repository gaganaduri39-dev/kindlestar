/**
 * LevelUp.ts — the level-up screen: +1 to a stat, then choose 1 of 3 Protocols.
 * The first level-up always offers the same three, so demos are predictable (GDD §5.4).
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { STATS, STAT_CAP } from '../core/state';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { STAT_INFO } from '../systems/stats';
import { Menu } from '../ui/Menu';
import { panel, txt } from '../ui/text';

export const PROTOCOLS: Record<string, { name: string; effect: string }> = {
  pattern_recognition: { name: 'Pattern Recognition', effect: 'Each confirmed page gives a free first hint on one linked page.' },
  active_listener: { name: 'Active Listener', effect: 'Retry one failed social check per level.' },
  field_engineer: { name: 'Field Engineer', effect: 'One free bypass of a repair step per level.' },
};

export class LevelUp extends Phaser.Scene {
  private keys!: Input;
  private menu: Menu | null = null;
  private heading!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('LevelUp');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.bg, 0.9).setOrigin(0);
    panel(this, 60, 30, GAME_W - 120, GAME_H - 60);
    txt(this, GAME_W / 2, 40, `LEVEL ${store.state.level}`, { scale: 3, originX: 0.5, color: COLORS.amber });
    this.heading = txt(this, 80, 78, '', { color: COLORS.dim });
    Sfx.levelUp();
    this.next();
  }

  override update(): void {
    this.menu?.update(this.keys);
  }

  private next(): void {
    this.menu?.destroy();
    this.menu = null;
    const s = store.state;
    if (s.statPoints > 0) {
      this.heading.setText('Raise one stat by 1:');
      this.menu = new Menu(this, 90, 94, STATS.map((stat) => ({
        label: `${STAT_INFO[stat].name}  ${s.stats[stat]} -> ${s.stats[stat] + 1}`,
        detail: STAT_INFO[stat].effect,
        enabled: s.stats[stat] < STAT_CAP,
        run: () => { store.dispatch({ type: 'spendStatPoint', stat }); this.next(); },
      })), 14, 176);
    } else if (s.protocolChoicesPending > 0) {
      this.heading.setText('Choose one Protocol:');
      this.menu = new Menu(this, 90, 94, Object.entries(PROTOCOLS).filter(([id]) => !s.protocols.includes(id)).map(([id, p]) => ({
        label: p.name,
        detail: p.effect,
        run: () => { store.dispatch({ type: 'chooseProtocol', protocol: id }); this.next(); },
      })), 14, 176);
    } else {
      autosave();
      this.scene.stop();
      this.scene.resume('Station', { from: 'LevelUp' });
    }
  }
}
