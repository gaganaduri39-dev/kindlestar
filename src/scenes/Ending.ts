/**
 * Ending.ts — one of three endings, chosen by the final debate and the player's
 * last decision. All three are hopeful, and nothing is harmed in any of them.
 * A summary follows, with what the player missed, to invite another run.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield, visitorShip } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W } from '../config';
import { GLYPHS, PAGES } from '../content';
import { store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { frame, hintBar, iconRow } from '../ui/kit';
import { txt } from '../ui/text';
import { clockStanding, levelBadge, playTime } from './LevelComplete';
import { SCIENCE_TOTAL, scienceFound } from './ScienceLog';

const ENDINGS = {
  guide: { title: 'A WAY HOME', number: 1, color: COLORS.amber, lines: ['You send the route. One short message, sixty watts.', 'The Visitor turns, slowly, and begins to fall toward Neptune.', 'It will take 340 years. None of you will see it arrive.', 'It sends one last word before it goes. You can read it now: HOME.'] },
  witness: { title: 'WE WATCHED', number: 2, color: COLORS.cyan, lines: ['You keep the dish on and your distance.', 'The crew records every sign it sends, for whoever comes next.', 'After nine days the Visitor drifts on, still calling.', 'Somebody, some day, will know what to say back.'] },
  silence: { title: 'THE QUIET', number: 3, color: COLORS.violet, lines: ['You close the channel. The station is quiet and safe.', 'The Visitor waits a while longer. Then it moves on.', 'Weeks later WREN finds one last message in the recorder.', 'Two signs, sent to nobody: WE. PATH.'] },
} as const;

/** What everyone says at the end, by ending: the cadet, WREN, then the crew. */
const CREW_LINES: Record<'guide' | 'witness' | 'silence', [string, string, string][]> = {
  guide: [['cadet', '', 'Safe travels.'], ['wren', 'WREN', 'It heard us.'], ['commander', 'COMMANDER', 'Good call.'], ['sato', 'SATO', 'It goes home.'], ['juno', 'JUNO', 'Worth it.']],
  witness: [['cadet', '', 'We saw it.'], ['wren', 'WREN', 'All recorded.'], ['commander', 'COMMANDER', 'Enough for now.'], ['sato', 'SATO', 'Keep listening.'], ['juno', 'JUNO', 'Next time.']],
  silence: [['cadet', '', 'Was it right?'], ['wren', 'WREN', 'Channel shut.'], ['commander', 'COMMANDER', 'Safe. For now.'], ['sato', 'SATO', 'It asked.'], ['juno', 'JUNO', 'Quiet again.']],
};

/**
 * What each crew member says at the end depends on the game you played: the Commander on whether the
 * clock ran late, Dr. Sato and Juno on how much they came to trust you.
 */
