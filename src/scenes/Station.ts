/**
 * Station.ts — Kindlestar Station, seen from the side as a cutaway.
 *
 * WHAT: the whole station is on screen at once, like a doll's house: two decks
 * joined by a ladder, a dish on top, and the generator out on a boom. The cadet
 * walks along a deck (A/D) and climbs the ladder (W/S).
 * WHY a cutaway: the player always sees where every system is and how far apart
 * they are, so "the power bay is below the command deck" is something you see,
 * not something you are told. It also lets the lights come back module by module.
 *
 * The three pillars meet here:
 *   SURVIVE  breakers and air       → two hands-on repair puzzles
 *   DECODE   comms console             → the Lexicon
 *   CONVINCE the Commander             → a debate that uses what you found
 *
 * Interaction rules (GDD §9): E reaches anything within about two steps, and a
 * target stays selected for a moment after you pass it.
 */
import Phaser from 'phaser';
import { CHAR_FRAMES } from '../art/textures';
import { COLORS, GAME_H, GAME_W } from '../config';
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

type Deck = 'upper' | 'lower';
const FLOOR: Record<Deck, number> = { upper: 104, lower: 168 };
const CEILING: Record<Deck, number> = { upper: 52, lower: 116 };
/** How far along each deck the cadet can walk. */
const WALK: Record<Deck, [number, number]> = { upper: [52, 364], lower: [108, 364] };
const LADDER_X = 236;
const MODULES: { name: string; deck: Deck; x: number; w: number }[] = [
  { name: 'CUPOLA', deck: 'upper', x: 44, w: 56 },
  { name: 'COMMS', deck: 'upper', x: 100, w: 112 },
  { name: '', deck: 'upper', x: 212, w: 48 },
  { name: 'COMMAND', deck: 'upper', x: 260, w: 112 },
  { name: 'LIFE SUPPORT', deck: 'lower', x: 100, w: 112 },
  { name: '', deck: 'lower', x: 212, w: 48 },
  { name: 'POWER BAY', deck: 'lower', x: 260, w: 112 },
];
const WALK_SPEED = 62;
const CLIMB_SPEED = 46;
const REACH = 24;
const GRACE_MS = 350;

interface Interactable {
  id: string;
  x: number;
  deck: Deck;
  label: () => string;
  use: () => void | Promise<void>;
}

