/**
 * Create.ts — character creation for the slice: pick one of three backgrounds.
 * Each choice shows exactly which stats it raises and what those stats DO,
 * before the player commits (GDD §5.1). Name, palette and free points arrive
 * with Level 1.
 */
import Phaser from 'phaser';
import { COLORS, GAME_W } from '../config';
import { BACKGROUNDS, STATS, BASE_STAT } from '../core/state';
import { store } from '../game';
import { Input } from '../input';
import { BACKGROUND_DEFS, STAT_INFO } from '../systems/stats';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';

export class Create extends Phaser.Scene {
  private keys!: Input;
  private menu!: Menu;
  private bars: Phaser.GameObjects.BitmapText[] = [];
  private last = -1;

  constructor() {
    super('Create');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.keys = new Input(this);
    this.last = -1;
    txt(this, GAME_W / 2, 16, 'WHO ARE YOU, CADET?', { scale: 2, originX: 0.5 });
    txt(this, 30, 46, 'Your training:', { color: COLORS.dim });
    this.menu = new Menu(
      this, 40, 62,
      BACKGROUNDS.map((id) => ({
        label: BACKGROUND_DEFS[id].name,
        detail: BACKGROUND_DEFS[id].blurb,
        run: () => {
          // The seed comes from the clock once, then lives in the save: rolls are repeatable from there.
          store.dispatch({ type: 'newGame', seed: Date.now() % 2147483647, name: 'Cadet', background: id });
          this.scene.start('Station');
        },
      })),
      14, 112,
    );
    txt(this, 200, 46, 'Your stats:', { color: COLORS.dim });
    this.bars = STATS.map((_, i) => txt(this, 200, 62 + i * 30, '', {}));
    STATS.forEach((stat, i) => txt(this, 200, 72 + i * 30, STAT_INFO[stat].effect, { color: COLORS.dim, maxWidth: 270 }));
    txt(this, GAME_W / 2, 250, 'W/S: choose    E: confirm', { originX: 0.5, color: COLORS.dim });
  }

  override update(): void {
    this.menu.update(this.keys);
    if (this.menu.index === this.last) return;
    this.last = this.menu.index;
    const bonus = BACKGROUND_DEFS[BACKGROUNDS[this.menu.index]!].bonus;
    STATS.forEach((stat, i) => {
      const value = BASE_STAT + (bonus[stat] ?? 0);
      this.bars[i]!.setText(`${STAT_INFO[stat].name} ${value}  ${'#'.repeat(value)}${bonus[stat] ? `  (+${bonus[stat]})` : ''}`).setTint(bonus[stat] ? COLORS.amber : COLORS.text);
    });
  }
}