function lastWords(face: string, line: string): string {
  const trust = store.state.trust;
  if (face === 'commander' && clockStanding(3).label !== 'on time') return 'Too close, Cadet.';
  if (face === 'sato') return trust.sato >= 75 ? 'You listened.' : trust.sato < 45 ? 'You rushed it.' : line; // (short: one line under the portrait)
  if (face === 'juno') return trust.juno >= 75 ? "I'd crew again." : trust.juno < 45 ? 'Ask me first.' : line;
  return line;
}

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
    const stage = this.farewell(id);
    txt(this, GAME_W / 2, 30, `ENDING ${end.number} OF 3`, { originX: 0.5, color: COLORS.dim });
    txt(this, GAME_W / 2, 44, end.title, { scale: 3, originX: 0.5, color: end.color });
    const shown = end.lines.map((line, i) => {
      const t = txt(this, GAME_W / 2, 92 + i * 16, line, { originX: 0.5 }).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 500, delay: 800 + i * 2500 });
      this.time.delayedCall(800 + i * 2500, () => Sfx.blip());
      return t;
    });
    // Then the scene clears for what the Visitor said last, in its own signs, large enough to read;
    // after that the crew each have a word, and the summary follows.
    const wordAt = 800 + end.lines.length * 2500 + 1200;
    this.time.delayedCall(wordAt, () => this.tweens.add({ targets: [...shown, ...stage], alpha: 0, duration: 400, onComplete: () => this.lastWord(id) }));
    this.time.delayedCall(wordAt + 3400, () => this.crew(id));
    this.time.delayedCall(wordAt + 6400, () => this.showSummary());
  }

  /**
   * The last thing the Visitor sent, drawn big in the middle of the screen with its meaning under it:
   * HOME (it is on its way), WE PATH (it went on alone), or the whole record of signs (kept for later).
   */
  private lastWord(id: 'guide' | 'witness' | 'silence'): void {
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (id === 'witness') {
      // Every sign it ever sent, in two rows: the record the crew keeps.
      GLYPHS.forEach((g, k) => parts.push(this.add.image(GAME_W / 2 - 115 + (k % 10) * 24, 104 + Math.floor(k / 10) * 28, `glyph_${g.id}`).setOrigin(0).setScale(2).setTint(COLORS.violet)));
      parts.push(txt(this, GAME_W / 2, 166, 'Every sign, kept for whoever comes next.', { originX: 0.5, color: COLORS.cyan }));
    } else {
      const words: [string, string][] = id === 'guide' ? [['g_home', 'HOME']] : [['g_we', 'WE'], ['g_path', 'PATH']];
      words.forEach(([glyph, word], k) => {
        const x = GAME_W / 2 + (k - (words.length - 1) / 2) * 110;
        parts.push(this.add.sprite(x, 122, 'ping').setScale(4).play('visitor-ping'));
        parts.push(this.add.image(x, 122, `glyph_${glyph}`).setScale(8).setTint(COLORS.violet));
        parts.push(txt(this, x, 170, word, { scale: 2, originX: 0.5, color: COLORS.amber }));
      });
    }
    for (const o of parts) (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0);
    this.tweens.add({ targets: parts, alpha: 1, duration: 500 });
    this.tweens.add({ targets: parts, alpha: 0, duration: 400, delay: 2800, onComplete: () => parts.forEach((o) => o.destroy()) });
    this.cameras.main.flash(250, 201, 166, 255);
    Sfx.confirm();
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
        txt(this, x, 158, lastWords(face, line), { originX: 0.5, maxWidth: 86 }),
      ];
      for (const o of parts) (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(0);
      this.tweens.add({ targets: parts, alpha: 1, duration: 400, delay: i * 400 });
      this.time.delayedCall(i * 400, () => Sfx.blip());
    });
  }

  /**
   * The Visitor's last scene, staged in the lower half of the screen: our station, the Visitor,
   * and what this ending does. Returns everything it drew, so the scene can clear it afterwards.
   *   A WAY HOME: pulses cross from the station; the route lights up dot by dot past Neptune;
   *               the ark turns, follows it, shrinks with distance, swings past the planet and is gone.
   *   WE WATCHED: the ark keeps sending and the station records every pulse, until it drifts on.
   *   THE QUIET:  the station's dish light goes out; the ark dims, waits, and moves on.
   */
  private farewell(id: 'guide' | 'witness' | 'silence'): Phaser.GameObjects.GameObject[] {
    const stage: Phaser.GameObjects.GameObject[] = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => { stage.push(o); return o; };
    const dot = (x: number, y: number, colour: number): Phaser.GameObjects.Rectangle => keep(this.add.rectangle(Math.round(x), Math.round(y), 2, 2, colour).setOrigin(0.5));
    /** A pulse that crosses from one point to another, `delay` ms from now. */
    const pulse = (from: { x: number; y: number }, to: { x: number; y: number }, colour: number, delay: number): void => {
      const p = dot(from.x, from.y, colour).setAlpha(0);
      this.tweens.add({ targets: p, x: to.x, y: to.y, duration: 900, delay, onStart: () => { p.setAlpha(1); Sfx.pulse(1); }, onComplete: () => p.setAlpha(0) });
    };
    if (id === 'guide') {
      // Left: the Sun, and Neptune on its dotted orbit. Right: us. Between: the Visitor.
      const sun = { x: 44, y: 200 }, R = 84, rad = Phaser.Math.DegToRad;
      keep(this.add.image(sun.x, sun.y, 'chart_sun'));
      for (let a = -74; a <= 36; a += 6) dot(sun.x + Math.cos(rad(a)) * R, sun.y + Math.sin(rad(a)) * R, COLORS.steel);
      const nep = { x: Math.round(sun.x + Math.cos(rad(-28)) * R), y: Math.round(sun.y + Math.sin(rad(-28)) * R) };
      keep(this.add.image(nep.x, nep.y, 'chart_neptune').setDepth(1));
      keep(txt(this, nep.x + 4, nep.y + 8, 'Neptune', { color: COLORS.cyan }));
      const home = { x: 436, y: 178 };
      keep(this.add.image(home.x, home.y, 'mini_station'));
      keep(txt(this, home.x, home.y + 10, 'us', { originX: 0.5, color: COLORS.dim }));
      const start = { x: 324, y: 200 };
      const [rings, ship] = visitorShip(this, start.x, start.y, 1, 2, true, 'big') as [Phaser.GameObjects.Sprite, Phaser.GameObjects.Sprite];
      stage.push(rings, ship);
      this.tweens.killTweensOf(ship);
      // 1. We send the route: six pulses, station to Visitor.
      for (let k = 0; k < 6; k++) pulse({ x: home.x - 12, y: home.y }, { x: start.x + 56, y: start.y - 4 }, COLORS.cyan, 900 + k * 200);
      // 2. The route lights up, dot by dot: in past Neptune, and on, out toward its star.
      const inward = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(start.x - 44, start.y + 4), new Phaser.Math.Vector2(206, 236), new Phaser.Math.Vector2(nep.x + 12, nep.y + 8));
      const onward = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(nep.x + 12, nep.y + 8), new Phaser.Math.Vector2(nep.x + 2, nep.y - 16), new Phaser.Math.Vector2(nep.x - 62, nep.y - 6));
      [...inward.getPoints(20), ...onward.getPoints(8).slice(1)].forEach((p, i) => {
        const d = dot(p.x, p.y, COLORS.amber).setAlpha(0);
        this.tweens.add({ targets: d, alpha: 0.9, duration: 120, delay: 3200 + i * 60 });
      });
      // 3. It turns and follows the route, smaller and smaller, swings past Neptune and is gone.
      this.time.delayedCall(5000, () => {
        ship.setFlipX(true);
        rings.setVisible(false);
        const go = { t: 0 };
        this.tweens.add({
          targets: go, t: 1, duration: 4000, ease: 'Sine.InOut',
          onUpdate: () => {
            const p = inward.getPoint(go.t);
            ship.setPosition(Math.round(p.x), Math.round(p.y));
            if (go.t > 0.5 && ship.texture.key === 'visitor_big') ship.play('visitor-pulse'); // far enough to be the small ship
          },
          onComplete: () => {
            ship.anims.stop();
            ship.setTexture('visitor_tiny'); // a few pixels now
            const far = { t: 0 };
            this.tweens.add({ targets: far, t: 1, duration: 1900, ease: 'Sine.In', onUpdate: () => { const p = onward.getPoint(far.t); ship.setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(1 - far.t); } });
          },
        });
      });
      return stage;
    }
    // The other two endings: the station on the left, the Visitor in the middle.
    const home = { x: 58, y: 190 };
    keep(this.add.image(home.x, home.y, 'mini_station'));
    keep(txt(this, home.x, home.y + 10, 'us', { originX: 0.5, color: COLORS.dim }));
    const [rings, ship] = visitorShip(this, GAME_W / 2 + 20, 196, 1, 2, true, 'big') as [Phaser.GameObjects.Sprite, Phaser.GameObjects.Sprite];
    stage.push(rings, ship);
    this.tweens.killTweensOf(ship);
    if (id === 'witness') {
      // It keeps calling, and every pulse is recorded; after nine days it drifts on.
      for (let k = 0; k < 9; k++) pulse({ x: ship.x - 60, y: ship.y - 4 }, { x: home.x + 14, y: home.y }, COLORS.violet, 900 + k * 700);
      this.tweens.add({ targets: [ship, rings], x: 590, y: 184, duration: 6500, delay: 5200, ease: 'Sine.In' });
    } else {
      // The dish light goes out. The Visitor waits a while longer, its seeds dimming. Then it moves on.
      const light = dot(home.x + 9, home.y - 6, COLORS.cyan);
      this.tweens.add({ targets: light, alpha: 0.2, duration: 250, yoyo: true, repeat: 3, onComplete: () => light.setAlpha(0) });
      this.time.delayedCall(2500, () => { ship.anims.stop(); ship.setFrame(2); rings.setVisible(false); });
      this.tweens.add({ targets: ship, x: 560, y: 176, alpha: 0, duration: 6500, delay: 5200, ease: 'Sine.In' });
    }
    return stage;
  }

  private showSummary(): void {
    const s = store.state;
    const missed: string[] = [];
    // Why this ending: the choice that decided it, in one line.
    const why = s.flags.endingGuide ? 'Why: your evidence won the crew, and you sent the route.' : s.flags.endingWitness ? 'Why: you chose to record it and keep your distance.' : 'Why: you chose to close the channel.';
    if (!s.flags.endingGuide) missed.push('the A WAY HOME ending');
    if (s.lexicon.confirmedPages.length < PAGES.length) missed.push('a Lexicon page');
    if (s.flags.check_d1_empathy === undefined && s.flags.check_d3_empathy === undefined) missed.push('the EMPATHY lines');
    if (!s.flags.droneSent) missed.push('the repair drone');
    const lastLine = missed.length ? `Still to find: ${missed.join(', ')}.` : 'You found everything. Thank you for playing.';
    // The box is sized to what is in it: two rows of numbers, then one or two lines about what is left to find.
    const probe = txt(this, 0, 0, lastLine, { maxWidth: GAME_W - 152 });
    const extra = (probe.height > 12 ? 12 : 0) + 12; // one more line: why this ending
    probe.destroy();
    const Y = 170;
    frame(this, 60, Y, GAME_W - 120, 50 + extra);
    txt(this, 76, Y + 6, `Time ${playTime()}`, {});
    // The clock's colour says how it went: green on time, amber late, red very late.
    txt(this, GAME_W - 76, Y + 6, `Mission clock: ${s.clockHours} h left`, { color: clockStanding(3).colour, originX: 1 });
    levelBadge(this, 156, Y + 6);
    txt(this, 76, Y + 20, 'Real science', { color: COLORS.dim });
    iconRow(this, 156, Y + 21, 'flask', SCIENCE_TOTAL, scienceFound());
    txt(this, 76, Y + 34, why, { color: COLORS.amber });
    txt(this, 76, Y + 46, lastLine, { color: COLORS.violet, maxWidth: GAME_W - 152 });
    hintBar(this, GAME_W / 2, GAME_H - 13, [['E', 'title screen']]);
    Sfx.confirm();
    this.ready = true;
  }

  override update(): void {
    if (this.ready && (this.keys.just('confirm') || this.clicked)) this.scene.start('Title');
    this.clicked = false;
  }
}
