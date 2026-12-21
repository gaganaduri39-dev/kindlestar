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
  guide: { title: 'A WAY HOME', number: 1, color: COLORS.amber, lines: ['You send the route. One short message, sixty watts.', 'The Visitor turns, slowly, and begins to fall toward Neptune.', 'It will take 340 years. None of you will see it arrive.', 'It sends one last word before it goes. You can read it now: HOME.'] },
  witness: { title: 'WE WATCHED', number: 2, color: COLORS.cyan, lines: ['You keep the dish on and your distance.', 'The crew records every sign it sends, for whoever comes next.', 'After nine days the Visitor drifts on, still calling.', 'Somebody, some day, will know what to say back.'] },
  silence: { title: 'THE QUIET', number: 3, color: COLORS.violet, lines: ['You close the channel. The station is quiet and safe.', 'The Visitor waits a while longer. Then it moves on.', 'Weeks later WREN finds one last message in the recorder.', 'Two signs, sent to nobody: WE. PATH.'] },
} as const;

/** What everyone says at the end, by ending: the cadet, WREN, then the crew. */
const CREW_LINES: Record<'guide' | 'witness' | 'silence', [string, string, string][]> = {
  guide: [['cadet', '', 'Safe travels.'], ['wren', 'WREN', 'It heard us.'], ['commander', 'COMMANDER', 'Good call.'], ['sato', 'SATO', 'It goes home.'], ['juno', 'JUNO', 'Worth it.']],
  witness: [['cadet', '', 'We saw it.'], ['wren', 'WREN', 'All recorded.'], ['commander', 'COMMANDER', 'Enough, for now.'], ['sato', 'SATO', 'Keep listening.'], ['juno', 'JUNO', 'Next time.']],
  silence: [['cadet', '', 'Was it right?'], ['wren', 'WREN', 'Channel shut.'], ['commander', 'COMMANDER', 'Safe. For now.'], ['sato', 'SATO', 'It asked.'], ['juno', 'JUNO', 'Quiet again.']],
};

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
    txt(this, GAME_W / 2, 30, `ENDING ${end.number} OF 3`, { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 44, end.title, { scale: 3, originX: 0.5, color: end.color });
    const shown = end.lines.map((line, i) => {
      const t = txt(this, GAME_W / 2, 92 + i * 16, line, { originX: 0.5 }).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 500, delay: 800 + i * 2500 });
      this.time.delayedCall(800 + i * 2500, () => Sfx.blip());
      return t;
    });
    // Then the story lines make way for the crew: each of them has the last word.
    const crewAt = 800 + end.lines.length * 2500 + 1200;
    this.time.delayedCall(crewAt, () => this.tweens.add({ targets: shown, alpha: 0, duration: 400, onComplete: () => this.crew(id) }));
    this.time.delayedCall(crewAt + 3000, () => this.showSummary());
  }

  /** The three crew portraits in a row, each with one line about how it ended. Smiling if it went well. */
  private crew(id: 'guide' | 'witness' | 'silence'): void {
    const glad = id === 'guide';
    CREW_LINES[id].forEach(([face, name, line], i) => {
      const x = 64 + i * 88;
      const who = name || store.state.player.name.toUpperCase();
      const parts: Phaser.GameObjects.GameObject[] = [
        this.add.rectangle(x - 33, 76, 66, 66, COLORS.wallDark).setOrigin(0).setStrokeStyle(1, COLORS.panelEdge),
        this.add.image(x - 32, 77, this.textures.exists(`portrait_${face}_glad`) && glad ? `portrait_${face}_glad` : `portrait_${face}`).setOrigin(0).setScale(2),
        txt(this, x, 146, who, { originX: 0.5, color: face === 'cadet' ? COLORS.cyan : COLORS.amber }),
        txt(this, x, 158, line, { originX: 0.5, maxWidth: 86 }),
      ];
      for (const o of parts) (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0);
      this.tweens.add({ targets: parts, alpha: 1, duration: 400, delay: i * 400 });
      this.time.delayedCall(i * 400, () => Sfx.blip());
    });
  }

  /** The Visitor's last scene: the seed ark itself, doing what this ending says. */
  private farewell(id: 'guide' | 'witness' | 'silence'): void {
    const [rings, ship] = visitorShip(this, GAME_W / 2, 196, 1, -4, true, 'big') as [Phaser.GameObjects.Sprite, Phaser.GameObjects.Sprite];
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
    const missed: string[] = [];
    if (!s.flags.endingGuide) missed.push('the A WAY HOME ending');
    if (s.lexicon.confirmedPages.length < PAGES.length) missed.push('a Lexicon page');
    if (s.flags.check_d1_empathy === undefined && s.flags.check_d3_empathy === undefined) missed.push('the EMPATHY lines');
    if (!s.flags.droneSent) missed.push('the repair drone');
    const lastLine = missed.length ? `Still to find: ${missed.join(', ')}.` : 'You found everything. Thank you for playing.';
    // The box is sized to what is in it: two rows of numbers, then one or two lines about what is left to find.
    const probe = txt(this, 0, 0, lastLine, { maxWidth: GAME_W - 152 });
    const extra = probe.height > 12 ? 12 : 0;
    probe.destroy();
    const Y = 178;
    frame(this, 60, Y, GAME_W - 120, 50 + extra);
    txt(this, 76, Y + 6, `Time ${playTime()}`, {});
    txt(this, GAME_W - 76, Y + 6, `Mission clock: ${s.clockHours} h left`, { color: COLORS.dim, originX: 1 });
    levelBadge(this, 156, Y + 6);
    txt(this, 76, Y + 20, 'Real science', { color: COLORS.dim });
    iconRow(this, 156, Y + 21, 'flask', SCIENCE_TOTAL, scienceFound());
    txt(this, 76, Y + 34, lastLine, { color: COLORS.violet, maxWidth: GAME_W - 152 });
    hintBar(this, GAME_W / 2, GAME_H - 24, [['E', 'title screen']]);
    Sfx.confirm();
    this.ready = true;
  }

  override update(): void {
    if (this.ready && (this.keys.just('confirm') || this.clicked)) this.scene.start('Title');
    this.clicked = false;
  }
}
