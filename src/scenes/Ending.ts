/**
 * Ending.ts — one of three endings, chosen by the final debate and the player's
 * last decision. All three are hopeful, and nothing is harmed in any of them.
 * A summary follows, with what the player missed, to invite another run.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield, visitorShip } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W } from '../config';
import { PAGES } from '../content';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { frame, hintBar, iconRow } from '../ui/kit';
import { txt } from '../ui/text';
import { levelBadge, playTime } from './LevelComplete';
import { SCIENCE_TOTAL, scienceFound } from './ScienceLog';

const ENDINGS = {
  guide: { title: 'GUIDE', color: COLORS.amber, lines: ['You send the route. One short message, sixty watts.', 'The Visitor turns, slowly, and begins to fall toward Neptune.', 'It will take 340 years. None of you will see it arrive.', 'It sends one last word before it goes. You can read it now: HOME.'] },
  witness: { title: 'WITNESS', color: COLORS.cyan, lines: ['You keep the dish on and your distance.', 'The crew records every sign it sends, for whoever comes next.', 'After nine days the Visitor drifts on, still calling.', 'Somebody, some day, will know what to say back.'] },
  silence: { title: 'SILENCE', color: COLORS.violet, lines: ['You close the channel. The station is quiet and safe.', 'The Visitor waits a while longer. Then it moves on.', 'Weeks later WREN finds one last message in the recorder.', 'Two signs, sent to nobody: WE. PATH.'] },
} as const;

export class Ending extends Phaser.Scene {
  private keys!: Input;
  private ready = false;
  private clicked = false;

  constructor() {
    super('Ending');
  }

  create(): void {
    Music.play('ending');
    this.keys = new Input(this);
    this.keys.reset();
    this.ready = false;
    this.clicked = false;
    this.input.on('pointerdown', () => { this.clicked = true; }); // a click or tap continues, like E
    const s = store.state;
    const id = s.flags.endingGuide ? 'guide' : s.flags.endingWitness ? 'witness' : 'silence';
    const end = ENDINGS[id];
    starfield(this, { sun: { x: 40, y: 40 } });
    this.cameras.main.fadeIn(600, 0, 0, 0);
    this.farewell(id);
    txt(this, GAME_W / 2, 30, 'ENDING', { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 44, end.title, { scale: 3, originX: 0.5, color: end.color });
    end.lines.forEach((line, i) => {
      const t = txt(this, GAME_W / 2, 92 + i * 16, line, { originX: 0.5 }).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 500, delay: 800 + i * 2500 });
      this.time.delayedCall(800 + i * 2500, () => Sfx.blip());
    });
    this.time.delayedCall(800 + end.lines.length * 2500 + 1200, () => this.showSummary());
  }

  /** The Visitor's last scene: the seed ark itself, doing what this ending says. */
  private farewell(id: 'guide' | 'witness' | 'silence'): void {
    const [rings, ship] = visitorShip(this, 392, 196, 1, -4, true, 'big') as [Phaser.GameObjects.Sprite, Phaser.GameObjects.Sprite];
    this.tweens.killTweensOf(ship);
    if (id === 'guide') {
      // It turns, slowly, and falls away toward Neptune, getting smaller until it is a point of light.
      this.time.delayedCall(3300, () => {
        ship.setFlipX(true);
        rings.setVisible(false);
        this.tweens.add({ targets: ship, x: 110, y: 212, duration: 5000, ease: 'Sine.InOut' });
        // As it goes it shrinks, a whole step at a time, until it is the small far-off ship.
        this.time.delayedCall(5000, () => { ship.anims.play('visitor-pulse'); ship.setPosition(ship.x - 30, ship.y); this.tweens.add({ targets: ship, x: 26, y: 238, alpha: 0.4, duration: 3400, ease: 'Sine.In' }); });
      });
    } else if (id === 'witness') {
      // It drifts on, still calling.
      this.tweens.add({ targets: [ship, rings], x: 590, y: 184, duration: 7500, delay: 4000, ease: 'Sine.In' });
    } else {
      // It waits a while longer, its seeds dimming. Then it moves on.
      this.time.delayedCall(2500, () => { ship.anims.stop(); ship.setFrame(2); rings.setVisible(false); });
      this.tweens.add({ targets: ship, x: 560, y: 176, alpha: 0, duration: 6500, delay: 5200, ease: 'Sine.In' });
    }
  }

  private showSummary(): void {
    const s = store.state;
    frame(this, 60, 164, GAME_W - 120, 72);
    txt(this, 76, 170, `Time ${playTime()}`, {});
    txt(this, GAME_W - 76, 170, `Mission clock: ${s.clockHours} h left`, { color: COLORS.dim, originX: 1 });
    levelBadge(this, 156, 170);
    txt(this, 76, 184, 'Real science', { color: COLORS.dim });
    iconRow(this, 156, 185, 'flask', SCIENCE_TOTAL, scienceFound());
    const missed: string[] = [];
    if (!s.flags.endingGuide) missed.push('the GUIDE ending');
    if (s.lexicon.confirmedPages.length < PAGES.length) missed.push('a Lexicon page');
    if (s.flags.check_d1_empathy === undefined && s.flags.check_d3_empathy === undefined) missed.push('the EMPATHY lines');
    if (!s.flags.droneSent) missed.push('the repair drone');
    txt(this, 76, 198, missed.length ? `Still to find: ${missed.join(', ')}.` : 'You found everything. Thank you for playing.', { color: COLORS.violet, maxWidth: GAME_W - 152 });
    hintBar(this, GAME_W / 2, GAME_H - 24, [['E', 'title screen']]);
    Sfx.confirm();
    this.ready = true;
  }

  override update(): void {
    if (this.ready && (this.keys.just('confirm') || this.clicked)) this.scene.start('Title');
    this.clicked = false;
  }
}
