/**
 * Room.ts — the Comms Module: the one room of the vertical slice.
 *
 * It ties the three pillars together:
 *   SURVIVE  the power panel  → POWER GRID puzzle → lights and the "Power audit" card
 *   DECODE   the signal console → Lexicon pages   → "Counting pattern", "Prime sequence" cards
 *   CONVINCE the Commander     → a debate that uses those cards, with one skill check
 *
 * Interaction rules (GDD §9): E reaches anything
 * within about two tiles, and a target stays selected for a moment after you
 * pass it, so pressing E while running works.
 */
import Phaser from 'phaser';
import { CHAR_FRAMES } from '../art/textures';
import { COLORS, GAME_H, GAME_W, TILE } from '../config';
import { PAGES, evidenceById } from '../content';
import type { GameEvent } from '../core/commands';
import { InkRunner } from '../dialogue/inkRunner';
import { autosave, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { levelProgress } from '../systems/xp';
import { DialogueBox } from '../ui/DialogueBox';
import { txt } from '../ui/text';

// '#' wall, '.' floor. 22 × 11 tiles, centred on screen.
const MAP = [
  '######################',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '#....................#',
  '######################',
];
const OX = (GAME_W - MAP[0]!.length * TILE) / 2;
const OY = 22;
const SPEED = 72;
const REACH = 30;
const GRACE_MS = 350;

interface Interactable {
  id: string;
  x: number;
  y: number;
  label: () => string;
  use: () => void | Promise<void>;
}
interface Solid { x: number; y: number; w: number; h: number }

export class Room extends Phaser.Scene {
  private keys!: Input;
  private box!: DialogueBox;
  private ink!: InkRunner;
  private player!: Phaser.GameObjects.Sprite;
  private facing: 'down' | 'up' | 'side' = 'down';
  private walkTime = 0;
  private solids: Solid[] = [];
  private things: Interactable[] = [];
  private lastTarget: Interactable | null = null;
  private lastTargetAt = 0;
  private prompt!: Phaser.GameObjects.BitmapText;
  private objective!: Phaser.GameObjects.BitmapText;
  private stats!: Phaser.GameObjects.BitmapText;
  private xpBar!: Phaser.GameObjects.Rectangle;
  private dark!: Phaser.GameObjects.Rectangle;
  private lamp!: Phaser.GameObjects.Image;
  private panelLed!: Phaser.GameObjects.Rectangle;
  private screenGlyphs: Phaser.GameObjects.GameObject[] = [];
  private busy = false;
  private toastY = 0;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super('Room');
  }

  create(): void {
    this.keys = new Input(this);
    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.solids = [];
    this.things = [];
    this.screenGlyphs = [];
    this.busy = false;
    this.lastTarget = null;
    const tileX = (c: number) => OX + c * TILE, tileY = (r: number) => OY + r * TILE;

    MAP.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        this.add.image(tileX(c), tileY(r), row[c] === '#' ? 'wall' : 'floor').setOrigin(0).setDepth(row[c] === '#' ? 1 : 0);
        if (row[c] === '#') this.solids.push({ x: tileX(c), y: tileY(r), w: TILE, h: TILE });
      }
    });
    txt(this, tileX(1) + 2, tileY(0) + 4, 'COMMS MODULE', { color: COLORS.steel }).setDepth(2);

    // --- Power panel on the east wall ---
    const px = tileX(20), py = tileY(3);
    this.add.image(px, py - 8, 'panel').setOrigin(0).setDepth(py);
    this.panelLed = this.add.rectangle(px + 7, py - 4, 3, 3, COLORS.warn).setDepth(3500);
    this.solids.push({ x: px, y: py, w: 16, h: 16 });
    this.things.push({ id: 'panel', x: px + 8, y: py + 14, label: () => (this.powered ? 'Check the grid' : 'Open the power panel'), use: () => this.usePanel() });

    // --- Signal console on the west side ---
    const cx = tileX(2), cy = tileY(7);
    this.add.image(cx, cy - 4, 'console').setOrigin(0).setDepth(cy);
    this.solids.push({ x: cx, y: cy + 4, w: 24, h: 12 });
    this.things.push({ id: 'console', x: cx + 12, y: cy + 18, label: () => (store.state.flags.lexiconOpen ? 'Open the Lexicon' : 'Use the signal console'), use: () => this.useConsole() });

    // --- The Commander ---
    const kx = tileX(15) + 8, ky = tileY(8);
    const commander = this.add.sprite(kx, ky, 'commander', CHAR_FRAMES.down0).setOrigin(0.5, 1).setDepth(ky);
    this.tweens.add({ targets: commander, y: ky - 1, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.solids.push({ x: kx - 5, y: ky - 5, w: 10, h: 5 });
    this.things.push({ id: 'commander', x: kx, y: ky, label: () => 'Talk to the Commander', use: () => this.useCommander() });

    // --- The cadet ---
    const start = store.state.position ?? { room: 'comms', x: tileX(10), y: tileY(6) };
    this.player = this.add.sprite(start.x, start.y, 'cadet', CHAR_FRAMES.down0).setOrigin(0.5, 1);

    // --- Darkness: a dark sheet over the room, and a soft helmet lamp ---
    this.dark = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x02030a, 0.78).setOrigin(0).setDepth(3000);
    this.lamp = this.add.image(0, 0, 'glow').setDepth(3001).setBlendMode(Phaser.BlendModes.ADD).setTint(COLORS.amber).setAlpha(0.4).setScale(1.3);
    this.tweens.add({ targets: this.panelLed, alpha: 0.25, duration: 500, yoyo: true, repeat: -1 });
    this.applyPower(false);

    // --- HUD ---
    this.objective = txt(this, 6, 5, '', { color: COLORS.amber }).setDepth(4000);
    this.stats = txt(this, GAME_W - 6, 5, '', { originX: 1 }).setDepth(4000);
    this.add.rectangle(GAME_W - 66, 16, 60, 2, COLORS.steel).setOrigin(0).setDepth(4000);
    this.xpBar = this.add.rectangle(GAME_W - 66, 16, 0, 2, COLORS.cyan).setOrigin(0).setDepth(4000);
    this.prompt = txt(this, 0, 0, '', { originX: 0.5, color: COLORS.text }).setDepth(4000);
    this.box = new DialogueBox(this);
    this.ink = new InkRunner(store);

    this.unsubscribe = store.subscribe((events) => this.onEvents(events));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    this.events.on(Phaser.Scenes.Events.RESUME, (_sys: unknown, data?: { from?: string; solved?: boolean }) => void this.onResume(data));
    this.refreshHud();

    if (!store.state.flags.wakeDone) {
      void this.talk('wake').then(() => store.dispatch({ type: 'setFlag', name: 'wakeDone', value: true }));
    }
  }

  private get powered(): boolean {
    return store.state.solvedPuzzles.includes('power_grid_l1');
  }

  // ------------------------------------------------------------------ interactions
  private async talk(knot: string): Promise<void> {
    this.busy = true;
    await this.ink.run(knot, this.box);
    this.busy = false;
    this.refreshHud();
  }

  private usePanel(): void {
    if (this.powered) return void this.talk('panel_done');
    this.scene.launch('PowerGrid');
    this.scene.pause();
  }

  private async useConsole(): Promise<void> {
    if (!this.powered) return this.talk('console_locked');
    if (!store.state.flags.lexiconOpen) {
      await this.talk('console_intro');
      store.dispatch({ type: 'setFlag', name: 'lexiconOpen', value: true });
    }
    this.openLexicon();
  }

  private openLexicon(): void {
    this.scene.launch('Lexicon');
    this.scene.pause();
  }

  private async useCommander(): Promise<void> {
    const s = store.state;
    if (s.flags.debateDone) return this.talk('commander_done');
    if (!s.lexicon.confirmedPages.includes('p1_count')) return this.talk('commander_busy');
    await this.talk('debate');
    this.savePoint();
    if (store.state.protocolChoicesPending > 0 || store.state.statPoints > 0) {
      this.scene.launch('LevelUp');
      this.scene.pause();
    } else {
      this.scene.start('Summary');
    }
  }

  private async onResume(data?: { from?: string; solved?: boolean }): Promise<void> {
    this.keys.reset();
    if (data?.from === 'PowerGrid' && data.solved) {
      this.applyPower(true);
      this.savePoint();
      await this.talk('panel_done');
    } else if (data?.from === 'LevelUp') {
      this.scene.start('Summary');
      return;
    } else if (data?.from === 'Lexicon') {
      this.drawScreenGlyphs();
      this.savePoint();
    }
    this.refreshHud();
  }

  private savePoint(): void {
    store.dispatch({ type: 'setPosition', room: 'comms', x: Math.round(this.player.x), y: Math.round(this.player.y) });
    autosave();
  }

  // ------------------------------------------------------------------ lights
  /** Lights off: a dark sheet and a helmet lamp. Lights on: the sheet fades away. */
  private applyPower(animate: boolean): void {
    if (!this.powered) return;
    this.tweens.killTweensOf(this.panelLed);
    this.panelLed.setFillStyle(COLORS.good).setAlpha(1);
    if (animate) {
      Sfx.powerUp();
      this.tweens.add({ targets: this.dark, alpha: 0, duration: 900, ease: 'Quad.Out' });
      this.tweens.add({ targets: this.lamp, alpha: 0, duration: 900 });
    } else {
      this.dark.setAlpha(0);
      this.lamp.setAlpha(0);
    }
    this.drawScreenGlyphs();
  }

  /** The console screen shows the signal's glyphs; confirmed ones are translated. */
  private drawScreenGlyphs(): void {
    this.screenGlyphs.forEach((o) => o.destroy());
    this.screenGlyphs = [];
    if (!this.powered) return;
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);
    const x0 = OX + 2 * TILE - 6, y0 = OY + 5 * TILE - 2;
    ['g_one', 'g_two', 'g_three', 'g_five'].forEach((g, i) => {
      this.screenGlyphs.push(this.add.image(x0 + i * 24, y0, `glyph_${g}`).setOrigin(0).setTint(COLORS.violet).setDepth(2));
      // Once a page is confirmed, its glyphs are translated out in the world too.
      if (known[g]) this.screenGlyphs.push(txt(this, x0 + i * 24 + 4, y0 + 11, known[g]!, { color: COLORS.good, originX: 0.5 }).setDepth(2));
    });
  }

  // ------------------------------------------------------------------ HUD
  private refreshHud(): void {
    const s = store.state;
    const p1 = s.lexicon.confirmedPages.includes('p1_count');
    this.objective.setText(
      !this.powered ? 'Restore power: the panel on the east wall'
        : !s.flags.lexiconOpen ? 'Check the signal console (west side)'
          : !p1 ? 'Decode the first Lexicon page (console, or press Tab)'
            : !s.flags.debateDone ? 'Talk to the Commander. More pages mean more evidence.'
              : 'Done',
    );
    this.stats.setText(`LV ${s.level}   ${s.clockHours} h left`);
    this.xpBar.width = Math.round(60 * levelProgress(s.xp));
  }

  private onEvents(events: GameEvent[]): void {
    for (const e of events) {
      if (e.type === 'xpGained') this.toast(`+${e.amount} XP  ${e.reason}`, COLORS.cyan);
      else if (e.type === 'evidenceGained') this.toast(`Evidence card: ${evidenceById(e.id)?.title ?? e.id}`, COLORS.violet);
      else if (e.type === 'trustChanged') this.toast(`Commander trust ${e.delta > 0 ? '+' : ''}${e.delta}`, e.delta > 0 ? COLORS.good : COLORS.warn);
      else if (e.type === 'levelUp') this.toast(`LEVEL ${e.level}!`, COLORS.amber);
    }
    if (this.objective) this.refreshHud();
  }

  private toast(message: string, color: number): void {
    const t = txt(this, GAME_W / 2, 24 + this.toastY, message, { originX: 0.5, color }).setDepth(6000);
    this.toastY = (this.toastY + 10) % 40;
    this.tweens.add({ targets: t, alpha: 0, delay: 1600, duration: 500, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------------ frame update
  override update(_time: number, delta: number): void {
    this.box.update(this.keys, delta);
    this.lamp.setPosition(this.player.x, this.player.y - 10);
    if (this.busy || this.box.isOpen) {
      this.prompt.setVisible(false);
      return;
    }
    this.move(delta);
    const target = this.findTarget();
    this.prompt.setVisible(Boolean(target));
    if (target) this.prompt.setText(`[E] ${target.label()}`).setPosition(Math.round(Phaser.Math.Clamp(target.x, 60, GAME_W - 60)), Math.round(target.y - 38));
    if (target && this.keys.just('confirm')) void target.use();
    else if (this.keys.just('lexicon') && store.state.flags.lexiconOpen) this.openLexicon();
  }

  private move(delta: number): void {
    let dx = (this.keys.down('right') ? 1 : 0) - (this.keys.down('left') ? 1 : 0);
    let dy = (this.keys.down('down') ? 1 : 0) - (this.keys.down('up') ? 1 : 0);
    const moving = dx !== 0 || dy !== 0;
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    const step = (SPEED * delta) / 1000;
    // Move on each axis separately, so the cadet slides along walls instead of sticking.
    if (dx && !this.blocked(this.player.x + dx * step, this.player.y)) this.player.x += dx * step;
    if (dy && !this.blocked(this.player.x, this.player.y + dy * step)) this.player.y += dy * step;
    if (moving) {
      this.facing = Math.abs(dx) >= Math.abs(dy) ? 'side' : dy > 0 ? 'down' : 'up';
      if (dx) this.player.setFlipX(dx < 0);
      this.walkTime += delta;
    } else {
      this.walkTime = 0;
    }
    const frame = Math.floor(this.walkTime / 160) % 2;
    this.player.setFrame(CHAR_FRAMES[`${this.facing}${frame as 0 | 1}`]);
    this.player.setDepth(this.player.y);
  }

  /** The cadet's feet are a small box; it may not overlap a wall or a solid prop. */
  private blocked(x: number, y: number): boolean {
    const fx = x - 4, fy = y - 4, fw = 8, fh = 4;
    return this.solids.some((s) => fx < s.x + s.w && fx + fw > s.x && fy < s.y + s.h && fy + fh > s.y);
  }

  private findTarget(): Interactable | null {
    const px = this.player.x, py = this.player.y - 4;
    let best: Interactable | null = null, bestD = REACH;
    for (const t of this.things) {
      const d = Math.hypot(t.x - px, t.y - py);
      if (d < bestD) { best = t; bestD = d; }
    }
    const now = this.time.now;
    if (best) { this.lastTarget = best; this.lastTargetAt = now; return best; }
    if (this.lastTarget && now - this.lastTargetAt < GRACE_MS) return this.lastTarget;
    return null;
  }
}
