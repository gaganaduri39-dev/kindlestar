/**
 * Station.ts — Kindlestar Station, seen from above.
 *
 * WHAT: nine rooms joined by short tubes, floating in open space. The camera
 * follows the cadet; WREN, the helper drone, hovers along behind. Each room has
 * its own floor, furniture and light colour, so you always know where you are:
 *
 *      BUNKS      CUPOLA      LAB
 *      GARDEN      HUB      COMMAND
 *   LIFE SUPPORT  COMMS    POWER BAY
 *
 * WHY top-down rooms: walking between them makes the station feel like a place,
 * and a dark room lit only by your torch is the fastest way to say "the power
 * is out" without a single word.
 *
 * The three pillars meet here:
 *   SURVIVE  breakers, air, water wall  → hands-on repair puzzles
 *   DECODE   the comms console          → the Lexicon
 *   CONVINCE the crew                   → debates that use what you found
 *
 * Interaction rule: E reaches the nearest thing within about a step and a half,
 * and a target stays selected for a moment after you pass it.
 */
import Phaser from 'phaser';
import { paintStation, stationShapes, type StationShapes } from '../art/stationMap';
import { starfield, visitorShip, visitorStar } from '../art/backdrop';
import { CADET } from '../art/characters';
import { COLORS, GAME_H, GAME_W } from '../config';
import { PAGES, evidenceById } from '../content';
import type { GameEvent } from '../core/commands';
import { InkRunner } from '../dialogue/inkRunner';
import { autosave, currentChapter, store } from '../game';
import { Input } from '../input';
import { Music } from '../audio/music';
import { Sfx } from '../audio/sfx';
import { knownMeanings } from '../systems/lexicon';
import { levelProgress } from '../systems/xp';
import { DialogueBox } from '../ui/DialogueBox';
import { frame, keycap, meter, outlined, type KeyIcon, type Meter } from '../ui/kit';
import { tinyTxt, txt } from '../ui/text';

const T = 16;
/**
 * The station camera is zoomed in, so a room fills the screen and people are big enough to read.
 * The HUD, prompts and dialogue box are drawn by a second, unzoomed camera (see splitCameras()).
 */
const ZOOM = 2;
const COLS = 53;
const ROWS = 38;
const WALK_SPEED = 100; // brisk: crossing a deck takes a few seconds, not eight
const REACH = 30;
const GRACE_MS = 350;
/** After a conversation or a screen closes, the station ignores E, Tab and Esc for this long. */
const ACT_GUARD_MS = 450;
/** The HUD plates: position, height, inner padding, XP bar width, and the row the small text sits on (centred). */
const HUD = { x: 4, y: 4, h: 16, pad: 5, bar: 36, textY: 4 + Math.floor((16 - 5) / 2) }; // tall enough for the main font with room above and below
/** How far (pixels) the cadet will slide sideways to get round a doorway corner. */
const CORNER_SLIP = 7;
/** Tile numbers in the tile sheet (painted in art/textures.ts, 8 per row). */
const TILE = { metal: 0, panel: 1, grate: 2, hazard: 3, wall: 5, window: 6, plain: 11, ice: 12, grass: 13, brick: 14, water: 15, purple: 16 } as const;
export interface Room { id: string; name: string; x: number; y: number; w: number; h: number; accent: number; light: number }
export const ROOMS: Room[] = [
  { id: 'bunks', name: 'BUNKS', x: 3, y: 4, w: 9, h: 6, accent: 0xff8fc7, light: 0xffd0e8 },
  { id: 'cupola', name: 'CUPOLA', x: 19, y: 3, w: 9, h: 6, accent: COLORS.violet, light: 0xd9c8ff },
  { id: 'lab', name: 'LAB', x: 35, y: 4, w: 10, h: 6, accent: COLORS.good, light: 0xb8ffd8 },
  { id: 'garden', name: 'GARDEN', x: 3, y: 14, w: 10, h: 7, accent: 0x9be27e, light: 0xd8ffb8 },
  { id: 'hub', name: 'HUB', x: 18, y: 13, w: 12, h: 9, accent: COLORS.text, light: 0xfff2d0 },
  { id: 'command', name: 'COMMAND', x: 35, y: 14, w: 10, h: 7, accent: COLORS.amber, light: 0xffe9a8 },
  { id: 'life', name: 'LIFE SUPPORT', x: 3, y: 25, w: 10, h: 6, accent: COLORS.cyan, light: 0xa8f4ff },
  { id: 'comms', name: 'COMMS', x: 18, y: 26, w: 12, h: 6, accent: COLORS.cyan, light: 0xa8d8ff },
  { id: 'power', name: 'POWER BAY', x: 35, y: 25, w: 10, h: 6, accent: COLORS.orange, light: 0xffd0a0 },
];
/** The tubes between rooms: [x, y, width, height] in tiles. */
export const HALLS: [number, number, number, number][] = [
  [7, 10, 2, 4], [23, 9, 2, 4], [39, 10, 2, 4], [13, 17, 5, 2], [30, 17, 5, 2],
  [7, 21, 2, 4], [23, 22, 2, 4], [39, 21, 2, 4], [13, 28, 5, 2], [30, 28, 5, 2],
];
/** Where the Visitor hangs in the sky, in the gap between the cupola and the lab. */
const VISITOR = { x: 504, y: 84 };
/** The station's shapes, worked out once (see art/stationMap.ts). */
let shapes: StationShapes | null = null;

/** Which floor tile goes where: every room has its own pattern. */
/** A few floors have worn or flowered versions; this picks one for some squares, the same every time. */
function floorTile(room: Room, x: number, y: number): number {
  const base = baseTile(room, x, y);
  const pick = (x * 7 + y * 13 + x * y) % 11;
  if (base === TILE.metal) return pick === 3 ? 17 : pick === 8 ? 18 : base;
  if (base === TILE.grass) return pick === 2 ? 19 : pick > 6 ? 20 : base;
  if (base === TILE.ice) return pick === 5 ? 21 : base;
  return base;
}

function baseTile(room: Room, x: number, y: number): number {
  const cx = x - room.x, cy = y - room.y;
  const edge = cx === 0 || cy === 0 || cx === room.w - 1 || cy === room.h - 1;
  switch (room.id) {
    case 'bunks': return cx >= 2 && cx <= 6 && cy >= 3 && cy <= 4 ? TILE.purple : TILE.plain;
    case 'cupola': return -1; // glass: you can see the stars under your boots
    case 'lab': return TILE.ice;
    case 'garden': return (cx === 4 || cx === 5 || ((cy === 3 || cy === 4) && cx >= 4)) ? TILE.brick : cx <= 2 && (cy === 3 || cy === 4) ? TILE.water : TILE.grass;
    case 'hub': return cx >= 5 && cx <= 6 && cy >= 3 && cy <= 5 ? TILE.purple : (cx === 2 || cx === 3 || cx === 8 || cx === 9) && (cy === 1 || cy === 2 || cy === 6 || cy === 7) ? TILE.panel : TILE.metal;
    case 'command': return edge ? TILE.metal : TILE.purple;
    case 'life': return cy === 3 ? TILE.grate : TILE.plain;
    case 'comms': return edge ? TILE.metal : TILE.grate;
    case 'power': return cy === room.h - 1 || (cx >= 7 && cy <= 1) ? TILE.hazard : TILE.metal;
    default: return TILE.metal;
  }
}

/** Which floor tile each map square uses (-1 where there is no floor tile). */
function floorPlan(): number[][] {
  const tiles = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(-1));
  for (const room of ROOMS) {
    for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) tiles[y]![x] = floorTile(room, x, y);
  }
  for (const [hx, hy, hw, hh] of HALLS) {
    for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) tiles[y]![x] = TILE.panel;
  }
  return tiles;
}

/** Paint the full station picture ('station_map') if it has not been painted yet, and return its shapes. */
export function ensureStationMap(scene: Phaser.Scene): StationShapes {
  shapes ??= stationShapes(ROOMS, HALLS, COLS, ROWS, T);
  if (!scene.textures.exists('station_map')) {
    const sheet = scene.textures.get('tiles').getSourceImage() as HTMLCanvasElement;
    const pixels = sheet.getContext('2d')!.getImageData(0, 0, sheet.width, sheet.height).data;
    const painted = paintStation({ shapes, rooms: ROOMS, halls: HALLS, tile: T, floorTiles: floorPlan(), sheet: pixels, sheetWidth: sheet.width, sheetCols: sheet.width / T });
    const tex = scene.textures.createCanvas('station_map', shapes.width, shapes.height)!;
    tex.getContext().putImageData(new ImageData(painted, shapes.width, shapes.height), 0, 0);
    tex.refresh();
  }
  return shapes;
}

interface Interactable {
  id: string;
  x: number;
  y: number;
  label: () => string;
  use: () => void | Promise<void>;
}
type Facing = 'down' | 'up' | 'side';

