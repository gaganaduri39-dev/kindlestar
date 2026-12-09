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
import { starfield } from '../art/backdrop';
import { CHAR_FRAMES, WALK_CYCLE } from '../art/textures';
import { COLORS, GAME_W } from '../config';
import { PAGES, evidenceById } from '../content';
import type { GameEvent } from '../core/commands';
import { InkRunner } from '../dialogue/inkRunner';
import { autosave, currentChapter, store } from '../game';
import { Input } from '../input';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { levelProgress } from '../systems/xp';
import { DialogueBox } from '../ui/DialogueBox';
import { frame, keycap, meter, type Meter } from '../ui/kit';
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
const REACH = 22;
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
  private clock!: Phaser.GameObjects.BitmapText;
  private xpBar!: Meter;
  private arrow!: Phaser.GameObjects.Triangle;
  private promptKey!: Phaser.GameObjects.BitmapText;
  private npcs: Phaser.GameObjects.Sprite[] = [];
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

    starfield(this, { sun: { x: 20, y: 30 }, visitor: { x: 448, y: 36 } });
    this.npcs = [];
    this.drawHull();
    this.drawProps();

    // The cadet.
    const start = store.state.position ?? { room: 'station', x: 176, y: FLOOR.upper };
    this.deck = start.y > 140 ? 'lower' : 'upper';
    this.player = this.add.sprite(start.x, FLOOR[this.deck], 'cadet', CHAR_FRAMES.stand).setOrigin(0.5, 1).setDepth(30);
    // Everyone blinks now and then.
    this.time.addEvent({ delay: 2600, loop: true, callback: () => {
      for (const who of [...this.npcs, this.player]) {
        if (who.frame.name !== String(CHAR_FRAMES.stand)) continue;
        who.setFrame(CHAR_FRAMES.blink);
        this.time.delayedCall(130, () => { if (who.frame.name === String(CHAR_FRAMES.blink)) who.setFrame(CHAR_FRAMES.stand); });
      }
    } });

    // Darkness inside the hull, and the cadet's hand torch.
    this.darkness.push(this.rect(42, 50, 332, 56, COLORS.ink, 40).setAlpha(0.86), this.rect(98, 114, 276, 56, COLORS.ink, 40).setAlpha(0.86));
    this.torch = this.add.image(0, 0, 'glow').setDepth(41).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe0a8).setAlpha(0.5);
    void this.applyPower(false);

    // HUD: the goal on the left, level and clock on the right.
    frame(this, 4, 4, 200, 17).setDepth(4000);
    this.add.star(14, 12, 4, 2, 5, COLORS.amber).setDepth(4001);
    this.objective = txt(this, 24, 6, '', { color: COLORS.text }).setDepth(4001);
    frame(this, GAME_W - 124, 4, 120, 17).setDepth(4000);
    this.stats = txt(this, GAME_W - 118, 6, '', { color: COLORS.amber }).setDepth(4001);
    this.clock = txt(this, GAME_W - 10, 6, '', { color: COLORS.dim, originX: 1 }).setDepth(4001);
    this.xpBar = meter(this, GAME_W - 82, 11, 34, 3, COLORS.cyan);
    this.promptKey = keycap(this, 0, 0, 'E', COLORS.amber).setDepth(4001);
    this.prompt = txt(this, 0, 0, '', {}).setDepth(4001);
    // A small bouncing arrow shows where to go, so the goal text can stay short.
    this.arrow = this.add.triangle(0, 0, 0, 0, 8, 0, 4, 6, COLORS.amber).setDepth(4000).setOrigin(0.5);
    this.tweens.add({ targets: this.arrow, y: '+=3', duration: 380, yoyo: true, repeat: -1 });
    this.box = new DialogueBox(this);
    this.ink = new InkRunner(store);

    this.unsubscribe = store.subscribe((events) => this.onEvents(events));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    this.events.on(Phaser.Scenes.Events.RESUME, (_sys: unknown, data?: { from?: string; solved?: boolean }) => void this.onResume(data));
    this.refreshHud();

    void this.intro();
  }

  /** The line WREN says when a level begins (once each). */
  private async intro(): Promise<void> {
    const once = async (flag: string, knot: string) => {
      if (store.state.flags[flag]) return;
      await this.talk(knot);
      store.dispatch({ type: 'setFlag', name: flag, value: true });
    };
    const chapter = currentChapter();
    if (chapter === 1) await once('wakeDone', 'wake');
    if (chapter === 2 && !store.state.flags.l2Started) await this.incoming();
    if (chapter === 2) await once('l2Started', 'l2_start');
    if (chapter === 3 && !store.state.flags.l3Started) await this.incoming();
    if (chapter === 3) await once('l3Started', 'l3_start');
    this.refreshHud();
  }

  private solved(id: string): boolean {
    return store.state.solvedPuzzles.includes(id);
  }

  private decoded(page: string): boolean {
    return store.state.lexicon.confirmedPages.includes(page);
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
  private drawHull(): void {
    // Outer skin: pale steel plates with a shaded underside and an orange trim line.
    this.rect(40, 46, 336, 62, COLORS.hull);
    this.rect(96, 108, 280, 66, COLORS.hull);
    this.rect(40, 46, 336, 2, COLORS.orange);
    this.rect(96, 172, 280, 2, COLORS.hullShade);
    this.rect(40, 106, 56, 2, COLORS.hullShade);
    for (let x = 56; x < 376; x += 24) this.rect(x, 48, 1, 2, COLORS.hullShade); // plate seams
    for (const [x, y] of [[40, 46], [374, 46], [40, 106], [96, 172], [374, 172]] as const) this.rect(x, y, 2, 2, COLORS.bg); // clipped corners
    // The slab between the decks, with service conduits.
    this.rect(98, 106, 276, 8, COLORS.hullShade);
    this.rect(98, 109, 276, 1, COLORS.steel);
    this.rect(98, 111, 276, 1, COLORS.orange).setAlpha(0.6);

    // Each module has its own accent colour, used for its sign and its light.
    const accent: Record<string, number> = { CUPOLA: COLORS.violet, COMMS: COLORS.cyan, COMMAND: COLORS.amber, 'LIFE SUPPORT': COLORS.good, 'POWER BAY': COLORS.orange };
    for (const m of MODULES) {
      const top = CEILING[m.deck], floor = FLOOR[m.deck];
      this.rect(m.x + 2, top, m.w - 4, floor - top, COLORS.wall, 11);
      this.rect(m.x + 2, top + 34, m.w - 4, floor - top - 34, COLORS.wallDark, 11); // darker lower wall
      this.rect(m.x + 2, top + 33, m.w - 4, 1, COLORS.steel, 11);
      for (let x = m.x + 18; x < m.x + m.w - 4; x += 18) this.rect(x, top, 1, 33, COLORS.wallDark, 11).setAlpha(0.6); // panel seams
      this.rect(m.x + 2, floor - 3, m.w - 4, 3, COLORS.floor, 12); // deck grating
      for (let x = m.x + 4; x < m.x + m.w - 4; x += 6) this.rect(x, floor - 2, 3, 1, COLORS.steel, 12);
      // Bulkhead frames: the top is solid, the bottom is an open doorway.
      this.rect(m.x, top, 2, floor - top - 30, COLORS.hullShade, 13);
      this.rect(m.x + m.w - 2, top, 2, floor - top - 30, COLORS.hullShade, 13);
      if (m.name) {
        const sign = txt(this, m.x + 8, top + 3, m.name, { color: accent[m.name] ?? COLORS.dim }).setDepth(12).setAlpha(0.8);
        this.rect(m.x + 5, top + 14, sign.width + 6, 1, accent[m.name] ?? COLORS.dim, 12).setAlpha(0.5);
      }
      this.rect(m.x + m.w / 2 - 7, top, 14, 2, COLORS.steel, 12); // ceiling light fitting
    }

    // The ladder well through the slab, and the ladder.
    this.rect(228, 104, 16, 12, COLORS.wall, 11);
    this.rect(230, 62, 1, 106, COLORS.hull, 14);
    this.rect(241, 62, 1, 106, COLORS.hull, 14);
    for (let y = 66; y < 168; y += 6) this.rect(231, y, 10, 1, COLORS.hullShade, 14);

    // Outside: the dish on top (it turns slowly), and the radioisotope generator out on its boom.
    this.rect(155, 34, 2, 12, COLORS.hullShade);
    const dish = this.add.container(156, 32, [this.add.rectangle(0, 0, 22, 2, COLORS.hull), this.add.rectangle(-11, -3, 3, 5, COLORS.hull), this.add.rectangle(11, -3, 3, 5, COLORS.hull), this.add.rectangle(0, -4, 2, 6, COLORS.orange)]);
    this.tweens.add({ targets: dish, scaleX: 0.55, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.rect(376, 140, 58, 2, COLORS.hullShade);
    for (let x = 382; x < 432; x += 8) this.rect(x, 137, 1, 8, COLORS.hullShade).setAlpha(0.6);
    this.rect(434, 132, 16, 18, COLORS.steel);
    for (let y = 133; y < 150; y += 3) this.rect(431, y, 22, 1, COLORS.hullShade); // cooling fins
    const heat = this.rect(441, 140, 2, 2, COLORS.orange);
    this.tweens.add({ targets: heat, alpha: 0.3, duration: 1500, yoyo: true, repeat: -1 });
    txt(this, 442, 152, 'RTG', { color: COLORS.dim, originX: 0.5 });
  }

  private npc(id: string, key: string, x: number, deck: Deck, flip: boolean, use: () => void | Promise<void>): void {
    const sprite = this.add.sprite(x, FLOOR[deck], key, CHAR_FRAMES.stand).setOrigin(0.5, 1).setDepth(29).setFlipX(flip);
    this.npcs.push(sprite);
    this.things.push({ id, x, deck, label: () => 'Talk', use });
  }

  private drawProps(): void {
    const up = FLOOR.upper, low = FLOOR.lower;

    // CUPOLA: a window onto the dark.
    this.rect(51, 67, 30, 24, COLORS.hullShade, 13);
    this.rect(53, 69, 26, 20, COLORS.ink, 13);
    for (const [x, y] of [[57, 73], [65, 85], [72, 74], [60, 80], [75, 82]] as const) this.rect(x, y, 1, 1, COLORS.text, 13).setAlpha(0.7);
    const seen = this.rect(69, 78, 2, 2, COLORS.violet, 42);
    this.tweens.add({ targets: seen, alpha: 0.3, duration: 1300, yoyo: true, repeat: -1 });
    this.things.push({ id: 'window', x: 66, deck: 'upper', label: () => 'Look', use: () => this.talk('window') });

    // COMMS: the signal console, a chair, and a wide screen on the wall.
    this.rect(118, up - 13, 36, 10, COLORS.steel, 20);
    this.rect(120, up - 15, 32, 2, COLORS.hullShade, 20);
    for (let i = 0; i < 5; i++) this.rect(123 + i * 6, up - 14, 3, 1, i % 2 ? COLORS.cyan : COLORS.amber, 20);
    this.rect(122, up - 3, 3, 3, COLORS.wallDark, 20);
    this.rect(147, up - 3, 3, 3, COLORS.wallDark, 20);
    this.rect(112, 66, 90, 20, COLORS.hullShade, 13);
    this.rect(114, 68, 86, 16, 0x0a1228, 13);
    this.things.push({ id: 'console', x: 137, deck: 'upper', label: () => (store.state.flags.lexiconOpen ? 'Lexicon' : 'Radio'), use: () => this.useConsole() });
    this.npc('sato', 'sato', 192, 'upper', true, () => this.useSato());

    // COMMAND: the chart table, and the Commander.
    this.rect(288, up - 11, 36, 3, COLORS.hullShade, 20);
    this.rect(304, up - 8, 4, 6, COLORS.steel, 20);
    this.rect(292, up - 14, 28, 3, 0x123a5a, 20);
    this.rect(298, up - 13, 4, 1, COLORS.cyan, 20);
    this.rect(310, up - 13, 2, 1, COLORS.violet, 20);
    this.things.push({ id: 'table', x: 306, deck: 'upper', label: () => 'Chart table', use: () => this.useTable() });
    this.npc('commander', 'commander', 346, 'upper', true, () => this.useCommander());

    // LIFE SUPPORT: water tanks, and the air scrubber with its fan.
    for (const x of [112, 128]) {
      this.rect(x, low - 34, 12, 31, 0x3a6fb0, 20);
      this.rect(x + 2, low - 36, 8, 2, COLORS.hullShade, 20);
      this.rect(x + 2, low - 30, 2, 22, 0x6fa8e0, 20);
      this.rect(x, low - 20, 12, 2, COLORS.orange, 20);
    }
    this.rect(160, low - 32, 26, 29, COLORS.steel, 20);
    this.rect(162, low - 30, 22, 14, COLORS.wallDark, 20);
    for (let i = 0; i < 4; i++) this.rect(164, low - 28 + i * 3, 18, 1, COLORS.hullShade, 20);
    this.rect(166, low - 12, 6, 6, COLORS.good, 20);
    this.things.push({ id: 'air', x: 150, deck: 'lower', label: () => (currentChapter() === 1 ? 'Air' : 'Water wall'), use: () => this.useAir() });

    // POWER BAY: the breaker cabinet (its lamp shows through the dark), and Juno.
    this.rect(326, low - 40, 26, 37, COLORS.steel, 20);
    this.rect(328, low - 38, 22, 14, COLORS.wallDark, 20);
    for (let i = 0; i < 3; i++) this.rect(331 + i * 6, low - 20, 3, 8, COLORS.hull, 20);
    this.breakerLed = this.rect(337, low - 33, 4, 4, COLORS.amber, 42);
    this.tweens.add({ targets: this.breakerLed, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
    this.rect(352, low - 28, 22, 2, COLORS.orange, 20).setAlpha(0.7); // the feed from the generator
    this.things.push({ id: 'panel', x: 339, deck: 'lower', label: () => 'Breakers', use: () => this.usePanel() });
    this.npc('juno', 'juno', 288, 'lower', false, () => this.useJuno());
  }

  // ------------------------------------------------------------------ interactions
  private async talk(knot: string): Promise<void> {
    this.busy = true;
    await this.ink.run(knot, this.box);
    this.busy = false;
    this.refreshHud();
  }

  private open(scene: string, data?: object): void {
    this.scene.launch(scene, data);
    this.scene.pause();
  }

  private usePanel(): void {
    if (this.powered) return void this.talk('juno_idle');
    this.open('PowerGrid');
  }

  private useAir(): void {
    const chapter = currentChapter();
    if (chapter === 1) {
      if (!this.powered) return void this.talk('air_offline');
      if (this.airSafe) return void this.talk('air_done');
      return this.open('AirLoop');
    }
    if (this.solved('shelter_l2')) return void this.talk('wall_done');
    if (!this.decoded('p4_carrier')) return void this.talk('wall_later');
    this.open('Shelter');
  }

  private async useConsole(): Promise<void> {
    const s = store.state;
    const chapter = currentChapter();
    if (chapter === 1) {
      if (!this.powered) return this.talk('console_locked');
      if (!this.airSafe) return this.talk('console_air_first');
      if (!this.solved('spectrogram_l1')) {
        if (!s.flags.signalFound) {
          await this.talk('signal_found');
          store.dispatch({ type: 'setFlag', name: 'signalFound', value: true });
        }
        return this.open('Spectrogram');
      }
      if (s.flags.debateDone && !s.flags.replyDone) {
        await this.talk(s.flags.replyApproved ? 'reply_ready' : 'reply_sato');
        return this.open('Reply');
      }
    }
    if (chapter === 2 && !this.solved('bitmap_l2')) return this.open('Bitmap');
    this.open('Lexicon');
  }

  private async useCommander(): Promise<void> {
    const s = store.state;
    const chapter = currentChapter();
    if (chapter === 1) {
      if (s.flags.debateDone) return this.talk('commander_done');
      if (!this.decoded('p1_count')) return this.talk('commander_busy');
      await this.talk('debate');
      this.savePoint();
      return this.open('LevelUp');
    }
    if (chapter === 3 && s.flags.heardSato && s.flags.heardJuno && !s.flags.debate3Done) {
      await this.talk('debate3');
      store.dispatch({ type: 'setFlag', name: 'debate3Done', value: true });
      this.savePoint();
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Ending'));
      return;
    }
    return this.talk('commander_wait');
  }

  private async useSato(): Promise<void> {
    if (currentChapter() === 2 && store.state.flags.junoChecked && !store.state.flags.debate2Done) {
      await this.talk('debate2');
      await this.droneFlight();
      this.savePoint();
      return this.open('LevelUp');
    }
    if (currentChapter() === 3 && this.solved('trajectory_l3') && !store.state.flags.heardSato) return this.talk('ask_sato');
    return this.talk('sato_idle');
  }

  private useJuno(): Promise<void> {
    const f = store.state.flags;
    if (currentChapter() === 2 && this.solved('shelter_l2') && !f.junoChecked) return this.talk('check_juno');
    if (currentChapter() === 3 && this.solved('trajectory_l3') && !f.heardJuno) return this.talk('ask_juno');
    return this.talk('juno_idle');
  }

  private async useTable(): Promise<void> {
    if (currentChapter() !== 3) return this.talk('table_idle');
    if (!this.decoded('p6_intent')) return this.talk('table_wait');
    if (this.solved('trajectory_l3')) return this.talk('route_done');
    if (!store.state.flags.tableIntro) {
      await this.talk('table_intro');
      store.dispatch({ type: 'setFlag', name: 'tableIntro', value: true });
    }
    this.open('Trajectory');
  }

  /** Called when a puzzle or menu closes and the station wakes up again. */
  private async onResume(data?: { from?: string; solved?: boolean }): Promise<void> {
    this.keys.reset();
    const from = data?.from, solved = data?.solved;
    const s = () => store.state;
    if (solved) this.savePoint();
    if (from === 'PowerGrid' && solved) {
      await this.applyPower(true);
      await this.talk('panel_done');
      await this.talk('science_power');
    } else if (from === 'AirLoop' && solved) {
      await this.talk('air_done');
      await this.talk('science_air');
    } else if (from === 'Spectrogram' && solved) {
      await this.talk('science_spectrogram');
      await this.talk('console_intro');
      store.dispatch({ type: 'setFlag', name: 'lexiconOpen', value: true });
      return this.open('Lexicon');
    } else if (from === 'Bitmap' && solved) {
      await this.talk('science_bitmap');
      return this.open('Lexicon');
    } else if (from === 'Shelter' && solved) {
      await this.talk('wall_done');
      await this.talk('science_shelter');
    } else if (from === 'Trajectory' && solved) {
      await this.talk('science_route');
      await this.talk('route_done');
    } else if (from === 'Lexicon') {
      this.drawScreenGlyphs();
      this.savePoint();
      if (this.decoded('p4_carrier') && currentChapter() === 2 && !s().flags.radiationWarned) {
        store.dispatch({ type: 'setFlag', name: 'radiationWarned', value: true });
        this.cameras.main.flash(300, 255, 107, 122);
        await this.talk('l2_radiation');
      }
      if (this.decoded('p6_intent') && !s().flags.twistSeen) {
        store.dispatch({ type: 'setFlag', name: 'twistSeen', value: true });
        await this.talk('l3_twist');
      }
    } else if (from === 'Reply' && solved) {
      store.dispatch({ type: 'setFlag', name: 'replyDone', value: true });
      this.savePoint();
      return void this.scene.start('LevelComplete', { level: 1 });
    } else if (from === 'LevelUp') {
      this.savePoint();
      if (currentChapter() === 2 && s().flags.debate2Done) return void this.scene.start('LevelComplete', { level: 2 });
    }
    this.refreshHud();
  }

  private savePoint(): void {
    store.dispatch({ type: 'setPosition', room: 'station', x: Math.round(this.player.x), y: FLOOR[this.deck] });
    autosave();
  }

  // ------------------------------------------------------------------ lights
  /**
   * Power off: the hull is dark and the cadet carries a torch.
   * Power on: the modules light up one after another, from the power bay outward.
   * Returns a promise that resolves when the last light is on.
   */
  private applyPower(animate: boolean): Promise<void> {
    if (!this.powered) return Promise.resolve();
    this.tweens.killTweensOf(this.breakerLed);
    this.breakerLed.setFillStyle(COLORS.good).setAlpha(1);
    const tint: Record<string, number> = { CUPOLA: 0xd9c8ff, COMMS: 0xa8f4ff, COMMAND: 0xffe9a8, 'LIFE SUPPORT': 0xb8ffd8, 'POWER BAY': 0xffd0a0 };
    const light = (m: (typeof MODULES)[number]) => {
      const top = CEILING[m.deck];
      this.lamps.push(this.rect(m.x + m.w / 2 - 7, top, 14, 2, 0xfffbe8, 43));
      this.lamps.push(this.add.image(m.x + m.w / 2, top + 16, 'glow').setDepth(43).setBlendMode(Phaser.BlendModes.ADD).setTint(tint[m.name] ?? 0xfff2d0).setAlpha(0.3).setScale(1.2, 0.7));
    };
    const finish = () => {
      this.rect(114, 68, 86, 16, 0x12324a, 13); // the comms screen wakes up
      this.drawScreenGlyphs();
    };
    if (!animate) {
      this.darkness.forEach((d) => d.setAlpha(0));
      this.torch.setAlpha(0);
      MODULES.forEach(light);
      finish();
      return Promise.resolve();
    }
    // Nearest the breakers first: power bay, then along the lower deck, then up.
    const order = [...MODULES].sort((p, q) => (p.deck === q.deck ? q.x - p.x : p.deck === 'lower' ? -1 : 1));
    this.busy = true;
    return new Promise((resolve) => {
      order.forEach((m, i) => this.time.delayedCall(350 + i * 420, () => { light(m); Sfx.toggle(); }));
      this.time.delayedCall(350 + order.length * 420, () => {
        Sfx.powerUp();
        this.cameras.main.flash(250, 255, 244, 200);
        this.tweens.add({ targets: [...this.darkness, this.torch], alpha: 0, duration: 800, ease: 'Quad.Out' });
        finish();
        this.time.delayedCall(800, () => { this.busy = false; resolve(); });
      });
    });
  }

  /** A transmission arrives: rings travel from the Visitor to the dish and the comms screen flickers. */
  private incoming(): Promise<void> {
    this.busy = true;
    return new Promise((resolve) => {
      for (let i = 0; i < 9; i++) {
        this.time.delayedCall(i * 450, () => {
          const ring = this.add.circle(448, 36, 3).setStrokeStyle(1, COLORS.violet).setDepth(50);
          this.tweens.add({ targets: ring, x: 156, y: 30, radius: 9, alpha: { from: 1, to: 0.2 }, duration: 900, onComplete: () => ring.destroy() });
          Sfx.pulse(1);
        });
      }
      const flicker = this.rect(114, 68, 86, 16, COLORS.violet, 15).setAlpha(0);
      this.tweens.add({ targets: flicker, alpha: 0.5, duration: 180, yoyo: true, repeat: 11, delay: 600 });
      const note = txt(this, 156, 16, 'INCOMING SIGNAL', { originX: 0.5, color: COLORS.violet }).setDepth(50);
      this.time.delayedCall(5000, () => { flicker.destroy(); note.destroy(); this.busy = false; resolve(); });
    });
  }

  /** After the Level 2 debate: the repair drone flies out to the Visitor (or the cameras turn to it). */
  private droneFlight(): Promise<void> {
    this.busy = true;
    const sent = Boolean(store.state.flags.droneSent);
    return new Promise((resolve) => {
      const note = txt(this, GAME_W / 2, 26, sent ? 'The repair drone goes out.' : 'The cameras turn toward it.', { originX: 0.5, color: COLORS.cyan }).setDepth(50);
      if (sent) {
        const drone = this.add.container(376, 96, [this.add.rectangle(0, 0, 5, 3, COLORS.hull), this.add.rectangle(0, 2, 1, 1, COLORS.orange)]).setDepth(50);
        this.tweens.add({ targets: drone, x: 440, y: 42, duration: 4200, ease: 'Sine.InOut' });
        this.time.delayedCall(4400, () => { note.setText('It sends back pictures.'); Sfx.confirm(); });
      }
      for (let i = 0; i < 6; i++) this.time.delayedCall(4400 + i * 380, () => {
        const ring = this.add.circle(448, 36, 3).setStrokeStyle(1, COLORS.cyan).setDepth(50);
        this.tweens.add({ targets: ring, x: 156, y: 30, alpha: 0.2, duration: 800, onComplete: () => ring.destroy() });
      });
      this.time.delayedCall(7200, () => { note.destroy(); this.busy = false; resolve(); });
    });
  }

  /** The comms screen shows the newest glyphs; decoded ones are translated. */
  private drawScreenGlyphs(): void {
    this.screenGlyphs.forEach((o) => o.destroy());
    this.screenGlyphs = [];
    if (!this.powered) return;
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);
    // Show the glyphs of the latest page the player has reached.
    const reached = PAGES.filter((p) => p.requires.every((r) => this.decoded(r)));
    const page = reached[reached.length - 1];
    if (!page) return;
    Object.keys(page.answers).slice(0, 4).forEach((g, i) => {
      const x = 118 + i * 21;
      this.screenGlyphs.push(this.add.image(x + 6, 69, `glyph_${g}`).setOrigin(0).setTint(known[g] ? COLORS.good : COLORS.violet).setDepth(14));
    });
  }

  // ------------------------------------------------------------------ HUD
  /** The current goal: a few words, and the object the arrow points at. */
  private goal(): { text: string; target: string | null } {
    const s = store.state;
    const chapter = currentChapter();
    if (chapter === 1) {
      if (!this.powered) return { text: 'Turn the power on', target: 'panel' };
      if (!this.airSafe) return { text: 'Fix the air', target: 'air' };
      if (!s.flags.lexiconOpen) return { text: 'Check the radio', target: 'console' };
      if (!this.decoded('p1_count')) return { text: 'Decode the signal', target: 'console' };
      if (!s.flags.debateDone) return { text: 'Talk to the Commander', target: 'commander' };
      return { text: 'Send a reply', target: 'console' };
    }
    if (chapter === 2) {
      if (!this.solved('bitmap_l2')) return { text: 'Read the new message', target: 'console' };
      if (!this.decoded('p4_carrier')) return { text: 'Decode the picture', target: 'console' };
      if (!this.solved('shelter_l2')) return { text: 'Rebuild the water wall', target: 'air' };
      if (!s.flags.junoChecked) return { text: 'Check on Juno', target: 'juno' };
      return { text: 'Stop the argument', target: 'sato' };
    }
    if (!this.decoded('p6_intent')) return { text: 'Decode the last pages', target: 'console' };
    if (!this.solved('trajectory_l3')) return { text: 'Plot a route home', target: 'table' };
    if (!s.flags.heardSato) return { text: 'Ask Dr. Sato', target: 'sato' };
    if (!s.flags.heardJuno) return { text: 'Ask Juno', target: 'juno' };
    return { text: 'Convince the crew', target: 'commander' };
  }

  private refreshHud(): void {
    const s = store.state;
    const goal = this.goal();
    this.objective.setText(goal.text);
    const target = this.things.find((t) => t.id === goal.target);
    this.arrow.setVisible(Boolean(target));
    if (target) this.arrow.setPosition(target.x, FLOOR[target.deck] - 52);
    this.stats.setText(`LV ${s.level}`);
    this.clock.setText(`${s.clockHours}h`);
    this.xpBar.set(levelProgress(s.xp));
  }

  private onEvents(events: GameEvent[]): void {
    for (const e of events) {
      if (e.type === 'xpGained') this.toast(`+${e.amount} XP`, COLORS.cyan);
      else if (e.type === 'evidenceGained') this.toast(`New evidence: ${evidenceById(e.id)?.title ?? e.id}`, COLORS.violet);
      else if (e.type === 'trustChanged') this.toast(`${e.who === 'commander' ? 'Commander' : e.who === 'sato' ? 'Dr. Sato' : 'Juno'} trust ${e.delta > 0 ? '+' : ''}${e.delta}`, e.delta > 0 ? COLORS.good : COLORS.warn);
      else if (e.type === 'levelUp') this.toast(`LEVEL ${e.level}!`, COLORS.amber);
    }
    if (this.objective) this.refreshHud();
  }

  private toast(message: string, color: number): void {
    const t = txt(this, GAME_W / 2, 26 + this.toastY, message, { originX: 0.5, color }).setDepth(6000);
    this.toastY = (this.toastY + 12) % 36;
    this.tweens.add({ targets: t, y: t.y - 6, alpha: 0, delay: 1500, duration: 500, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------------ frame update
  override update(_time: number, delta: number): void {
    this.box.update(this.keys, delta);
    this.torch.setPosition(this.player.x, this.player.y - 14);
    if (this.busy || this.box.isOpen) {
      this.prompt.setVisible(false);
      this.promptKey.setVisible(false);
      this.arrow.setVisible(false);
      return;
    }
    this.move(delta);
    const target = this.findTarget();
    const atLadder = !this.climbing && Math.abs(this.player.x - LADDER_X) < 8;
    const showPrompt = (key: string, label: string, x: number, deck: Deck) => {
      this.prompt.setVisible(true).setText(label);
      const width = 16 + this.prompt.width;
      const left = Math.round(Phaser.Math.Clamp(x - width / 2, 4, GAME_W - width - 4));
      this.promptKey.setVisible(true).setText(String.fromCodePoint(0xff21 + key.charCodeAt(0) - 65)).setPosition(left, FLOOR[deck] - 45);
      this.prompt.setPosition(left + 16, FLOOR[deck] - 42);
    };
    if (target) {
      showPrompt('E', target.label(), target.x, target.deck);
      if (this.keys.just('confirm')) void target.use();
    } else if (atLadder) {
      showPrompt(this.deck === 'upper' ? 'S' : 'W', this.deck === 'upper' ? 'Down' : 'Up', LADDER_X, this.deck);
    } else {
      this.prompt.setVisible(false);
      this.promptKey.setVisible(false);
    }
    if (!target && this.keys.just('lexicon') && store.state.flags.lexiconOpen) this.open('Lexicon');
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
      p.setFrame(WALK_CYCLE[Math.floor(this.walkTime / 130) % WALK_CYCLE.length]!);
    } else if (this.walkTime > 0) {
      this.walkTime = 0;
      p.setFrame(CHAR_FRAMES.stand).setFlipX(false);
    }
    // Start climbing: stand at the ladder and press toward the other deck.
    const wantsDown = this.deck === 'upper' && this.keys.down('down');
    const wantsUp = this.deck === 'lower' && this.keys.down('up');
    if (Math.abs(p.x - LADDER_X) < 8 && (wantsDown || wantsUp)) {
      this.climbing = true;
      this.walkTime = 0;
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
