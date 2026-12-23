/**
 * Title.ts — title screen: New Game, Continue, Levels (so a judge can open any
 * of the three levels directly), How to Play.
 */
import Phaser from 'phaser';
import { Music } from '../audio/music';
import { starfield, visitorStar } from '../art/backdrop';
import { COLORS, GAME_H, GAME_W, TEAM_ID } from '../config';
import { continueAvailable, loadAutosave, startChapter } from '../game';
import { Input } from '../input';
import { frame, hintBar } from '../ui/kit';
import { LOGO_W, showLogo } from '../ui/Logo';
import { Menu } from '../ui/Menu';
import { txt } from '../ui/text';
import { CADET } from '../art/characters';

export class Title extends Phaser.Scene {
  /** Removes the Credits panel, when it is open. */
  private closeOverlay: (() => void) | null = null;
  private keyBar: Phaser.GameObjects.GameObject[] = [];
  /** True while a sub-menu is showing (ESC goes back to the main menu). */
  private sub = false;
  private keys!: Input;
  private menu!: Menu;
  private shownAt = 0;

  constructor() {
    super('Title');
  }

  create(): void {
    this.keys = new Input(this);
    Music.play('title');
    this.keys.reset();
    this.shownAt = performance.now();
    this.cameras.main.fadeIn(300, 5, 6, 26);
    starfield(this, { sun: { x: 40, y: 44 } });

    this.drawHeroes();

    showLogo(this, Math.round((GAME_W - LOGO_W) / 2), 12);
    this.keyBar = [txt(this, GAME_W / 2, 84, 'The stars are counting on you.', { originX: 0.5, color: COLORS.violet })]; // put away with the key bar while a sheet is up

    frame(this, 262, 118, 140, 90); // room for five items, clear of the key hints below
    this.showMain();
    this.keyBar.push(...hintBar(this, 332, 214, [['W', ''], ['S', 'choose'], ['E', 'select']]));
    // One line, bottom centre: on a phone the touch buttons sit in the bottom corners, so nothing goes there.
    if (TEAM_ID) txt(this, GAME_W / 2, GAME_H - 13, `TEAM ID: ${TEAM_ID}`, { color: COLORS.steel, originX: 0.5 });
  }

  override update(): void {
    // Keys pressed to skip the logo must not also pick a menu item.
    if (performance.now() - this.shownAt < 250) { this.keys.just('confirm'); return; }
    // ESC backs out of a sub-menu (Levels, Credits, the "replace your save?" question) to the main one.
    if (this.keys.just('back') && this.sub) { this.closeOverlay?.(); this.showMain(); return; }
    this.menu.update(this.keys);
  }