export class Station extends Phaser.Scene {
  private keys!: Input;
  private box!: DialogueBox;
  private ink!: InkRunner;
  private player!: Phaser.GameObjects.Sprite;
  private wren!: Phaser.GameObjects.Sprite;
  private facing: Facing = 'down';
  private walkTime = 0;
  private solid: boolean[][] = [];
  private floor: boolean[][] = [];
  private shapes!: StationShapes;
  private things: Interactable[] = [];
  private lastTarget: Interactable | null = null;
  private lastTargetAt = 0;
  private prompt!: Phaser.GameObjects.BitmapText;
  private promptKey!: KeyIcon;
  private objective!: Phaser.GameObjects.BitmapText;
  private goalPlate: Phaser.GameObjects.Container | null = null;
  private stats!: Phaser.GameObjects.BitmapText;
  private xpBar!: Meter;
  private arrow!: Phaser.GameObjects.Triangle;
  private pointer!: Phaser.GameObjects.Triangle;
  private npcs: Phaser.GameObjects.Sprite[] = [];
  private dark!: Phaser.GameObjects.Image;
  private breakerLed!: Phaser.GameObjects.Rectangle;
  private screenGlyphs: Phaser.GameObjects.GameObject[] = [];
  private lit = false;
  private roomId = '';
  private crates: { image: Phaser.GameObjects.Image; tx: number; ty: number }[] = [];
  private pushTime = 0;
  /** When the station last woke from a puzzle or menu: Esc is ignored for a moment after, so closing a screen does not open Pause. */
  private wokeAt = 0;
  private queuedTab = false;
  private wasEngaged = false;
  private clock!: Phaser.GameObjects.BitmapText;
  private clockShown = 72;
  private savedNote: Phaser.GameObjects.BitmapText | null = null;
  private oppWho: 'commander' | 'sato' | 'juno' = 'commander';
  private oppCard: Phaser.GameObjects.Container | null = null;
  private inDebate = false;
  private trustFlash: Phaser.Time.TimerEvent | null = null;
  /** Guide lights along the route to the goal (above the blackout, so they show in the dark like emergency floor lighting). */
  private trail!: Phaser.GameObjects.Graphics;
  private trailPath: { x: number; y: number }[] = [];
  private trailAt = 0;
  private trailAhead: { x: number; y: number } | null = null;
  private trustHud: { layer: Phaser.GameObjects.Container; bars: Record<string, Meter>; faces: Record<string, Phaser.GameObjects.Image> } | null = null;
  private promptBack!: Phaser.GameObjects.Rectangle;
  private savedAt = 0;
  private toastLayer: Phaser.GameObjects.Container | null = null;
  private xpPending = 0;
  private xpTimer: Phaser.Time.TimerEvent | null = null;
  private banner: Phaser.GameObjects.Container | null = null;
  private busy = false;
  private toastSlots = [false, false, false];
  private toastQueue: [string, number][] = [];
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super('Station');
  }

  create(): void {
    this.keys = new Input(this);
    this.things = [];
    this.crates = [];
    this.npcs = [];
    this.screenGlyphs = [];
    this.busy = false;
    this.lit = false;
    this.roomId = '';
    this.banner = null;
    this.toastSlots = [false, false, false];
    this.toastLayer = null;
    this.xpTimer = null;
    this.toastQueue = [];
    this.lastTarget = null;
    this.goalPlate = null;

    starfield(this, { sun: { x: 30, y: 40 }, fixed: true });
    this.buildMap();
    this.drawOutside();
    this.furnish();
    // Status lights along the top wall of every room, blinking out of step: the station is running.
    ROOMS.forEach((room, r) => {
      for (let k = 0; k < 3; k++) {
        const led = this.add.rectangle((room.x + 2 + k * 2) * T + 3, room.y * T + 6, 2, 2, k === 1 ? COLORS.amber : room.accent).setDepth(7);
        this.tweens.add({ targets: led, alpha: 0.15, duration: 500 + ((r * 3 + k) % 5) * 180, yoyo: true, repeat: -1, delay: ((r + k * 2) % 6) * 250 });
      }
    });
    // Ambient life: slow motes of dust drifting up through every room, so the station is never a still picture.
    // (Only for show, so Math.random is fine here.)
    for (let i = 0; i < 54; i++) {
      const room = ROOMS[i % ROOMS.length]!;
      const x = (room.x + 1 + Math.random() * (room.w - 2)) * T, y = (room.y + 1 + Math.random() * (room.h - 2)) * T;
      const mote = this.add.rectangle(x, y, 1, 1, room.light, 0.5).setDepth(6);
      this.tweens.add({ targets: mote, x: x + 6 + Math.random() * 10, y: y - 8 - Math.random() * 10, alpha: { from: 0.5, to: 0 }, duration: 3500 + Math.random() * 3000, repeat: -1, delay: Math.random() * 4000 });
    }

    // The cadet, and WREN hovering behind.
    const saved = store.state.position;
    // A new game wakes in the bunks. A level opened from the menu starts somewhere that fits it:
    // Level 2 in the hub, Level 3 up in the cupola, with the Visitor outside the glass.
    const fresh = currentChapter() === 2 ? { x: 24 * T, y: 19 * T - 2 } : currentChapter() === 3 ? { x: 23 * T + 8, y: 7 * T - 2 } : { x: 7 * T + 8, y: 8 * T - 2 };
    const wake = this.blocked(fresh.x, fresh.y) ? { x: 7 * T + 8, y: 8 * T - 2 } : fresh;
    const start = saved && saved.room === 'station' && !this.blocked(saved.x, saved.y) ? saved : wake;
    this.player = this.add.sprite(start.x, start.y, 'cadet', CADET.down.idle).setOrigin(0.5, 1);
    this.wren = this.add.sprite(start.x - 14, start.y - 24, 'wren', 0);
    this.time.addEvent({ delay: 140, loop: true, callback: () => { if (this.wren.frame.name !== '2') this.wren.setFrame(this.wren.frame.name === '0' ? 1 : 0); } });
    this.time.addEvent({ delay: 3100, loop: true, callback: () => { this.wren.setFrame(2); this.time.delayedCall(160, () => this.wren.setFrame(0)); } });
    // The crew breathe.
    this.time.addEvent({ delay: 620, loop: true, callback: () => this.npcs.forEach((n, i) => n.setFrame((Math.floor(this.time.now / 620) + i) % 2)) });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, COLS * T, ROWS * T);
    cam.setZoom(ZOOM);
    cam.startFollow(this.player, true, 0.14, 0.14, 0, 8);
    this.splitCameras();
    cam.fadeIn(300, 5, 6, 26);

    // Darkness with a torch-shaped hole, until the breakers are fixed.
    this.dark = this.add.image(start.x, start.y - 12, 'dark').setDepth(2000);
    this.trail = this.add.graphics().setDepth(2001);
    void this.applyPower(false);

    this.tune();
    this.buildHud();
    this.box = new DialogueBox(this);
    this.box.onSay = (who) => {
      this.speakerHop(who);
      if (who === 'commander' || who === 'sato' || who === 'juno') this.oppWho = who; // the one you are trying to convince
      this.hideOpp(); // while a line is spoken its speaker is in the box itself
    };
    this.box.onAsk = () => { if (this.trustHud) this.showOpp(); };
    this.ink = new InkRunner(store);
    this.ink.onChoice = (text) => { if (text.startsWith('Show: ')) this.evidenceCard(text.slice(6)); };

    this.unsubscribe = store.subscribe((events) => this.onEvents(events));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe?.());
    // Closing or reloading the page saves where you stand, so Continue puts you back on the same spot.
    const leaving = () => { if (this.scene.isActive() && !this.busy && !this.box.isOpen) this.savePoint(false); };
    window.addEventListener('pagehide', leaving);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('pagehide', leaving));
    // One listener per run of the scene: Phaser keeps scene listeners across restarts, so take it off again at shutdown
    // (otherwise each new level or Continue adds another copy, and a closed puzzle's story plays twice).
    const resumed = (_sys: unknown, data?: { from?: string; solved?: boolean; gained?: string[] }): void => { for (const line of data?.gained ?? []) this.toast(line, COLORS.good); void this.onResume(data); };
    this.events.on(Phaser.Scenes.Events.RESUME, resumed);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, resumed));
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
    if (this.pickUpWhereLeft()) return;
    if (chapter === 1) await once('wakeDone', 'wake');
    if (chapter === 2 && !store.state.flags.l2Started) await this.incoming();
    if (chapter === 2) await once('l2Started', 'l2_start');
    if (chapter === 3 && !store.state.flags.l3Started) await this.incoming();
    if (chapter === 3) await once('l3Started', 'l3_start');
    this.refreshHud();
  }

  /**
   * A save can be made in the middle of a step that happens off the station:
   * the Level Up screen, the end-of-level summary, the ending. When the game is
   * continued from such a save, go straight back to that step, so a reload never
   * leaves the player with nothing to do. Returns true if it moved on.
   */
  private pickUpWhereLeft(): boolean {
    const s = store.state, f = s.flags, chapter = currentChapter();
    // A finished game goes to its ending first, whatever else is pending.
    if (chapter === 3 && f.debate3Done) { this.scene.start('Ending'); return true; }
    if (s.statPoints > 0 || s.protocolChoicesPending > 0) { this.open('LevelUp'); return true; }
    if (chapter === 1 && f.replyDone) { this.scene.start('LevelComplete', { level: 1 }); return true; }
    if (chapter === 2 && f.debate2Done) { this.scene.start('LevelComplete', { level: 2 }); return true; }
    return false;
  }

  /** The station's music: a low hum in the dark, a warm tune once the lights are on. */
  private tune(): void {
    Music.play(currentChapter() === 1 && !this.powered ? 'dark' : 'station');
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

  private rect(x: number, y: number, w: number, h: number, color: number, depth = 1): Phaser.GameObjects.Rectangle {
    return this.add.rectangle(x, y, w, h, color).setOrigin(0).setDepth(depth);
  }

  // ------------------------------------------------------------------ the map
  /**
   * The station floor plan, painted as one picture by art/stationMap.ts: round
   * modules with hull rims, ribbed tunnels, glass in the cupola. The squares
   * (16 × 16) are still used for furniture and for finding a route; the walls
   * themselves come from the painted shapes, so they are as round as they look.
   */
  private buildMap(): void {
    const tiles = floorPlan();
    // The shapes and the picture are the same every time, so they are worked out once and kept.
    const shapes = ensureStationMap(this);
    this.shapes = shapes;
    // A square is floor if its middle is well inside a module or tunnel.
    this.floor = tiles.map((row, y) => row.map((_, x) => shapes.sdf[(y * T + 8) * shapes.width + x * T + 8]! < -3));
    this.solid = this.floor.map((row, y) => row.map((open, x) => !open || tiles[y]![x] === TILE.water));
    this.add.image(0, 0, 'station_map').setOrigin(0).setDepth(-1);

    // A lit sign on each module's rim, top middle: a picture, not a word, in the room's own colour.
    for (const room of ROOMS) {
      const x = Math.round((room.x + room.w / 2) * T) - 8, y = room.y * T - 14;
      this.rect(x + 3, y - 1, 1, 2, COLORS.hullShade, 1); // two little brackets
      this.rect(x + 13, y - 1, 1, 2, COLORS.hullShade, 1);
      this.rect(x, y + 1, 17, 13, COLORS.ink, 1);
      this.rect(x + 1, y + 2, 15, 11, 0x10143a, 1);
      this.rect(x + 1, y + 12, 15, 1, room.accent, 1);
      this.add.image(x + 4, y + 3, `icon_${room.id}`).setOrigin(0).setTint(room.accent).setDepth(2);
    }

    // The hub floor carries the station's mark: a star in a ring.
    const mark = this.add.graphics().setDepth(0);
    const hub = ROOMS.find((r) => r.id === 'hub')!;
    const mx = (hub.x + hub.w / 2) * T, my = (hub.y + hub.h / 2) * T;
    mark.lineStyle(1, COLORS.amber, 0.7).strokeCircle(mx, my, 18).lineStyle(1, COLORS.amber, 0.3).strokeCircle(mx, my, 22);
    this.add.star(mx, my, 4, 3, 12, COLORS.amber, 0.85).setDepth(0);
  }

  /** Things outside the hull: the Visitor, the dish, the generator on its boom. */
  private drawOutside(): void {
    // The Visitor comes closer as the story goes on: a far glint in Level 1, a small ship in Level 2,
    // and in Level 3 the ark itself, looming behind the station.
    const chapter = currentChapter();
    if (chapter === 1) visitorStar(this, VISITOR.x, VISITOR.y, 2, -3);
    else if (chapter === 2) visitorShip(this, VISITOR.x, VISITOR.y, 1, -3);
    else visitorShip(this, VISITOR.x + 4, VISITOR.y - 8, 1, -3, true, 'big');
    // After the storm (Levels 2 and 3) loose rock still drifts past the station, turning slowly.
    if (chapter >= 2) {
      for (const [key, x, y, drift] of [['rock_mid', 250, 150, 26], ['rock_small', 290, 420, -18], ['rock_small', 580, 380, 22], ['rock_big', 720, 200, -30], ['rock_small', 96, 380, 16]] as const) {
        const rock = this.add.image(x, y, key).setDepth(-3).setAlpha(0.85);
        this.tweens.add({ targets: rock, x: x + drift, y: y + drift / 3, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.time.addEvent({ delay: 900 + Math.abs(drift) * 20, loop: true, callback: () => rock.setFlip(!rock.flipX, rock.flipX) });
      }
    }
    // The dish hangs below COMMS on a short mast.
    this.rect(24 * T - 2, 32 * T + 4, 4, 22, COLORS.hullShade, -3);
    this.add.image(24 * T, 35 * T + 8, 'dish').setDepth(-3);
    const beacon = this.rect(24 * T - 1, 35 * T + 7, 2, 2, 0xfff6a8, -3);
    this.tweens.add({ targets: beacon, alpha: 0, duration: 700, yoyo: true, repeat: -1 });
    // The generator sits far out on a boom, east of the power bay.
    this.rect(45 * T + 4, 28 * T + 6, 4 * T, 3, COLORS.hullShade, -3);
    for (let x = 46 * T; x < 49 * T; x += 10) this.rect(x, 28 * T + 3, 1, 9, COLORS.hullShade, -3).setAlpha(0.7);
    this.add.image(50 * T + 4, 28 * T + 8, 'rtg').setDepth(-3);
    txt(this, 50 * T + 4, 29 * T + 8, 'RTG', { color: COLORS.dim, originX: 0.5 }).setDepth(-3);
  }

  /** Put down a prop. (tx, ty) is its bottom-left floor tile; it blocks w × h tiles. */
  private prop(key: string, tx: number, ty: number, opts: { frame?: number; w?: number; h?: number; solid?: boolean; tint?: number } = {}): Phaser.GameObjects.Image {
    const w = opts.w ?? 1, h = opts.h ?? 1;
    const image = this.add.image(tx * T + (w * T) / 2, (ty + 1) * T, key, opts.frame).setOrigin(0.5, 1).setDepth((ty + 1) * T);
    if (opts.tint) image.setTint(opts.tint);
    if (opts.solid !== false) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.solid[ty - j]![tx + i] = true;
    return image;
  }

  /** A crate you can shove: walk into it and it slides one square, if there is room behind it. */
  private crate(tx: number, ty: number): void {
    this.crates.push({ image: this.prop('crate', tx, ty), tx, ty });
  }

  private inRoom(tx: number, ty: number): boolean {
    return ROOMS.some((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
  }

  /** A floor square just inside a doorway: next to open floor that belongs to no room (a tube). */
  private atDoor(tx: number, ty: number): boolean {
    return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => this.solid[ty + dy]?.[tx + dx] === false && !this.inRoom(tx + dx, ty + dy));
  }

  /**
   * Lean on a crate for a moment and it moves. Crates stay inside their room and
   * never go onto a square in a doorway, so they can never shut anyone in or out.
   */
  private push(dx: number, dy: number, delta: number): void {
    const p = this.player;
    const tx = Math.floor((p.x + dx * 10) / T), ty = Math.floor((p.y - 3 + dy * 8) / T);
    const crate = this.crates.find((c) => c.tx === tx && c.ty === ty);
    if (!crate) { this.pushTime = 0; return; }
    this.pushTime += delta;
    if (this.pushTime < 160) return;
    this.pushTime = 0;
    const nx = tx + dx, ny = ty + dy;
    if (!this.inRoom(nx, ny) || this.atDoor(nx, ny) || this.solid[ny]?.[nx] !== false) return;
    this.solid[ty]![tx] = false;
    this.solid[ny]![nx] = true;
    crate.tx = nx;
    crate.ty = ny;
    Sfx.move();
    this.tweens.add({ targets: crate.image, x: nx * T + 8, y: (ny + 1) * T, duration: 130, ease: 'Quad.Out', onUpdate: () => crate.image.setDepth(crate.image.y) });
  }

  private thing(id: string, x: number, y: number, label: () => string, use: () => void | Promise<void>): void {
    this.things.push({ id, x, y, label, use });
  }

  private npc(id: string, tx: number, ty: number, use: () => void | Promise<void>): void {
    const y = (ty + 1) * T - 2;
    const shadow = this.add.ellipse(tx * T + 8, y, 12, 4, 0x000000, 0.3).setDepth(y - 1);
    const who = this.add.sprite(tx * T + 8, y, id, 0).setOrigin(0.5, 1).setDepth(y).setData('shadow', shadow);
    this.npcs.push(who);
    // A slow breath, each crew member on their own beat, so nobody stands like a statue.
    this.tweens.add({ targets: who, scaleY: 1.05, duration: 1000 + this.npcs.length * 130, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: this.npcs.length * 300 });
    this.solid[ty]![tx] = true;
    this.thing(id, tx * T + 8, (ty + 1) * T, () => 'Talk', () => { this.faceTo(who.x, who.y); return use(); }); // face them where they are now
  }

  /**
   * During a debate: the three crew faces along the top, each with a trust bar that moves as your
   * claims land (and a bump when it does), so the argument is something you can watch being won.
   */
  private showTrust(): void {
    this.hideTrust();
    const layer = this.add.container(0, 0).setDepth(4500).setScrollFactor(0);
    const bars: Record<string, Meter> = {}, faces: Record<string, Phaser.GameObjects.Image> = {};
    const plate = frame(this, GAME_W / 2 - 104, 22, 208, 22);
    layer.add(plate);
    (['commander', 'sato', 'juno'] as const).forEach((who, k) => {
      const x = GAME_W / 2 - 96 + k * 68;
      faces[who] = this.add.image(x, 25, `face_${who}`).setOrigin(0);
      bars[who] = meter(this, x + 20, 31, 40, 5, COLORS.good);
      bars[who]!.set(store.state.trust[who] / 100);
      layer.add([faces[who]!, ...bars[who]!.parts]);
    });
    this.trustHud = { layer, bars, faces };
  }

  /**
   * In a debate, while you choose what to say: the crew member you are convincing, large,
   * on the right, facing your own portrait on the left. Two sides of an argument.
   */
  private showOpp(): void {
    this.hideOpp();
    const x = GAME_W - 80, y = GAME_H - 82 - 76;
    const name = this.oppWho === 'commander' ? 'COMMANDER' : this.oppWho === 'sato' ? 'DR. SATO' : 'JUNO';
    const card = this.add.container(0, -8, [frame(this, x, y, 68, 68, name), this.add.image(x + 2, y + 2, `portrait_${this.oppWho}`).setOrigin(0).setScale(2)]).setDepth(4500).setScrollFactor(0).setAlpha(0);
    this.tweens.add({ targets: card, y: 0, alpha: 1, duration: 180, ease: 'Quad.Out' }); // settles down into place (never off the screen edge, never onto the box's own tab)
    this.oppCard = card;
  }

  private hideOpp(): void {
    this.oppCard?.destroy();
    this.oppCard = null;
  }

  /** Outside a debate: the trust bars drop in for a moment when trust changes, so the player sees what moved and by how much. */
  private flashTrust(who: string, delta: number): void {
    this.showTrust();
    const face = this.trustHud?.faces[who];
    if (face) {
      const n = tinyTxt(this, face.x + 22, face.y - 1, `${delta > 0 ? '+' : ''}${delta}`, delta > 0 ? COLORS.good : COLORS.warn).setDepth(4600).setScrollFactor(0);
      this.tweens.add({ targets: n, alpha: 0, delay: 1400, duration: 500, onComplete: () => n.destroy() });
      this.tweens.add({ targets: face, y: face.y - 3, duration: 100, yoyo: true });
    }
    this.trustFlash?.remove();
    this.trustFlash = this.time.delayedCall(2400, () => { if (!this.inDebate) this.hideTrust(); });
  }

  private hideTrust(): void {
    this.hideOpp();
    this.trustHud?.layer.destroy();
    this.trustHud = null;
  }

  /** A piece of evidence, shown as a card for a moment when you present it in a debate. */
  private evidenceCard(title: string): void {
    const label = txt(this, 0, 0, title, { color: COLORS.amber });
    const w = Math.round(label.width) + 40, x = Math.round(GAME_W / 2 - w / 2), y = 70;
    const card = this.add.container(0, 0, [frame(this, x, y, w, 24, undefined, COLORS.panel, { accent: COLORS.violet }), this.add.image(x + 10, y + 7, 'ui_note_on').setOrigin(0), label.setPosition(x + 26, y + 8)]).setDepth(4600).setScrollFactor(0).setAlpha(0);
    Sfx.select();
    this.tweens.add({ targets: card, alpha: 1, duration: 150, hold: 1300, yoyo: true, onComplete: () => card.destroy() });
  }

  /** Turn the cadet toward a point (used when a conversation starts). */
  private faceTo(x: number, y: number): void {
    const dx = x - this.player.x, dy = y - this.player.y;
    this.facing = Math.abs(dx) > Math.abs(dy) ? 'side' : dy > 0 ? 'down' : 'up';
    this.player.setFlipX(dx < 0);
    this.player.setFrame(CADET[this.facing].idle);
  }

  /** Whoever starts speaking gives a small hop (WREN tilts), so you can see who is talking. */
  private speakerHop(who: string): void {
    if (who === 'wren') { if (!this.tweens.isTweening(this.wren)) this.tweens.add({ targets: this.wren, angle: -12, duration: 110, yoyo: true }); return; }
    const sprite = who === 'cadet' ? this.player : this.npcs.find((n) => n.texture.key === who);
    // (The crew always have a breathing tween running, so a flag marks a hop in progress.)
    if (sprite && !sprite.getData('hop')) { sprite.setData('hop', true); this.tweens.add({ targets: sprite, y: sprite.y - 2, duration: 90, yoyo: true, onComplete: () => sprite.setData('hop', false) }); }
  }

  /** Furniture, crew and everything you can use, room by room. */
  private furnish(): void {
    const small = (key: string, tx: number, ty: number) => this.prop(key, tx, ty);

    // BUNKS: three beds, lockers, a rug.
    this.prop('bed', 3, 5, { h: 2 });
    this.prop('bed', 5, 5, { h: 2, tint: 0xa8f4ff });
    this.prop('bed', 9, 5, { h: 2, tint: 0xffe9a8 });
    this.prop('locker', 10, 4);
    this.prop('locker', 11, 4);
    small('plant', 10, 9);
    // Things to look at on the way out of the bunks (and beyond): a line each about the people who live here, and a little XP, once.
    const look = (id: string, tx: number, ty: number, knot: string, flag: string) =>
      this.thing(id, tx * T + 8, (ty + 1) * T, () => (store.state.flags[flag] ? '' : 'Look'), () => this.talk(knot));
    look('look_locker', 10, 4, 'look_locker', 'lookLocker');
    look('look_bunk', 5, 5, 'look_bunk', 'lookBunk');
    this.crate(4, 9);

    // CUPOLA: the telescope, pointed at the Visitor.
    this.prop('scope', 23, 4);
    small('plant', 21, 7);
    small('lamp', 26, 7);
    this.thing('window', 23 * T + 8, 5 * T, () => 'Look', async () => { await this.talk('window'); await this.telescope(); });

    // LAB: Dr. Sato among her screens and samples.
    small('monitor_c', 36, 4);
    small('monitor_a', 37, 4);
    small('terminal', 43, 4);
    small('jar', 44, 4);
    small('stool', 36, 8);
    small('canister', 43, 9);
    this.npc('sato', 41, 6, () => this.useSato());

    // GARDEN: hydroponic beds, a pond, grow lamps.
    for (const [x, y] of [[4, 14], [5, 14], [6, 14], [10, 14], [11, 14], [12, 14], [4, 20], [5, 20], [10, 20], [11, 20]] as const) this.prop('planter', x, y);
    small('lamp', 3, 14);
    small('lamp', 9, 14);
    small('plant', 12, 16);
    this.thing('look_beans', 12 * T + 8, 17 * T, () => (store.state.flags.lookBeans ? '' : 'Look'), () => this.talk('look_beans'));

    // HUB: the mess table and a notice board.
    small('stool', 21, 14);
    small('stool', 22, 14);
    small('board', 26, 13);
    this.thing('look_board', 26 * T + 8, 14 * T, () => (store.state.flags.lookBoard ? '' : 'Look'), () => this.talk('look_board'));
    // Plants stand just inside the round hub's wall.
    for (const [x, y] of [[20, 15], [27, 15], [21, 20], [26, 20]] as const) small('plant', x, y);

    // COMMAND: the chart table, and the Commander.
    small('monitor_c', 35, 14);
    small('monitor_a', 36, 14);
    small('monitor_a', 43, 14);
    small('monitor_c', 44, 14);
    small('plant', 43, 20);
    this.prop('holo', 41, 17, { w: 2 });
    this.thing('table', 42 * T, 18 * T, () => 'Chart table', () => this.useTable());
    this.npc('commander', 37, 16, () => this.useCommander());

    // LIFE SUPPORT: the water wall on the left, the air scrubber on the right.
    for (const x of [3, 4, 5]) this.prop('tank', x, 26, { h: 2 });
    this.prop('scrubber', 10, 26, { w: 2, h: 2 });
    small('vent', 11, 30);
    small('canister', 4, 30);
    const [ax, ay] = currentChapter() === 1 ? [11 * T, 27 * T] : [4 * T + 8, 27 * T];
    this.thing('air', ax, ay, () => (currentChapter() === 1 ? (this.airSafe ? '' : 'Air') : currentChapter() === 2 && !this.solved('shelter_l2') ? 'Water wall' : ''), () => this.useAir());

    // COMMS: the radio console under a wide screen.
    this.add.image(27 * T, 26 * T - 2, 'screen').setOrigin(0.5, 1).setDepth(2);
    this.prop('console', 26, 26, { w: 2 });
    small('terminal', 19, 26);
    small('monitor_c', 20, 26);
    this.crate(19, 31);
    this.thing('console', 27 * T, 27 * T, () => this.consoleLabel(), () => this.useConsole());

    // POWER BAY: the breaker cabinet (its lamp shows through the dark), crates, and Juno.
    this.prop('breaker', 43, 25);
    this.breakerLed = this.rect(43 * T + 6, 25 * T - 7, 4, 4, COLORS.amber, 2001);
    this.tweens.add({ targets: this.breakerLed, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
    this.crate(36, 30);
    this.crate(37, 30);
    this.crate(36, 26);
    small('canister', 44, 29);
    this.thing('panel', 43 * T + 8, 26 * T, () => (this.powered ? '' : 'Breakers'), () => this.usePanel());
    this.npc('juno', 38, 27, () => this.useJuno());
  }

  // ------------------------------------------------------------------ interactions
  private async talk(knot: string): Promise<void> {
    this.busy = true;
    this.inDebate = knot.startsWith('debate');
    if (this.inDebate) { Music.play('debate'); this.showTrust(); }
    await this.ink.run(knot, this.box);
    this.savePoint(false); // XP and trust earned in a conversation are saved as soon as it ends
    if (this.inDebate) this.hideTrust(); // (a flash of the bars after an ordinary conversation hides itself)
    this.inDebate = false;
    this.busy = false;
    this.wokeAt = performance.now();
    if (knot.startsWith('debate')) this.tune();
    this.refreshHud();
  }

  private open(scene: string, data?: object): void {
    if (!this.box.isOpen) this.box.close(); // no dialogue box left showing behind the new screen
    this.toastLayer?.setVisible(false); // nor reward notes showing through the screen on top
    this.cameras.getCamera('ui')?.setVisible(false); // nor the top bar, half-hidden behind the new screen's panel
    this.trail.clear();
    for (const o of [this.prompt, this.promptKey, this.promptBack, this.pointer]) o.setVisible(false); // nor the "E ..." prompt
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

  /** What the radio console offers right now: the word over it says what E will open. */
  private consoleLabel(): string {
    const f = store.state.flags, chapter = currentChapter();
    if (!f.lexiconOpen) return 'Radio';
    if (chapter === 1 && f.debateDone && !f.replyDone) return 'Reply';
    if (chapter === 2 && !this.solved('bitmap_l2')) return 'Message';
    if (chapter === 3 && this.solved('trajectory_l3') && !this.solved('compose_l3')) return 'Write the reply';
    return 'Lexicon';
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
    // Level 3: once the route is plotted, the reply has to be written in the Visitor's own signs.
    if (chapter === 3 && this.solved('trajectory_l3') && !this.solved('compose_l3')) {
      await this.talk('compose_intro');
      return this.open('Compose');
    }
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
      // "Everyone's listening": Sato and Juno come to the command room for the final debate.
      await this.visit('sato', 39, 15);
      await this.visit('juno', 39, 17);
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
      // Juno comes up from the Power Bay for the argument, and goes back after.
      const back = await this.visit('juno', 43, 7);
      await this.talk('debate2');
      await back();
      await this.droneFlight();
      this.savePoint();
      return this.open('LevelUp');
    }
    if (currentChapter() === 3 && this.solved('trajectory_l3') && !store.state.flags.heardSato) { await this.talk('ask_sato'); return this.savePoint(); }
    return this.talk('sato_idle');
  }

  /**
   * A crew member steps over to (tx, ty) for a scene: a quick fade out and in.
   * Resolves once they are there; call the returned function to send them back.
   */
  private async visit(id: string, tx: number, ty: number): Promise<() => Promise<void>> {
    const who = this.npcs.find((n) => n.texture.key === id);
    if (!who) return async () => {};
    const shadow = who.getData('shadow') as Phaser.GameObjects.Ellipse;
    const home = { x: who.x, y: who.y };
    // The cadet stands still while someone crosses the station.
    const moveTo = (x: number, y: number) => new Promise<void>((resolve) => {
      this.busy = true;
      this.tweens.add({
        targets: [who, shadow], alpha: 0, duration: 200, yoyo: true,
        onYoyo: () => {
          // Whoever moves takes their solid square with them, so nobody can be walked through.
          const from = { tx: Math.floor(who.x / T), ty: Math.floor((who.y + 2) / T) - 1 }, to = { tx: Math.floor(x / T), ty: Math.floor((y + 2) / T) - 1 };
          if (this.solid[from.ty]) this.solid[from.ty]![from.tx] = false;
          if (this.solid[to.ty]) this.solid[to.ty]![to.tx] = true;
          who.setPosition(x, y).setDepth(y);
          shadow.setPosition(x, y).setDepth(y - 1);
          const thing = this.things.find((t) => t.id === id);
          if (thing) { thing.x = x; thing.y = y + 2; } // and the "Talk" prompt goes with them
        },
        onComplete: () => { this.busy = false; resolve(); },
      });
    });
    await moveTo(tx * T + 8, (ty + 1) * T - 2);
    return () => moveTo(home.x, home.y);
  }

  private async useJuno(): Promise<void> {
    const f = store.state.flags;
    // What the crew says to you is saved as soon as they have said it.
    if (currentChapter() === 2 && this.solved('shelter_l2') && !f.junoChecked) { await this.talk('check_juno'); return this.savePoint(); }
    if (currentChapter() === 3 && this.solved('trajectory_l3') && !f.heardJuno) { await this.talk('ask_juno'); return this.savePoint(); }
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
  /**
   * Two cameras: the main one shows the station, zoomed in; the second one, unzoomed, shows the
   * things pinned to the screen (HUD, prompts, dialogue box, toasts), so they keep their size.
   * Pinned means: not scrolling with the map and drawn at depth 1000 or more. Checked every frame,
   * because new things (toasts, cards) appear all the time.
   */
  private splitCameras(): void {
    const world = this.cameras.main;
    const ui = this.cameras.add(0, 0, GAME_W, GAME_H).setName('ui');
    const sort = (): void => {
      for (const o of this.children.list) {
        const f = o as Phaser.GameObjects.GameObject & { scrollFactorX?: number; depth?: number };
        const pinned = f.scrollFactorX === 0 && (f.depth ?? 0) >= 1000;
        o.cameraFilter = pinned ? world.id : ui.id;
      }
    };
    sort();
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, sort);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.PRE_RENDER, sort));
  }

  /** Where a point of the station is on the screen (the main camera is zoomed and scrolled). */
  private toScreen(x: number, y: number): { x: number; y: number } {
    const view = this.cameras.main.worldView;
    return { x: (x - view.x) * ZOOM, y: (y - view.y) * ZOOM };
  }

  private async onResume(data?: { from?: string; solved?: boolean }): Promise<void> {
    this.keys.reset();
    this.cameras.getCamera('ui')?.setVisible(true);
    this.toastLayer?.setVisible(true);
    this.wokeAt = performance.now();
    this.tune();
    const from = data?.from, solved = data?.solved;
    const s = () => store.state;
    if (solved) this.savePoint();
    if (from === 'PowerGrid' && solved) {
      await this.applyPower(true);
      await this.talk('juno_lights'); // Juno, standing right there, reacts; the first choice of the game, with a visible result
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
    } else if (from === 'Compose' && solved) {
      await this.talk('compose_done');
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

  /** Saves the game with the cadet exactly where they stand (also called when the game is quit or the page is closed). */
  savePoint(show = true): void {
    store.dispatch({ type: 'setPosition', room: 'station', x: Math.round(this.player.x), y: Math.round(this.player.y) });
    autosave();
    if (!show || this.savedNote?.active) return;
    // A small "SAVED" in the corner, so the player knows their progress is kept.
    this.savedNote = tinyTxt(this, GAME_W / 2 - 10, HUD.textY, 'SAVED', COLORS.dim).setDepth(4001).setScrollFactor(0); // top middle: between the goal and the clock, clear of the dialogue box
    this.tweens.add({ targets: this.savedNote, alpha: 0, delay: 900, duration: 500, onComplete: () => this.savedNote?.destroy() });
  }

  // ------------------------------------------------------------------ lights
  /**
   * Power off: the station is dark and the cadet carries a torch.
   * Power on: the breakers clunk one by one, the torch-light widens until the
   * whole station is lit. Resolves when the last light is on.
   */
  private applyPower(animate: boolean): Promise<void> {
    if (!this.powered) return Promise.resolve();
    this.tweens.killTweensOf(this.breakerLed);
    this.breakerLed.setFillStyle(COLORS.good).setAlpha(1);
    const lightUp = () => {
      if (this.lit) return;
      this.lit = true;
      this.drawScreenGlyphs();
    };
    if (!animate) {
      this.dark.setVisible(false);
      lightUp();
      return Promise.resolve();
    }
    this.busy = true;
    return new Promise((resolve) => {
      for (let i = 0; i < 7; i++) this.time.delayedCall(350 + i * 420, () => { Sfx.toggle(); this.cameras.main.shake(60, 0.002); });
      this.tweens.add({ targets: this.dark, scale: 3.2, duration: 7 * 420, delay: 350, ease: 'Quad.In' });
      this.time.delayedCall(350 + 7 * 420, () => {
        Sfx.powerUp();
        this.tune();
        this.cameras.main.flash(250, 255, 244, 200);
        this.tweens.add({ targets: this.dark, alpha: 0, duration: 800, ease: 'Quad.Out', onComplete: () => this.dark.setVisible(false) });
        lightUp();
        this.time.delayedCall(800, () => { this.busy = false; resolve(); });
      });
    });
  }

  /** A transmission arrives: violet rings wash across the screen and a banner flashes. */
  private incoming(): Promise<void> {
    this.busy = true;
    return new Promise((resolve) => {
      const made: Phaser.GameObjects.GameObject[] = [];
      for (let i = 0; i < 9; i++) {
        this.time.delayedCall(i * 450, () => {
          const ring = this.add.circle(GAME_W - 20, 34, 4).setStrokeStyle(1, COLORS.violet).setDepth(3900).setScrollFactor(0);
          this.tweens.add({ targets: ring, radius: 300, alpha: { from: 0.9, to: 0 }, duration: 1500, onComplete: () => ring.destroy() });
          Sfx.pulse(1);
        });
      }
      const wash = this.add.rectangle(0, 0, GAME_W, GAME_H, COLORS.violet, 0).setOrigin(0).setDepth(3899).setScrollFactor(0);
      this.tweens.add({ targets: wash, fillAlpha: 0.14, duration: 180, yoyo: true, repeat: 11, delay: 600 });
      const plate = frame(this, GAME_W / 2 - 62, 30, 124, 17).setDepth(3950).setScrollFactor(0);
      const note = txt(this, GAME_W / 2, 34, 'INCOMING SIGNAL', { originX: 0.5, color: 0xd9c8ff }).setDepth(3951).setScrollFactor(0);
      this.tweens.add({ targets: note, alpha: 0.6, duration: 300, yoyo: true, repeat: -1 }); // a pulse, never faint enough to lose
      made.push(wash, plate, note);
      this.time.delayedCall(5000, () => { made.forEach((o) => o.destroy()); this.busy = false; resolve(); });
    });
  }

  /**
   * Through the cupola telescope: the Visitor up close, in a round eyepiece.
   * It closes by itself after a few seconds, or on E.
   */
  private telescope(): Promise<void> {
    this.busy = true;
    return new Promise((resolve) => {
      const cx = GAME_W / 2, cy = GAME_H / 2 - 8, r = 74;
      const made: Phaser.GameObjects.GameObject[] = [];
      const pin = <O extends Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: O, depth: number) => { o.setScrollFactor(0).setDepth(depth); made.push(o); return o; };
      // Black outside a round eyepiece, a thin rim, and space inside.
      const mask = pin(this.add.graphics(), 3960);
      mask.fillStyle(COLORS.ink, 1);
      for (let y = 0; y < GAME_H; y++) {
        const dy = y - cy, w = Math.abs(dy) < r ? Math.round(Math.sqrt(r * r - dy * dy)) : 0;
        if (w === 0) mask.fillRect(0, y, GAME_W, 1);
        else { mask.fillRect(0, y, cx - w, 1); mask.fillRect(cx + w, y, GAME_W - cx - w, 1); }
      }
      const inside = pin(this.add.graphics(), 3955);
      inside.fillStyle(0x07081c, 1).fillCircle(cx, cy, r);
      for (let i = 0; i < 24; i++) inside.fillStyle(i % 5 ? COLORS.dim : 0xf4f1ff, 0.7).fillRect(cx - r + ((i * 53) % (2 * r)), cy - r + ((i * 37) % (2 * r)), 1, 1);
      pin(this.add.circle(cx, cy, r).setStrokeStyle(2, COLORS.steel), 3961);
      for (const o of visitorShip(this, cx + 4, cy, 1, 3958, false, 'big')) pin(o, 3958);
      pin(txt(this, cx, cy + r + 6, 'Through the telescope', { originX: 0.5, color: COLORS.violet }), 3962);
      Sfx.select();
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        made.forEach((o) => o.destroy());
        this.busy = false;
        this.keys.reset();
        resolve();
      };
      this.time.delayedCall(4200, close);
      // E closes it early, but not for half a second, so the E that ended WREN's line does not.
      const opened = this.time.now;
      const watch = this.time.addEvent({ delay: 50, loop: true, callback: () => {
        if (closed) return watch.remove();
        if (this.time.now - opened > 500 && this.keys.just('confirm')) { watch.remove(); close(); }
      } });
    });
  }

  /** After the Level 2 debate: the repair drone flies out to the Visitor (or the cameras turn to it). */
  private droneFlight(): Promise<void> {
    this.busy = true;
    const sent = Boolean(store.state.flags.droneSent);
    return new Promise((resolve) => {
      const made: Phaser.GameObjects.GameObject[] = [];
      // The caption sits at the bottom of the screen, clear of the reward notes that appear at the top.
      const plate = frame(this, GAME_W / 2 - 90, 214, 180, 17).setDepth(3950).setScrollFactor(0);
      const note = txt(this, GAME_W / 2, 218, sent ? 'The repair drone goes out.' : 'The cameras turn toward it.', { originX: 0.5, color: COLORS.cyan }).setDepth(3951).setScrollFactor(0);
      const far = visitorShip(this, GAME_W - 46, 72, 1, 3950, false).map((o) => o.setScrollFactor(0));
      made.push(plate, note, ...far);
      if (sent) {
        const drone = this.add.container(40, 200, [this.add.rectangle(0, 0, 7, 4, COLORS.hull), this.add.rectangle(-5, 0, 3, 2, COLORS.hullShade), this.add.rectangle(4, 2, 1, 1, COLORS.orange)]).setDepth(3950).setScrollFactor(0);
        this.tweens.add({ targets: drone, x: GAME_W - 52, y: 76, duration: 4200, ease: 'Sine.InOut' });
        this.time.delayedCall(4400, () => { note.setText('It sends back pictures.'); Sfx.confirm(); });
        made.push(drone);
      }
      for (let i = 0; i < 6; i++) this.time.delayedCall(4400 + i * 380, () => {
        const ring = this.add.circle(GAME_W - 40, 70, 3).setStrokeStyle(1, COLORS.cyan).setDepth(3950).setScrollFactor(0);
        this.tweens.add({ targets: ring, radius: 60, alpha: 0, duration: 800, onComplete: () => ring.destroy() });
      });
      this.time.delayedCall(7200, () => { made.forEach((o) => o.destroy()); this.busy = false; resolve(); });
    });
  }

  /** The comms screen shows the newest glyphs; decoded ones turn green. */
  private drawScreenGlyphs(): void {
    this.screenGlyphs.forEach((o) => o.destroy());
    this.screenGlyphs = [];
    if (!this.powered) return;
    const known = knownMeanings(PAGES, store.state.lexicon.confirmedPages);
    const reached = PAGES.filter((p) => p.requires.every((r) => this.decoded(r)));
    const page = reached[reached.length - 1];
    if (!page) return;
    Object.keys(page.answers).slice(0, 4).forEach((g, i) => {
      this.screenGlyphs.push(this.add.image(27 * T - 22 + i * 12, 26 * T - 14, `glyph_${g}`).setOrigin(0).setTint(known[g] ? COLORS.good : COLORS.violet).setDepth(3));
    });
  }

  // ------------------------------------------------------------------ HUD
  /** The current goal: a few words, and the object the arrow points at. */
  /** H in the station: WREN says what to do next and which room it is in. */
  private async stationHint(): Promise<void> {
    const goal = this.goal();
    const thing = this.things.find((t) => t.id === goal.target);
    const room = thing ? ROOMS.find((r) => thing.x / T >= r.x && thing.x / T < r.x + r.w && thing.y / T >= r.y && thing.y / T < r.y + r.h) : undefined;
    this.busy = true;
    await this.box.say('WREN', `${goal.text}${room ? `: it's in the ${room.name.toLowerCase()}` : ''}. Follow the yellow arrow.`, COLORS.cyan, 'wren');
    this.busy = false;
  }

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
    if (!this.solved('compose_l3')) return { text: 'Write the reply', target: 'console' };
    if (!s.flags.heardSato) return { text: 'Ask Dr. Sato', target: 'sato' };
    if (!s.flags.heardJuno) return { text: 'Ask Juno', target: 'juno' };
    return { text: 'Convince the crew', target: 'commander' };
  }

  private buildHud(): void {
    const pin = <O extends Phaser.GameObjects.GameObject>(o: O, depth: number): O => {
      (o as unknown as Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth).setScrollFactor(0).setDepth(depth);
      return o;
    };
    // Two slim plates in the small HUD font, each sized to what it says, everything centred on the plate's middle row.
    // The goal on the left (a star, then the goal); the cadet's rank and XP on the right.
    pin(this.add.image(HUD.x + HUD.pad, HUD.y + Math.floor((HUD.h - 7) / 2), 'ui_star_on').setOrigin(0), 4001);
    this.objective = pin(txt(this, HUD.x + HUD.pad + 7 + 4, HUD.y + 3, ''), 4001);
    const rankW = HUD.pad + txt(this, -100, -100, 'RANK 9').setVisible(false).width + 5 + HUD.bar + HUD.pad;
    const rankX = GAME_W - HUD.x - rankW;
    pin(frame(this, rankX, HUD.y, rankW, HUD.h), 4000);
    this.stats = pin(txt(this, rankX + HUD.pad, HUD.y + 3, '', { color: COLORS.amber }), 4001);
    this.xpBar = meter(this, rankX + rankW - HUD.pad - HUD.bar, HUD.y + Math.floor((HUD.h - 5) / 2), HUD.bar, 5, COLORS.cyan);
    this.xpBar.parts.forEach((p) => pin(p, 4001));
    // The mission clock, left of the rank: the hours left out of 72. Tripped cables and full-answer hints spend it,
    // so it is on screen all the time, and it flashes when an hour goes.
    const clockW = HUD.pad + txt(this, -100, -100, '72 H LEFT').setVisible(false).width + HUD.pad;
    pin(frame(this, rankX - clockW - 4, HUD.y, clockW, HUD.h), 4000);
    this.clock = pin(txt(this, rankX - clockW - 4 + HUD.pad, HUD.y + 3, ''), 4001);
    this.clockShown = store.state.clockHours;

    // (No minimap: the amber arrow over the goal, and the pointer at the screen edge when it is far away, do that job
    // without covering the corner of the screen. Room names slide in as you walk into each room.)

    // Prompt over the thing you can use; an arrow over the goal; a pointer at the screen edge when the goal is far away.
    // The "E Talk" prompt is pinned to the screen (drawn unzoomed) and placed over its target each frame.
    // A dark backing, so the prompt reads over any floor (the lab's is white).
    this.promptBack = this.add.rectangle(0, 0, 10, 18, COLORS.ink, 0.75).setOrigin(0).setDepth(3000).setScrollFactor(0).setVisible(false);
    this.promptKey = keycap(this, 0, 0, 'E', COLORS.amber).setDepth(3001).setScrollFactor(0);
    this.prompt = txt(this, 0, 0, '', {}).setDepth(3001).setScrollFactor(0);
    this.arrow = this.add.triangle(0, 0, 0, 0, 8, 0, 4, 6, COLORS.amber).setDepth(3000).setOrigin(0.5).setStrokeStyle(1, COLORS.ink);
    this.tweens.add({ targets: this.arrow, y: '+=3', duration: 380, yoyo: true, repeat: -1 });
    this.pointer = pin(this.add.triangle(0, 0, 0, -8, 0, 8, 14, 0, COLORS.amber).setOrigin(0.5).setStrokeStyle(1, COLORS.ink), 4002);
    this.tweens.add({ targets: this.pointer, scale: 1.3, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); // it pulses, so it is not missed
  }

  private refreshHud(): void {
    const s = store.state;
    const goal = this.goal();
    this.objective.setText(goal.text.toUpperCase());
    this.clock.setText(`${s.clockHours} H LEFT`);
    if (s.clockHours < this.clockShown) { this.clock.setTint(COLORS.alert); this.time.delayedCall(900, () => this.clock.setTint(COLORS.text)); }
    this.clockShown = s.clockHours;
    // The goal plate fits its words: star, gap, text, padding.
    this.goalPlate?.destroy();
    const w = HUD.pad + 7 + 4 + this.objective.width + HUD.pad;
    this.goalPlate = frame(this, HUD.x, HUD.y, w, HUD.h).setScrollFactor(0).setDepth(4000);
    const target = this.things.find((t) => t.id === goal.target);
    this.arrow.setVisible(Boolean(target));
    if (target) {
      this.tweens.killTweensOf(this.arrow);
      this.arrow.setPosition(target.x, target.y - 38);
      this.tweens.add({ targets: this.arrow, y: '+=3', duration: 380, yoyo: true, repeat: -1 });
    }
    this.stats.setText(`RANK ${s.level}`);
    this.xpBar.set(levelProgress(s.xp));
  }

  private onEvents(events: GameEvent[]): void {
    for (const e of events) {
      if (e.type === 'xpGained') this.toast(`+${e.amount} XP`, COLORS.cyan);
      else if (e.type === 'evidenceGained') this.toast(`New evidence: ${evidenceById(e.id)?.title ?? e.id}`, COLORS.violet);
      else if (e.type === 'trustChanged' && this.trustHud) {
        // In a debate the bar itself moves and the face bumps; no separate note is needed.
        const bar = this.trustHud.bars[e.who], face = this.trustHud.faces[e.who];
        bar?.set(e.value / 100, e.delta > 0 ? COLORS.good : COLORS.warn);
        if (face) {
          this.tweens.add({ targets: face, y: face.y - 3, duration: 100, yoyo: true });
          // The change as a number, just above the bar (inside the plate), fading after a moment.
          const n = tinyTxt(this, face.x + 22, face.y - 1, `${e.delta > 0 ? '+' : ''}${e.delta}`, e.delta > 0 ? COLORS.good : COLORS.warn).setDepth(4600).setScrollFactor(0);
          this.tweens.add({ targets: n, alpha: 0, delay: 700, duration: 500, onComplete: () => n.destroy() });
        }
        if (e.delta > 0) Sfx.confirm(); else Sfx.wrong();
        this.box.react(e.delta > 0);
      } else if (e.type === 'trustChanged') { this.flashTrust(e.who, e.delta); this.toast(`${e.who === 'commander' ? 'Commander' : e.who === 'sato' ? 'Dr. Sato' : 'Juno'} trust ${e.delta > 0 ? '+' : ''}${e.delta}`, e.delta > 0 ? COLORS.good : COLORS.warn); }
      else if (e.type === 'levelUp') this.toast(`RANK ${e.level}!`, COLORS.amber);
    }
    if (this.objective) this.refreshHud();
  }

  /**
   * A short message under the HUD ("+40 XP", "New evidence"). Up to three show
   * at once, each on its own line; more wait their turn, so they never overlap.
   */
  private toast(message: string, color: number): void {
    // XP that arrives in quick succession is added up into one note ("+30 XP" and "+10 XP" become "+40 XP").
    const xp = /^\+(\d+) XP$/.exec(message);
    if (xp) {
      if (this.xpTimer) { this.xpPending += Number(xp[1]); return; }
      this.xpPending = Number(xp[1]);
      this.xpTimer = this.time.delayedCall(250, () => { this.xpTimer = null; this.toastQueue.push([`+${this.xpPending} XP`, COLORS.cyan]); this.showToasts(); });
      return;
    }
    this.toastQueue.push([message, color]);
    this.showToasts();
  }

  private showToasts(): void {
    if (!this.toastLayer) this.toastLayer = this.add.container(0, 0).setDepth(6000).setScrollFactor(0);
    for (let slot = 0; slot < this.toastSlots.length && this.toastQueue.length; slot++) {
      if (this.toastSlots[slot]) continue;
      const [message, color] = this.toastQueue.shift()!;
      this.toastSlots[slot] = true;
      // Each reward sits on its own dark plate under the top bar, one per row, so they never pile up over the map.
      const y = 24 + slot * 16;
      // Right-aligned under the RANK bar: clear of the people talking in the middle of the screen.
      const label = txt(this, GAME_W - 10, y + 3, message, { originX: 1, color });
      const w = Math.round(label.width) + 12;
      const plate = outlined(this, GAME_W - 4 - w, y, w, 13, color, COLORS.ink);
      const toast = this.add.container(0, 0, [plate, label]);
      this.toastLayer.add(toast);
      this.tweens.add({
        targets: toast, alpha: 0, delay: 1700, duration: 400,
        onComplete: () => { toast.destroy(); this.toastSlots[slot] = false; this.showToasts(); },
      });
    }
  }

  // ------------------------------------------------------------------ frame update
  override update(_time: number, delta: number): void {
    this.box.update(this.keys, delta);
    this.followers(delta);
    // The moment a conversation or cutscene ends: take the finished box off the screen (so it is not
    // mistaken for one still waiting for E) and start the short pause before E can act again.
    const engaged = this.busy || this.box.isOpen;
    if (this.wasEngaged && !engaged) { this.box.close(); this.wokeAt = performance.now(); this.keys.reset(); }
    // While the dialogue box is up the camera looks a little lower, so whoever is talking stays above the box.
    this.cameras.main.setFollowOffset(0, this.box.isOpen ? -10 : 8); // enough to clear the box, not so much that heads go under the top bar
    this.wasEngaged = engaged;
    if (engaged) {
      this.prompt.setVisible(false);
      this.promptKey.setVisible(false);
      this.promptBack.setVisible(false);
      this.arrow.setVisible(false);
      this.pointer.setVisible(false);
      this.stand();
      // Throw away presses made during a cutscene or a conversation, so they cannot act later.
      if (this.busy && !this.box.isOpen) { this.keys.just('confirm'); }
      // ESC pauses even in the middle of a conversation; it carries on where it was when you resume.
      if (this.keys.just('back') && this.box.isOpen) { this.savePoint(); return this.open('Pause'); }
      this.keys.just('lexicon');
      return;
    }
    this.move(delta);
    const target = this.findTarget();
    if (target) {
      this.prompt.setVisible(true).setText(target.label());
      const width = 19 + this.prompt.width;
      const at = this.toScreen(target.x, target.y);
      const left = Math.round(at.x - width / 2);
      // Above the thing, unless a reward note is showing at that height on screen: then below it.
      const rows = this.toastSlots.lastIndexOf(true) + 1;
      const above = Math.round(at.y - 84);
      const top = Math.max(48, 24 + rows * 16 + 2); // keep clear of the HUD, the room card and any reward notes
      // No room above (top of the screen): show it along the bottom instead, never on top of the cadet.
      const y = above < top ? GAME_H - 26 : above;
      this.promptKey.setVisible(true).setPosition(left, y);
      this.prompt.setPosition(left + 19, y + 3);
      this.promptBack.setVisible(true).setPosition(left - 4, y - 1).setSize(width + 8, 18);
    } else {
      this.prompt.setVisible(false);
      this.promptKey.setVisible(false);
      this.promptBack.setVisible(false);
    }
    // One action per frame, and none for a moment after a conversation or a screen closes:
    // the E that ended a line must not start the same conversation again.
    const awake = performance.now() - this.wokeAt > ACT_GUARD_MS;
    const tab = this.keys.just('lexicon');
    if (tab && !awake) this.queuedTab = true; // pressed a moment too soon (just after Pause closed): kept, not dropped
    const lexicon = awake && (tab || this.queuedTab);
    if (awake) this.queuedTab = false;
    const use = this.keys.just('confirm'), pause = this.keys.just('back'), hint = this.keys.just('hint');
    // A new rank opens its screen as soon as the station is quiet, not only at the next checkpoint.
    const s = store.state;
    if (awake && (s.statPoints > 0 || s.protocolChoicesPending > 0)) { this.savePoint(); return this.open('LevelUp'); }
    // Remember where the cadet is every few seconds, so Continue puts them back there.
    if (performance.now() - this.savedAt > 5000) { this.savedAt = performance.now(); this.savePoint(false); }
    if (awake && use && target) return void target.use();
    if (awake && hint) return void this.stationHint();
    if (awake && lexicon && store.state.flags.lexiconOpen) return this.open('Lexicon');
    if (awake && lexicon) this.toast('The Lexicon opens once you find the signal.', COLORS.dim); // TAB too early: say why nothing opened
    if (awake && pause) { this.savePoint(); return this.open('Pause'); }
    this.guide();
  }

  /** WREN drifts after the cadet; the darkness and the map dot follow too. */
  private followers(delta: number): void {
    const p = this.player;
    p.setDepth(p.y);
    const side = this.facing === 'side' && !p.flipX ? -1 : 1;
    const k = Math.min(1, delta / 220);
    // WREN hovers beside the cadet, on whichever side is still inside the station (never out over space).
    const inside = (x: number, y: number): boolean => { const sh = shapes; if (!sh) return true; const ix = Math.round(x), iy = Math.round(y); return ix >= 0 && iy >= 0 && ix < sh.width && (sh.sdf[iy * sh.width + ix] ?? 1) < -4; };
    const indoors = (x: number): boolean => inside(x, p.y - 6) && inside(x, p.y - 26); // both under WREN and where it hovers
    // ...and never parked on top of somebody: if a crew member stands where WREN would hover, it takes the other side.
    const crowded = (x: number): boolean => this.npcs.some((n) => Math.abs(n.x - x) < 20 && Math.abs(n.y - p.y) < 40);
    const sides = [p.x - 14 * side, p.x + 14 * side, p.x];
    const wx = sides.find((x) => indoors(x) && !crowded(x)) ?? sides.find(indoors) ?? p.x;
    this.wren.x += (wx - this.wren.x) * k;
    // Beside the cadet WREN hovers at head height; straight above (no free side) it rises clear of the head.
    const hover = wx === p.x ? 34 : 25;
    this.wren.y += (p.y - hover + Math.sin(this.time.now / 300) * 2 - this.wren.y) * k;
    this.wren.setDepth(Math.max(this.wren.y, p.y) + 40); // WREN flies above head height, so it is drawn over anyone it passes, never cut off behind them
    this.wren.setFlipX(p.flipX); // WREN faces the same way as the cadet
    this.dark.setPosition(Math.round(p.x), Math.round(p.y - 12));
    // Walking into a room slides its name card in for a moment.
    const tx = p.x / T, ty = (p.y - 3) / T;
    const room = ROOMS.find((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
    if (room && room.id !== this.roomId) this.announce(room);
  }

  private announce(room: Room): void {
    const first = this.roomId === '';
    this.roomId = room.id;
    if (first) return; // not for the room you start in
    // Level 1, lights still out: the first room you walk into, the Commander calls on the radio.
    // Something to answer (and a stat to use) within the first half minute.
    if (currentChapter() === 1 && !this.powered && !store.state.flags.darkCall && !this.busy && !this.box.isOpen) void this.talk('dark_call');
    this.banner?.destroy();
    const name = txt(this, 24, 5, room.name, { color: room.accent });
    const width = name.width + 34;
    const card = this.add.container(-width, 26, [frame(this, 0, 0, width, 19), this.add.rectangle(4, 4, 15, 11, 0x10143a).setOrigin(0), this.add.image(7, 6, `icon_${room.id}`).setOrigin(0).setTint(room.accent), name,
      this.add.rectangle(4, 17, width - 8, 1, room.accent).setOrigin(0)]).setDepth(4005).setScrollFactor(0);
    card.setData('slides', true); // it slides in from off screen on purpose (the layout check knows)
    this.banner = card;
    this.tweens.add({ targets: card, x: 4, duration: 220, ease: 'Back.Out', hold: 1500, yoyo: true, onComplete: () => { card.destroy(); if (this.banner === card) this.banner = null; } });
  }

  /** Show the arrow over the goal, or a pointer at the screen edge if the goal is off screen. */
  private guide(): void {
    const target = this.things.find((t) => t.id === this.goal().target);
    if (!target) { this.arrow.setVisible(false); this.pointer.setVisible(false); this.trail.clear(); return; }
    const view = this.cameras.main.worldView;
    const onScreen = target.x > view.x + 8 && target.x < view.right - 8 && target.y - 38 > view.y + 24 && target.y < view.bottom - 8;
    // In reach, the "E ..." prompt takes the arrow's place over the goal (they would sit on top of each other).
    const prompted = this.prompt.visible && this.findTarget() === target;
    this.arrow.setVisible(onScreen && !prompted);
    this.pointer.setVisible(!onScreen);
    // The way there, along the floor you can actually walk: a row of small guide lights from the cadet to the goal
    // (round corners and through doors, never through a wall), with a brighter pair running along it.
    const now = this.time.now;
    if (now - this.trailAt > 300) { this.trailAt = now; this.trailPath = this.pathTo(target.id); }
    this.trail.clear();
    const pts = this.trailPath;
    if (pts.length > 1 && !this.box.isOpen) {
      // The route comes as its corners; a light goes down every 8 pixels along each straight run between them.
      const lights: { x: number; y: number }[] = [];
      for (let i = 1; i < pts.length; i++) {
        const q = pts[i - 1]!, p = pts[i]!, steps = Math.max(1, Math.round(Math.hypot(p.x - q.x, p.y - q.y) / 8));
        for (let s = 1; s <= steps; s++) lights.push({ x: q.x + ((p.x - q.x) * s) / steps, y: q.y + ((p.y - q.y) * s) / steps });
      }
      const runner = Math.floor(now / 70) % Math.max(1, lights.length);
      lights.forEach((l, i) => {
        if (i < 2) return; // not under the cadet's own feet
        const lit = i === runner || i === runner + 1 || i === runner + 2;
        this.trail.fillStyle(lit ? 0xfff6a8 : COLORS.amber, lit ? 1 : 0.6);
        if (lit) this.trail.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 2, 3, 3); // the running lights are a pixel larger
        else this.trail.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 1, 2, 2);
      });
      this.trailAhead = lights[Math.min(lights.length - 1, 5)] ?? null; // a point a few steps along, for the pointer
    }
    if (onScreen) return;
    // The pointer sits beside the cadet and points the way the route goes next, not straight at the goal.
    const ahead = this.trailAhead ?? { x: target.x, y: target.y - 20 }; // a few steps along the route (not a one-tile sidestep)
    const turn = Math.atan2(ahead.y - this.player.y, ahead.x - this.player.x);
    const base = this.toScreen(this.player.x, this.player.y - 12);
    this.pointer.setPosition(Phaser.Math.Clamp(base.x + Math.cos(turn) * 36, 20, GAME_W - 20), Phaser.Math.Clamp(base.y + Math.sin(turn) * 36, 40, GAME_H - 20)).setRotation(turn);
  }

  /** True if the cadet's feet (a 9 × 5 box) would touch something solid at this spot. */
  private blocked(x: number, y: number): boolean {
    for (const [dx, dy] of [[-4, -5], [4, -5], [-4, -1], [4, -1]] as const) {
      const px = Math.floor(x + dx), py = Math.floor(y + dy);
      // The walls: the painted shapes, exactly as round as they look.
      if ((this.shapes.sdf[py * this.shapes.width + px] ?? 1) > -1.5) return true;
      // Furniture, crew and water: whole squares.
      const tx = Math.floor(px / T), ty = Math.floor(py / T);
      if (this.floor[ty]?.[tx] && this.solid[ty]![tx]) return true;
    }
    return false;
  }

  /** If a small sideways step would clear the way ahead, take it. */
  private slipPast(dx: number, dy: number, step: number): void {
    const p = this.player;
    for (let off = 1; off <= CORNER_SLIP; off++) {
      for (const side of [-1, 1]) {
        const sx = dy ? side * off : 0, sy = dx ? side * off : 0;
        if (!this.blocked(p.x + sx, p.y + sy) && !this.blocked(p.x + sx + dx * step, p.y + sy + dy * step)) {
          // Take a small step that way, but only onto a spot the cadet can stand on.
          const nx = p.x + Math.sign(sx) * Math.min(step, off), ny = p.y + Math.sign(sy) * Math.min(step, off);
          if (!this.blocked(nx, ny)) { p.x = nx; p.y = ny; }
          return;
        }
      }
    }
  }

  private stand(): void {
    if (this.walkTime === 0) return;
    this.walkTime = 0;
    this.player.setFrame(CADET[this.facing].idle);
  }

  private move(delta: number): void {
    const p = this.player;
    const dx = (this.keys.down('right') ? 1 : 0) - (this.keys.down('left') ? 1 : 0);
    const dy = (this.keys.down('down') ? 1 : 0) - (this.keys.down('up') ? 1 : 0);
    if (!dx && !dy) return this.stand();
    const step = (WALK_SPEED * delta) / 1000 / Math.hypot(dx, dy);
    // Move on each axis separately, so walking into a wall at an angle slides along it.
    const stuckX = dx !== 0 && this.blocked(p.x + dx * step, p.y), stuckY = dy !== 0 && this.blocked(p.x, p.y + dy * step);
    if (dx && !stuckX) p.x += dx * step;
    if (dy && !stuckY) p.y += dy * step;
    // Walking straight at the edge of a doorway: slide sideways round the corner instead of stopping dead.
    if (stuckX && !dy) this.slipPast(dx, 0, step);
    else if (stuckY && !dx) this.slipPast(0, dy, step);
    // Walking straight into a crate pushes it.
    if (stuckX && !dy) this.push(dx, 0, delta);
    else if (stuckY && !dx) this.push(0, dy, delta);
    else this.pushTime = 0;
    this.facing = dx ? 'side' : dy > 0 ? 'down' : 'up';
    p.setFlipX(dx < 0);
    this.walkTime += delta;
    p.setFrame(CADET[this.facing].walk[Math.floor(this.walkTime / 120) % 4]!);
  }

  private findTarget(): Interactable | null {
    let best: Interactable | null = null, bestD = REACH;
    for (const t of this.things) {
      if (!t.label()) continue; // finished machines have nothing more to say: no prompt, no repeated line
      const d = Phaser.Math.Distance.Between(t.x, t.y, this.player.x, this.player.y);
      if (d < bestD) { best = t; bestD = d; }
    }
    const now = this.time.now;
    if (best) { this.lastTarget = best; this.lastTargetAt = now; return best; }
    if (this.lastTarget && this.lastTarget.label() && now - this.lastTargetAt < GRACE_MS && Phaser.Math.Distance.Between(this.lastTarget.x, this.lastTarget.y, this.player.x, this.player.y) < REACH * 1.6) return this.lastTarget;
    return null;
  }

  /**
   * The walking route from the cadet to something, as a list of points (tile
   * centres). The playthrough bot uses it; it finds the shortest way by
   * breadth-first search over the open floor tiles.
   */
  pathTo(id: string): { x: number; y: number }[] {
    const target = this.things.find((t) => t.id === id);
    if (!target) return [];
    const centre = (tx: number, ty: number) => ({ x: tx * T + 8, y: ty * T + 11 });
    const sx = Math.floor(this.player.x / T), sy = Math.floor((this.player.y - 3) / T);
    const key = (x: number, y: number) => y * COLS + x;
    const from = new Map<number, number>([[key(sx, sy), -1]]);
    const queue: [number, number][] = [[sx, sy]];
    let goal: [number, number] | null = null;
    while (queue.length) {
      const [x, y] = queue.shift()!;
      const c = centre(x, y);
      if (Phaser.Math.Distance.Between(c.x, c.y, target.x, target.y) < REACH - 8) { goal = [x, y]; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx, ny = y + dy;
        if (this.solid[ny]?.[nx] !== false || from.has(key(nx, ny))) continue;
        from.set(key(nx, ny), key(x, y));
        queue.push([nx, ny]);
      }
    }
    if (!goal) return [];
    const path: { x: number; y: number }[] = [];
    for (let k = key(goal[0], goal[1]); k !== -1; k = from.get(k)!) path.unshift(centre(k % COLS, Math.floor(k / COLS)));
    // Keep only the corners.
    return path.filter((pt, i) => i === 0 || i === path.length - 1 || !((path[i - 1]!.x === pt.x && pt.x === path[i + 1]!.x) || (path[i - 1]!.y === pt.y && pt.y === path[i + 1]!.y)));
  }
}
