/**
 * Pause.ts — the pause menu (Esc while walking around the station).
 * Shows the controls again, lets you turn the music off, and gets you back to
 * the title screen (where the Levels menu is). The game autosaves, so leaving
 * never loses progress.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { Sfx } from '../audio/sfx';
import { COLORS, GAME_H, GAME_W } from '../config';
import { Input } from '../input';
import { dim, frame, hintBar, keycap } from '../ui/kit';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Walk, push crates'],
  [['E'], 'Use, talk, choose'],
  [['SPACE'], 'Next tank (water wall)'],
  [['TAB'], 'Open the Lexicon'],
  [['H'], 'Hint (in puzzles)'],
];

export class Pause extends Phaser.Scene {
  private keys!: Input;
  private menu!: Menu;

  constructor() {
    super('Pause');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    dim(this, 0.8);
    frame(this, 90, 40, GAME_W - 180, 190, 'PAUSED');
    CONTROLS.forEach(([keys, label], i) => {
      const y = 58 + i * 18;
      keys.forEach((k, j) => keycap(this, 118 + j * 18, y - 3, k));
      txt(this, 204, y, label, { color: COLORS.dim });
    });
    this.build();
    const woke = (): void => { this.keys.reset(); this.build(); };
    this.events.on(Phaser.Scenes.Events.WAKE, woke);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.WAKE, woke));
    hintBar(this, GAME_W / 2, GAME_H - 30, [['W', ''], ['S', 'choose'], ['E', 'select'], ['ESC', 'resume']]);
  }

  private build(): void {
    this.menu?.destroy();
    this.menu = new Menu(this, 204, 156, [
      { label: 'Resume', run: () => this.resume() },
      { label: 'Science log', run: () => { this.scene.sleep(); this.scene.launch('ScienceLog'); } },
      { label: `Music: ${Music.on ? 'on' : 'off'}`, run: () => { Music.toggle(); this.build(); } },
      { label: `Sounds: ${Sfx.audible ? 'on' : 'off'}`, run: () => { Sfx.mute(Sfx.audible); this.build(); } },
      { label: 'Save and quit to title', run: () => { (this.scene.get('Station') as unknown as { savePoint(show: boolean): void }).savePoint(false); /* where you stand, not the last checkpoint */ this.scene.stop('Station'); this.scene.start('Title'); } },
    ], 15);
  }

  private resume(): void {
    this.scene.stop();
    this.scene.resume('Station', { from: 'Pause' });
  }

  override update(): void {
    if (this.keys.just('back')) return this.resume();
    this.menu.update(this.keys);
  }
}