  /** The cadet and WREN stand on top of the station, looking out at the Visitor as its count comes in. */
  private drawHeroes(): void {
    // The roof of the station along the bottom of the screen: plates, seams, a trim line, two lit ports.
    const hull = this.add.graphics();
    const box = (colour: number, x: number, y: number, w: number, h: number) => hull.fillStyle(colour, 1).fillRect(x, y, w, h);
    box(COLORS.ink, 0, 235, GAME_W, 35);
    box(0xf4f1ff, 0, 236, GAME_W, 1);
    box(COLORS.hull, 0, 237, GAME_W, 4);
    box(COLORS.orange, 0, 241, GAME_W, 1);
    box(COLORS.hullShade, 0, 242, GAME_W, 9);
    box(COLORS.steel, 0, 251, GAME_W, 2);
    for (let x = 22; x < GAME_W; x += 46) { box(COLORS.steel, x, 237, 1, 14); box(0xf4f1ff, x + 3, 238, 1, 1); box(0xf4f1ff, x - 3, 238, 1, 1); }
    for (const x of [58, 196]) { box(COLORS.ink, x, 244, 12, 6); box(COLORS.amber, x + 1, 245, 10, 4); box(0xfff6a8, x + 1, 245, 10, 1); }

    // The cadet, large and in profile so the face shows, looking up toward the Visitor; WREN bobbing at the shoulder.
    this.add.ellipse(104, 236, 36, 5, 0x000000, 0.4);
    const hero = this.add.sprite(104, 236, 'cadet', CADET.side.idle).setOrigin(0.5, 1).setScale(3);
    // A slow breath: one pixel up and down, so the hero is never a still picture.
    this.tweens.add({ targets: hero, y: 235, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const wren = this.add.sprite(150, 180, 'wren', 0).setScale(2); // smaller than the cadet: a pocket-sized buddy
    this.tweens.add({ targets: wren, y: 185, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.time.addEvent({ delay: 140, loop: true, callback: () => { if (wren.frame.name !== '2') wren.setFrame(wren.frame.name === '0' ? 1 : 0); } });
    this.time.addEvent({ delay: 2900, loop: true, callback: () => { wren.setFrame(2); this.time.delayedCall(170, () => wren.setFrame(0)); } });

    // The Visitor, far off, and its count falling toward them: 1, 2, 3, 5, 7.
    const far = { x: 424, y: 52 };
    visitorStar(this, far.x, far.y, 2, 0);
    let t = 0;
    for (const count of [1, 2, 3, 5, 7]) {
      for (let k = 0; k < count; k++) {
        const dot = this.add.rectangle(far.x, far.y, 2, 2, COLORS.violet).setAlpha(0).setDepth(-7);
        this.tweens.add({ targets: dot, x: 148, y: 182, alpha: { from: 0.9, to: 0.2 }, duration: 2600, delay: t, repeat: -1, repeatDelay: 6600, onRepeat: () => dot.setPosition(far.x, far.y) });
        t += 170;
      }
      t += 600;
    }
  }

  private showMain(): void {
    this.sub = false;
    this.menu?.destroy();
    const newGame = { label: 'New Game', run: () => this.replacing(() => this.scene.start('ColdOpen')) };
    const resume = { label: 'Continue', enabled: continueAvailable(), run: () => { if (loadAutosave()) this.scene.start('Station'); } };
    // With a saved game, Continue comes first, so the cursor starts on it.
    this.menu = new Menu(this, 288, 128, [
      ...(continueAvailable() ? [resume, newGame] : [newGame, resume]),
      { label: 'Level select', run: () => this.showLevels() },
      { label: 'How to Play', run: () => this.scene.start('HowToPlay') },
      { label: 'Credits', run: () => this.showCredits() },
    ], 15);
  }

  /** Who made what, and the licences of the few things we did not make (full texts in LICENSES.txt). */
  private showCredits(): void {
    this.sub = true;
    this.menu.destroy();
    const lines: [string, number][] = [
      ['KINDLESTAR', COLORS.amber],
      [TEAM_ID ? `TEAM ID: ${TEAM_ID}` : 'A first-contact story with no fighting', COLORS.dim],
      ['Created by our team.', COLORS.text],
      ['Built using Claude, an AI coding assistant.', COLORS.text],
      ['Art, music and puzzles are original to this game.', COLORS.text],
      ['Text font: m5x7 by Daniel Linssen', COLORS.text],
      ['Key icons: PromptFont by Yukari Hafner (SIL OFL 1.1)', COLORS.text],
      ['Engine: Phaser (MIT)   Dialogue: ink by inkle (MIT)', COLORS.text],
      ['Full licence texts: LICENSES.txt, next to the game', COLORS.dim],
    ];
    // A solid dark sheet over the whole title, above everything on it, so nothing shows through or round the panel.
    const sheet = this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.ink, 1).setOrigin(0).setDepth(100);
    const panel = frame(this, 40, 30, GAME_W - 80, 186, 'CREDITS').setDepth(101);
    const parts: Phaser.GameObjects.GameObject[] = [sheet, panel];
    lines.forEach(([line, color], i) => parts.push(txt(this, GAME_W / 2, 44 + i * 16 + (i >= 2 ? 6 : 0), line, { originX: 0.5, color }).setDepth(102)));
    // The title's own key bar is put away while the sheet is up (it would sit on the panel's bottom edge).
    const showKeys = (on: boolean) => { for (const o of this.keyBar) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(on); };
    showKeys(false);
    this.closeOverlay = () => { parts.forEach((o) => o.destroy()); showKeys(true); this.closeOverlay = null; };
    this.menu = new Menu(this, GAME_W / 2 - 14, 196, [{ label: 'Back', run: () => { this.closeOverlay?.(); this.showMain(); } }], 16);
    this.menu.setDepth(102);
  }

  /** Starting again replaces the saved game, so ask first when there is one. */
  private replacing(start: () => void, what = 'Start over'): void {
    if (!continueAvailable()) return start();
    this.sub = true;
    this.menu.destroy();
    // Say plainly what each choice does: start what was picked (and lose the save), or go back.
    this.menu = new Menu(this, 288, 128, [
      { label: what, detail: 'This replaces your saved game.', run: start },
      { label: 'Cancel', detail: 'Keep your save and go back.', run: () => this.showMain() },
    ], 16, 180, 130);
  }

  private showLevels(): void {
    this.sub = true;
    this.menu.destroy();
    const open = (chapter: 1 | 2 | 3) => () => this.replacing(() => { if (continueAvailable()) loadAutosave(); /* so the level keeps your cadet's name */ startChapter(chapter); this.scene.start('LevelCard', { level: chapter }); }, `Start Level ${chapter}`);
    this.menu = new Menu(this, 288, 128, [
      { label: 'Level 1: Static', run: () => this.replacing(() => this.scene.start('ColdOpen'), 'Start Level 1') },
      { label: 'Level 2: Handshake', run: open(2) },
      { label: 'Level 3: Trajectory', run: open(3) },
      { label: 'Back', run: () => this.showMain() },
    ], 16);
  }
}