export class Station extends Phaser.Scene {
  private keys!: Input;
  private box!: DialogueBox;
  private ink!: InkRunner;
  private player!: Phaser.GameObjects.Sprite;
  private deck: Deck = 'upper';
  private climbing = false;
  private walkTime = 0;
  private things: Interactable[] = [];
  private lastTarget: Interactable | null = null;
  private lastTargetAt = 0;
  private prompt!: Phaser.GameObjects.BitmapText;
  private objective!: Phaser.GameObjects.BitmapText;
  private stats!: Phaser.GameObjects.BitmapText;
  private xpBar!: Phaser.GameObjects.Rectangle;
  private arrow!: Phaser.GameObjects.BitmapText;
  private darkness: Phaser.GameObjects.Rectangle[] = [];
  private torch!: Phaser.GameObjects.Image;
  private lamps: Phaser.GameObjects.GameObject[] = [];
  private breakerLed!: Phaser.GameObjects.Rectangle;
  private screenGlyphs: Phaser.GameObjects.GameObject[] = [];
  private busy = false;
  private toastY = 0;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super('Station');
  }

  create(): void {
    this.keys = new Input(this);
    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.things = [];
    this.darkness = [];
    this.lamps = [];
    this.screenGlyphs = [];
    this.busy = false;
    this.climbing = false;
    this.lastTarget = null;

    this.drawSpace();
    this.drawHull();
    this.drawProps();

    // The cadet.
    const start = store.state.position ?? { room: 'station', x: 176, y: FLOOR.upper };
    this.deck = start.y > 140 ? 'lower' : 'upper';
    this.player = this.add.sprite(start.x, FLOOR[this.deck], 'cadet', CHAR_FRAMES.stand).setOrigin(0.5, 1).setDepth(30);

    // Darkness inside the hull, and the cadet's hand torch.
    this.darkness.push(this.rect(42, 50, 332, 56, 0x020203, 40).setAlpha(0.82), this.rect(98, 114, 276, 56, 0x020203, 40).setAlpha(0.82));
    this.torch = this.add.image(0, 0, 'glow').setDepth(41).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc890).setAlpha(0.42);
    this.applyPower(false);

    // HUD.
    this.objective = txt(this, 6, 5, '', { color: COLORS.amber }).setDepth(4000);
    this.stats = txt(this, GAME_W - 6, 5, '', { originX: 1 }).setDepth(4000);
    this.rect(GAME_W - 66, 16, 60, 2, COLORS.steel, 4000);
    this.xpBar = this.rect(GAME_W - 66, 16, 0, 2, COLORS.cyan, 4000);
    this.prompt = txt(this, 0, 0, '', { originX: 0.5 }).setDepth(4000);
    // A small bouncing arrow shows where to go, so the goal text can stay short.
    this.arrow = txt(this, 0, 0, 'v', { originX: 0.5, color: COLORS.amber }).setDepth(4000);
    this.tweens.add({ targets: this.arrow, alpha: 0.35, duration: 450, yoyo: true, repeat: -1 });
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

  private get airSafe(): boolean {
    return store.state.solvedPuzzles.includes('air_loop_l1');
  }

  private get powered(): boolean {
    return store.state.solvedPuzzles.includes('power_grid_l1');
  }

  private rect(x: number, y: number, w: number, h: number, color: number, depth = 10): Phaser.GameObjects.Rectangle {
    return this.add.rectangle(x, y, w, h, color).setOrigin(0).setDepth(depth);
  }

  // ------------------------------------------------------------------ drawing
  /** Black space, stars, the Sun as just another star, and the Visitor. */
  private drawSpace(): void {
    for (let i = 0; i < 120; i++) {
      const star = this.rect(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H - 80), 1, 1, i % 7 === 0 ? 0xffe9c4 : 0xcfd6e6, 0).setAlpha(Phaser.Math.FloatBetween(0.15, 0.8));
      if (i % 5 === 0) this.tweens.add({ targets: star, alpha: 0.1, duration: Phaser.Math.Between(800, 2400), yoyo: true, repeat: -1 });
    }
    // The Sun: from 125 AU it is only the brightest star in the sky.
    this.rect(20, 30, 2, 2, 0xfff6d8, 1);
    this.rect(19, 31, 4, 1, 0xfff6d8, 1).setAlpha(0.5);
    this.rect(21, 29, 1, 4, 0xfff6d8, 1).setAlpha(0.5);
    // The Visitor: one violet point, slowly pulsing.
    const visitor = this.rect(446, 34, 2, 2, COLORS.violet, 1);
    this.tweens.add({ targets: visitor, alpha: 0.25, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private drawHull(): void {
    // Outer skin: cream plates with a shaded underside and an orange trim line.
    this.rect(40, 46, 336, 62, COLORS.hull);
    this.rect(96, 108, 280, 66, COLORS.hull);
    this.rect(40, 46, 336, 2, COLORS.amber);
    this.rect(96, 172, 280, 2, COLORS.hullShade);
    this.rect(40, 106, 56, 2, COLORS.hullShade);
    for (const [x, y] of [[40, 46], [374, 46], [40, 106], [96, 172], [374, 172]] as const) this.rect(x, y, 2, 2, COLORS.bg); // clipped corners
    // The slab between the decks, with service conduits.
    this.rect(98, 106, 276, 8, COLORS.hullShade);
    this.rect(98, 109, 276, 1, COLORS.steel);
    this.rect(98, 111, 276, 1, COLORS.amber).setAlpha(0.5);

    for (const m of MODULES) {
      const top = CEILING[m.deck], floor = FLOOR[m.deck];
      this.rect(m.x + 2, top, m.w - 4, floor - top, COLORS.wall, 11);
      for (let x = m.x + 16; x < m.x + m.w - 4; x += 16) this.rect(x, top, 1, floor - top, COLORS.wallDark, 11).setAlpha(0.5); // panel seams
      this.rect(m.x + 2, top + 30, m.w - 4, 1, COLORS.wallDark, 11).setAlpha(0.5);
      this.rect(m.x + 2, floor - 2, m.w - 4, 2, COLORS.floor, 12); // deck grating
      // Bulkhead frames: the top is solid, the bottom is an open doorway.
      this.rect(m.x, top, 2, floor - top - 30, COLORS.wallDark, 13);
      this.rect(m.x + m.w - 2, top, 2, floor - top - 30, COLORS.wallDark, 13);
      if (m.name) txt(this, m.x + 6, top + 3, m.name, { color: COLORS.wallDark }).setDepth(12);
      // Ceiling light: a fitting now, lit when power returns (see applyPower).
      this.rect(m.x + m.w / 2 - 6, top, 12, 2, COLORS.steel, 12);
    }

    // The ladder well through the slab, and the ladder.
    this.rect(228, 104, 16, 12, COLORS.wall, 11);
    this.rect(230, 62, 1, 106, COLORS.hullShade, 14);
    this.rect(241, 62, 1, 106, COLORS.hullShade, 14);
    for (let y = 66; y < 168; y += 6) this.rect(231, y, 10, 1, COLORS.hullShade, 14);

    // Outside: the dish on top, and the radioisotope generator out on its boom.
    this.rect(155, 34, 2, 12, COLORS.hullShade);
    this.rect(146, 30, 20, 2, COLORS.hull);
    this.rect(143, 26, 3, 4, COLORS.hull);
    this.rect(166, 26, 3, 4, COLORS.hull);
    this.rect(155, 24, 2, 6, COLORS.amber);
    this.rect(376, 140, 58, 2, COLORS.hullShade);
    for (let x = 382; x < 432; x += 8) this.rect(x, 137, 1, 8, COLORS.hullShade).setAlpha(0.6);
    this.rect(434, 132, 16, 18, COLORS.steel);
    for (let y = 133; y < 150; y += 3) this.rect(431, y, 22, 1, COLORS.hullShade); // cooling fins
    const heat = this.rect(441, 140, 2, 2, COLORS.amber);
    this.tweens.add({ targets: heat, alpha: 0.4, duration: 1500, yoyo: true, repeat: -1 });
    txt(this, 442, 154, 'RTG', { color: COLORS.steel, originX: 0.5 });
  }

  private drawProps(): void {
    const up = FLOOR.upper, low = FLOOR.lower;

    // CUPOLA: a window onto the dark.
    this.rect(52, 62, 28, 24, COLORS.wallDark, 13);
    this.rect(54, 64, 24, 20, 0x05060a, 13);
    for (const [x, y] of [[58, 68], [66, 80], [72, 70], [61, 76]] as const) this.rect(x, y, 1, 1, 0xcfd6e6, 13).setAlpha(0.7);
    const seen = this.rect(70, 74, 2, 2, COLORS.violet, 42);
    this.tweens.add({ targets: seen, alpha: 0.3, duration: 1300, yoyo: true, repeat: -1 });
    this.things.push({ id: 'window', x: 66, deck: 'upper', label: () => 'Look', use: () => this.talk('window') });

    // COMMS: the signal console, with a screen on the wall above it.
    this.rect(120, up - 12, 34, 10, COLORS.steel, 20);
    this.rect(122, up - 14, 30, 2, COLORS.hullShade, 20);
    this.rect(124, up - 2, 3, 2, COLORS.wallDark, 20);
    this.rect(147, up - 2, 3, 2, COLORS.wallDark, 20);
    this.rect(114, 62, 86, 22, COLORS.wallDark, 13);
    this.rect(116, 64, 82, 18, 0x0c1416, 13);
    this.things.push({ id: 'console', x: 137, deck: 'upper', label: () => (store.state.flags.lexiconOpen ? 'Lexicon' : 'Radio'), use: () => this.useConsole() });

    // COMMAND: a chart table, and the Commander.
    this.rect(292, up - 10, 30, 3, COLORS.hullShade, 20);
    this.rect(305, up - 7, 4, 5, COLORS.wallDark, 20);
    this.rect(296, up - 12, 22, 2, 0x16323a, 20);
    const commander = this.add.sprite(340, up, 'commander', CHAR_FRAMES.stand).setOrigin(0.5, 1).setDepth(29).setFlipX(true);
    this.tweens.add({ targets: commander, scaleY: 1.03, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.things.push({ id: 'commander', x: 340, deck: 'upper', label: () => 'Talk', use: () => this.useCommander() });

    // LIFE SUPPORT: air tanks and a fan, offline for now.
    for (const x of [116, 134]) {
      this.rect(x, low - 34, 12, 32, COLORS.hullShade, 20);
      this.rect(x + 2, low - 36, 8, 2, COLORS.hullShade, 20);
      this.rect(x, low - 22, 12, 2, COLORS.amber, 20);
    }
    this.rect(166, low - 30, 22, 22, COLORS.wallDark, 20);
    for (let i = 0; i < 4; i++) this.rect(169, low - 27 + i * 5, 16, 1, COLORS.steel, 20);
    this.things.push({ id: 'air', x: 176, deck: 'lower', label: () => 'Air', use: () => this.useAir() });

    // POWER BAY: the breaker cabinet. Its lamp shows through the dark.
    this.rect(326, low - 40, 26, 38, COLORS.steel, 20);
    this.rect(328, low - 38, 22, 14, COLORS.wallDark, 20);
    for (let i = 0; i < 3; i++) this.rect(331 + i * 6, low - 20, 3, 8, COLORS.hullShade, 20);
    this.breakerLed = this.rect(337, low - 33, 4, 4, COLORS.warn, 42);
    this.tweens.add({ targets: this.breakerLed, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
    this.rect(352, low - 28, 22, 2, COLORS.amber, 20).setAlpha(0.6); // the feed from the generator
    this.things.push({ id: 'panel', x: 339, deck: 'lower', label: () => 'Breakers', use: () => this.usePanel() });
  }

  // ------------------------------------------------------------------ interactions
  private async talk(knot: string): Promise<void> {
    this.busy = true;
    await this.ink.run(knot, this.box);
    this.busy = false;
    this.refreshHud();
  }

  private useAir(): void {
    if (!this.powered) return void this.talk('air_offline');
    if (this.airSafe) return void this.talk('air_done');
    this.scene.launch('AirLoop');
    this.scene.pause();
  }

  private usePanel(): void {
    if (this.powered) return void this.talk('panel_done');
    this.scene.launch('PowerGrid');
    this.scene.pause();
  }

  private async useConsole(): Promise<void> {
    if (!this.powered) return this.talk('console_locked');
    if (!this.airSafe) return this.talk('console_air_first');
    if (!store.state.solvedPuzzles.includes('spectrogram_l1')) {
      if (!store.state.flags.signalFound) {
        await this.talk('signal_found');
        store.dispatch({ type: 'setFlag', name: 'signalFound', value: true });
      }
      this.scene.launch('Spectrogram');
      this.scene.pause();
      return;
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
      await this.talk('science_power');
    } else if (data?.from === 'Spectrogram' && data.solved) {
      this.savePoint();
      await this.talk('science_spectrogram');
      await this.talk('console_intro');
      store.dispatch({ type: 'setFlag', name: 'lexiconOpen', value: true });
      this.openLexicon();
      return;
    } else if (data?.from === 'AirLoop' && data.solved) {
      this.savePoint();
      await this.talk('air_done');
      await this.talk('science_air');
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
    store.dispatch({ type: 'setPosition', room: 'station', x: Math.round(this.player.x), y: FLOOR[this.deck] });
    autosave();
  }

  // ------------------------------------------------------------------ lights
  /** Power off: the hull is dark and the cadet carries a torch. Power on: every module lights up. */
  private applyPower(animate: boolean): void {
    if (!this.powered) return;
    this.tweens.killTweensOf(this.breakerLed);
    this.breakerLed.setFillStyle(COLORS.good).setAlpha(1);
    const lightUp = () => {
      for (const m of MODULES) {
        const top = CEILING[m.deck];
        this.lamps.push(this.rect(m.x + m.w / 2 - 6, top, 12, 2, 0xfff2d0, 43));
        this.lamps.push(this.add.image(m.x + m.w / 2, top + 14, 'glow').setDepth(39).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd9a0).setAlpha(0.22).setScale(1.1, 0.6));
      }
      this.rect(116, 64, 82, 18, 0x123238, 13); // the comms screen wakes up
      this.drawScreenGlyphs();
    };
    if (animate) {
      Sfx.powerUp();
      lightUp();
      this.tweens.add({ targets: [...this.darkness, this.torch], alpha: 0, duration: 900, ease: 'Quad.Out' });
    } else {
      this.darkness.forEach((d) => d.setAlpha(0));
      this.torch.setAlpha(0);
      lightUp();
    }
  }

  /** The comms screen shows the signal's glyphs; confirmed ones are translated. */
  private drawScreenGlyphs(): void {
    this.screenGlyphs.forEach((o) => o.destroy());
    this.screenGlyphs = [];
    if (!this.powered) return;
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);
    ['g_one', 'g_two', 'g_three', 'g_five'].forEach((g, i) => {
      const x = 123 + i * 20;
      this.screenGlyphs.push(this.add.image(x, 65, `glyph_${g}`).setOrigin(0).setTint(COLORS.violet).setDepth(14));
      // Once a page is confirmed, its glyphs are translated out in the world too.
      if (known[g]) this.screenGlyphs.push(txt(this, x + 4, 75, known[g]!, { color: COLORS.good, originX: 0.5 }).setDepth(14));
    });
  }

  // ------------------------------------------------------------------ HUD
  /** The current goal: a few words, and the object the arrow points at. */
  private goal(): { text: string; target: string | null } {
    const s = store.state;
    if (!this.powered) return { text: 'Turn the power on', target: 'panel' };
    if (!this.airSafe) return { text: 'Fix the air', target: 'air' };
    if (!s.flags.lexiconOpen) return { text: 'Check the radio', target: 'console' };
    if (!s.lexicon.confirmedPages.includes('p1_count')) return { text: 'Decode the signal', target: 'console' };
    if (!s.flags.debateDone) return { text: 'Talk to the Commander', target: 'commander' };
    return { text: '', target: null };
  }

  private refreshHud(): void {
    const s = store.state;
    const goal = this.goal();
    this.objective.setText(goal.text);
    const target = this.things.find((t) => t.id === goal.target);
    this.arrow.setVisible(Boolean(target));
    if (target) this.arrow.setPosition(target.x, FLOOR[target.deck] - 58);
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
    const t = txt(this, GAME_W / 2, 20 + this.toastY, message, { originX: 0.5, color }).setDepth(6000);
    this.toastY = (this.toastY + 10) % 30;
    this.tweens.add({ targets: t, alpha: 0, delay: 1600, duration: 500, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------------ frame update
  override update(_time: number, delta: number): void {
    this.box.update(this.keys, delta);
    this.torch.setPosition(this.player.x, this.player.y - 14);
    if (this.busy || this.box.isOpen) {
      this.prompt.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    this.move(delta);
    const target = this.findTarget();
    const atLadder = !this.climbing && Math.abs(this.player.x - LADDER_X) < 8;
    if (target) {
      this.prompt.setVisible(true).setText(`[E] ${target.label()}`).setPosition(Math.round(Phaser.Math.Clamp(target.x, 70, GAME_W - 70)), FLOOR[target.deck] - 46);
      if (this.keys.just('confirm')) void target.use();
    } else if (atLadder) {
      this.prompt.setVisible(true).setText(this.deck === 'upper' ? '[S] Down' : '[W] Up').setPosition(LADDER_X, FLOOR[this.deck] - 46);
    } else {
      this.prompt.setVisible(false);
    }
    if (!target && this.keys.just('lexicon') && store.state.flags.lexiconOpen) this.openLexicon();
  }

  private move(delta: number): void {
    const dt = delta / 1000;
    const p = this.player;
    if (this.climbing) {
      const dy = (this.keys.down('down') ? 1 : 0) - (this.keys.down('up') ? 1 : 0);
      p.y = Phaser.Math.Clamp(p.y + dy * CLIMB_SPEED * dt, FLOOR.upper, FLOOR.lower);
      p.setFrame(Math.floor(p.y / 6) % 2 ? CHAR_FRAMES.climb0 : CHAR_FRAMES.climb1);
      if (p.y <= FLOOR.upper || p.y >= FLOOR.lower) {
        this.deck = p.y <= FLOOR.upper ? 'upper' : 'lower';
        // Step off the ladder only when the player stops pushing into the floor or ceiling.
        if (dy === 0 || (this.deck === 'upper' && dy < 0) || (this.deck === 'lower' && dy > 0)) {
          this.climbing = false;
          p.setFrame(CHAR_FRAMES.stand);
        }
      }
      return;
    }
    const dx = (this.keys.down('right') ? 1 : 0) - (this.keys.down('left') ? 1 : 0);
    const [min, max] = WALK[this.deck];
    p.x = Phaser.Math.Clamp(p.x + dx * WALK_SPEED * dt, min, max);
    if (dx) {
      p.setFlipX(dx < 0);
      this.walkTime += delta;
      p.setFrame(Math.floor(this.walkTime / 150) % 2 ? CHAR_FRAMES.step : CHAR_FRAMES.stand);
    } else {
      this.walkTime = 0;
      p.setFrame(CHAR_FRAMES.stand);
    }
    // Start climbing: stand at the ladder and press toward the other deck.
    const wantsDown = this.deck === 'upper' && this.keys.down('down');
    const wantsUp = this.deck === 'lower' && this.keys.down('up');
    if (Math.abs(p.x - LADDER_X) < 8 && (wantsDown || wantsUp)) {
      this.climbing = true;
      p.x = LADDER_X;
      p.setFlipX(false);
    }
  }

  private findTarget(): Interactable | null {
    if (this.climbing) return null;
    let best: Interactable | null = null, bestD = REACH;
    for (const t of this.things) {
      if (t.deck !== this.deck) continue;
      const d = Math.abs(t.x - this.player.x);
      if (d < bestD) { best = t; bestD = d; }
    }
    const now = this.time.now;
    if (best) { this.lastTarget = best; this.lastTargetAt = now; return best; }
    if (this.lastTarget && this.lastTarget.deck === this.deck && now - this.lastTargetAt < GRACE_MS) return this.lastTarget;
    return null;
  }
}
