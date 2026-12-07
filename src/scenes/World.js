/**
 * World.js — the engine every level runs on.
 *
 * A level (Level1, Level2…) is a World plus a set of ROOMS. Each room is:
 *   - a Tiled map (public/assets/maps/<room>.json): floors, walls, and objects
 *   - a small ROOM SCRIPT (src/levels/...): story beats, hints, objective text
 *
 * The World turns map objects into gameplay by their `type`:
 *   door, exit, npc, sign, crate, pickup, clue, o2, circuit, flow, emitter,
 *   mirror, splitter, receiver, solar, lamp, core, hatch, trigger, gate, starling…
 * so building a new room is mostly drawing a map, not writing code.
 *
 * It also runs the shared systems that need the screen: dark-room lighting,
 * the LUMEN element, Star Sight, light beams, oxygen, hints, and the HUD.
 */
import Phaser from 'phaser';
import { UI, ELEMENT_COLORS } from '../art/palette.js';
import { PROP_FRAME } from '../art/characters.js';
import { WP, npcFrame, CRITTER } from '../art/world.js';
import { makeKaiTexture } from '../art/ArtFactory.js';
import { GID } from '../art/tiles.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { applyActions } from '../systems/DialogueSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { reactionFor, currentAura, auraDuration, discoverReaction, previewText } from '../systems/ElementSystem.js';
import { Settings } from '../systems/Settings.js';
import { Player } from '../entities/Player.js';
import { Bolt } from '../entities/Bolt.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { InteractPrompt } from '../ui/InteractPrompt.js';
import { Hud } from '../ui/Hud.js';
import { txt } from '../ui/text.js';
import PUZZLES from '../data/puzzles.json';
import { DEBUG, TILE, GAME_W, GAME_H } from '../config.js';

import LINES from '../data/dialogue/_lines.json';
import QUIPS from '../data/dialogue/_bolt_quips.json';

/** All dialogue files, loaded at build time. */
const DIALOGUES = Object.fromEntries(
  Object.entries(import.meta.glob('../data/dialogue/*.json', { eager: true, import: 'default' }))
    .filter(([path]) => !path.split('/').pop().startsWith('_')) // _lines.json holds short one-off lines
    .map(([path, d]) => [path.split('/').pop().replace('.json', ''), d]),
);
export const getDialogue = (id) => DIALOGUES[id];

const REACH = 14;
// E-interaction range (pixels from Kai) and how long a target stays selected after you pass it.
const INTERACT_FRONT = 30, INTERACT_AROUND = 22, INTERACT_GRACE = 350;
const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
/** How a beam turns when it hits a mirror. "a" = "/" and "b" = "\". */
const REFLECT = {
  a: { right: 'up', up: 'right', left: 'down', down: 'left' },
  b: { right: 'down', down: 'right', left: 'up', up: 'left' },
};
const prop = (o, name, fallback) => o.properties?.find((p) => p.name === name)?.value ?? fallback;

export class World extends Phaser.Scene {
  /**
   * @param {string} key scene key (e.g. 'Level1')
   * @param {object} rooms room key → room script
   * @param {string} startRoom
   */
  constructor(key, rooms, startRoom) {
    super(key);
    this.rooms = rooms;
    this.startRoom = startRoom;
  }

  init(data) {
    this.roomKey = data?.room ?? (G.state.location.level === this.scene.key ? G.state.location.room : null) ?? this.startRoom;
    this.spawnName = data?.spawn ?? null;
    this.spawnPoint = data?.point ?? null;
    this.tennisResult = data?.tennis ?? null; // set when returning from TennisScene
  }

  create() {
    this.script = this.rooms[this.roomKey] ?? {};
    G.state.location = { level: this.scene.key, room: this.roomKey, spawn: this.spawnName };
    this.inputs = new InputSystem(this);
    this.cameras.main.setBackgroundColor(UI.bg);
    makeKaiTexture(this, G.state.player.suit, G.state.player.visor);
    // Phaser keeps instance properties when a scene restarts (every room change),
    // so per-room state MUST be reset here.
    this.busy = 0;
    this.leaving = false;
    this.fainting = false;
    this.nudged = false;
    this.hintKey = null;
    this.chimeProgress = {};
    this.channelCooldown = 0;
    this.freezeCooldown = 0;
    this.doors = [];
    this.triggers = [];
    this.starlings = [];
    this.switches = [];
    this.plates = [];
    this.bolt = null;
    this.companion = null;
    this.previewLabel = null;
    this.wasDown = false;
    this.startedAt = this.time.now;
    this.lastProgress = this.time.now;
    this.objs = new Map();
    this.interactables = [];
    this.lastTarget = null; // never carry an E target over from the previous room
    this.hidden = [];
    this.lights = [];
    this.blocks = [];
    this.emitters = [];
    this.receivers = [];
    this.exits = [];
    this.lumenShots = [];
    this.sight = { active: false, t: 0, charge: 1 };
    this.pointerMovedAt = -99999;
    this.input.on('pointermove', () => { this.pointerMovedAt = this.time.now; });
    this.input.mouse?.disableContextMenu();

    this.buildRoom(this.roomKey);

    this.dialogue = new DialogueBox(this, this.inputs);
    this.prompt = new InteractPrompt(this, this.inputs);
    this.hud = new Hud(this, this.inputs);
    this.beamGfx = this.add.graphics().setDepth(5000).setBlendMode(Phaser.BlendModes.ADD);
    this.setupLighting();
    this.setupSightOverlay();
    if (DEBUG) this.setupDebug();

    this.offs = [
      // Bolt's quick, non-blocking reactions (they never pause play).
      G.bus.on('puzzle:fired', () => this.quip('solve')),
      G.bus.on('beam:complete', () => this.quip('solve')),
      G.bus.on('check:rolled', (_c, ok) => this.quip(ok ? 'solve' : 'fail', 2600)),
      G.bus.on('puzzle:fail', () => this.quip('fail')),
      G.bus.on('log:new', () => this.quip('discover')),
      G.bus.on('reaction:discovered', () => this.quip('reaction')),
      G.bus.on('level:up', () => this.quip('levelup')),
      G.bus.on('dialogue:event', (name, a) => this.fire(name, a)),
      G.bus.on('xp:gain', () => this.progress()),
      G.bus.on('log:new', () => this.progress()),
    ];
    this.events.once('shutdown', () => this.offs.forEach((f) => f()));

    if (this.script.music) Audio.playMusic(typeof this.script.music === 'function' ? this.script.music(this) : this.script.music);
    this.script.setup?.(this);
    this.refreshObjective();
    this.cameras.main.fadeIn(350, 11, 14, 42);
    if (!this.script.noBanner) this.hud.roomBanner(this.script.title ?? this.mapTitle);
    if (this.script.enter) this.run(() => this.script.enter(this));
  }

  // =====================================================================
  // ROOM BUILDING
  // =====================================================================

  buildRoom(key) {
    const map = this.make.tilemap({ key });
    this.map = map;
    this.mapTitle = map.properties?.find?.((p) => p.name === 'title')?.value ?? key;
    const tiles = map.addTilesetImage('station', 'tiles');
    this.ground = map.createLayer('ground', tiles, 0, 0).setDepth(-10);
    this.walls = map.createLayer('walls', tiles, 0, 0).setDepth(-5);
    this.walls.setCollisionByProperty({ collides: true });
    // Some rooms recolor the station tiles (e.g. the pink-violet Crystal Nebula).
    const tint = this.rooms[key]?.tint;
    if (tint) { this.ground.setTint(tint); this.walls.setTint(tint); }
    // Frozen water stays frozen (so the player can never be stranded).
    for (const k of Object.keys(G.state.flags)) {
      const m = /^frozen_(\w+)_(\d+)_(\d+)$/.exec(k);
      if (m && m[1] === key) this.freezeTile(Number(m[2]), Number(m[3]), false);
    }

    const W = map.widthInPixels, H = map.heightInPixels;
    this.physics.world.setBounds(0, 0, W, H);
    const bw = Math.max(W, GAME_W), bh = Math.max(H, GAME_H);
    this.cameras.main.setBounds(-Math.floor((bw - W) / 2), -Math.floor((bh - H) / 2), bw, bh);
    this.cameras.main.setRoundPixels(true);

    this.crates = this.physics.add.group();
    this.solids = this.physics.add.staticGroup();

    let spawn = null;
    const spawns = {};
    for (const o of map.getObjectLayer('objects').objects) {
      const cx = o.x + TILE / 2, cy = o.y + TILE / 2;
      if (o.type === 'spawn') { spawns[o.name] = { x: cx, y: o.y + TILE - 2 }; if (!spawn || o.name === 'default') spawn = spawns[o.name]; continue; }
      this.makeObject(o, cx, cy);
    }
    let start = this.spawnPoint ?? (this.spawnName && spawns[this.spawnName]) ?? spawn ?? { x: 64, y: 64 };

    this.player = new Player(this, start.x, start.y);
    this.player.lowGravity = !!this.rooms[key]?.lowGravity;
    if (this.spawnName && spawns[this.spawnName]) {
      const exit = this.exits.find((e) => e.spawnHere === this.spawnName);
      if (exit?.face) this.player.facing = exit.face;
    }
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.player, this.crates);
    this.physics.add.collider(this.crates, this.walls);
    this.physics.add.collider(this.crates, this.crates);
    this.physics.add.collider(this.crates, this.solids);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15, 0, 10);

    if (G.flag('boltFreed') && G.state.party.includes('bolt')) {
      this.bolt = new Bolt(this, start.x - 12, start.y);
      this.bolt.follow(this.player);
    }
    // Orra follows too once she joins.
    if (G.state.party.includes('orra') && this.textures.exists('orra')) {
      this.companion = this.add.sprite(start.x + 14, start.y, 'orra', 0).setOrigin(0.5, 1).setScale(0.5);
    }
  }

  /** Creates one map object by type. */
  makeObject(o, x, y) {
    const name = o.name;
    const P = (k, d) => prop(o, k, d);
    const ob = { name, type: o.type, x, y, tx: Math.floor(o.x / TILE), ty: Math.floor(o.y / TILE), o, P };
    this.objs.set(name, ob);
    const add = (it) => this.addInteractable({ ob, ...it });
    const worldSprite = (frame, depthOff = 8) => this.add.sprite(x, y, 'world', frame).setDepth(y + depthOff);
    const solid = (frame, w = 14, h = 8, sheet = 'world') => {
      const s = this.solids.create(x, y, sheet, frame);
      s.body.setSize(w, h).setOffset((16 - w) / 2, 16 - h);
      s.refreshBody();
      s.setDepth(y + 8);
      return s;
    };

    switch (o.type) {
      case 'door': this.makeDoor(ob); break;
      case 'exit': {
        ob.to = P('to'); ob.spawn = P('spawn'); ob.face = P('face');
        this.exits.push(ob);
        break;
      }
      case 'npc': {
        const sprite = P('sprite', name);
        let s;
        if (sprite === 'orra' || sprite === 'murmur') {
          s = this.solids.create(x, y + 8, sprite, 0);
          s.setOrigin(0.5, 1);
          s.body.setSize(28, 10).setOffset(2, 22);
          s.refreshBody();
          this.anims.exists(`${sprite}-idle`) || this.anims.create({ key: `${sprite}-idle`, frames: this.anims.generateFrameNumbers(sprite, { frames: [0, 1] }), frameRate: 2, repeat: -1 });
          s.play(`${sprite}-idle`);
          if (sprite === 'murmur') { s.setAlpha(0.9); this.tweens.add({ targets: s, alpha: 0.6, duration: 1200, yoyo: true, repeat: -1 }); this.lights.push({ x, y, r: 60 }); }
        } else if (sprite === 'sprocket' || sprite === 'warden' || sprite === 'chimeling') {
          s = this.solids.create(x, y, 'critters', CRITTER[sprite]);
          s.body.setSize(12, 6).setOffset(2, 10);
          s.refreshBody();
        } else {
          s = this.solids.create(x, y + 8, 'npcs', npcFrame(sprite));
          s.setOrigin(0.5, 1);
          s.body.setSize(12, 6).setOffset(2, 18);
          s.refreshBody();
          const key = `npc-${sprite}`;
          if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers('npcs', { frames: [npcFrame(sprite), npcFrame(sprite) + 1] }), frameRate: 2, repeat: -1 });
          s.play({ key, startFrame: Phaser.Math.Between(0, 1) });
          if (P('flip')) s.setFlipX(true);
        }
        s.setDepth(y + 8);
        ob.sprite = s;
        if (P('hideIf') && G.flag(P('hideIf'))) { s.destroy(); break; }
        if (P('showIf') && !G.flag(P('showIf'))) { s.setVisible(false); s.body.enable = false; ob.hiddenUntil = P('showIf'); }
        add({ label: P('label', 'Talk'), use: () => this.talk(ob) });
        break;
      }
      case 'sign': case 'terminal': case 'diary': case 'decor': {
        const frame = { sign: WP.sign, diary: WP.diary }[o.type];
        if (o.type === 'terminal') ob.sprite = solid(PROP_FRAME.terminal, 14, 8, 'props');
        else if (o.type === 'decor') ob.sprite = this.makeDecor(ob);
        else ob.sprite = o.type === 'sign' ? solid(frame, 10, 6) : worldSprite(frame, 0);
        if (P('text') || P('dialogue') || P('event')) add({ label: P('label', o.type === 'terminal' ? 'Read' : 'Look'), use: () => this.readThing(ob) });
        break;
      }
      case 'crate': {
        const c = this.crates.create(x, y, 'props', PROP_FRAME.crate);
        c.body.setSize(14, 12).setOffset(1, 3);
        c.setPushable(false);
        c.setDepth(y + 8);
        ob.sprite = c;
        ob.reactive = true; // GRAVITY can pull crates
        ob.isCrate = true;
        break;
      }
      case 'plate': {
        ob.sprite = this.add.sprite(x, y, 'world', WP.hatch).setDepth(-4).setTint(0x9b6bff);
        ob.pressed = false;
        this.plates = this.plates ?? [];
        this.plates.push(ob);
        break;
      }
      case 'fragment': {
        const el = P('element', 'GRAVITY');
        if (G.state.elements.unlocked.includes(el)) break;
        ob.sprite = worldSprite(WP.core_fragment, 0).setTint(0xc9a6ff);
        this.tweens.add({ targets: ob.sprite, y: y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.lights.push({ x, y, r: 50, ob });
        add({ label: 'Touch', use: () => this.fire('fragment', ob) });
        break;
      }
      case 'pickup': case 'clue': {
        if (G.flag(`got_${name}`)) break;
        const item = P('item');
        const frame = P('frame') ? WP[P('frame')] : item === 'fuse' ? WP.fuse : item === 'spice_tin' ? WP.spice_tin : item === 'coolant_cell' ? WP.coolant : null;
        ob.sprite = frame != null ? worldSprite(frame, 0) : this.add.star(x, y, 4, 2, 5, 0xffe066).setDepth(y);
        if (o.type === 'clue' && frame == null) ob.sprite.setFillStyle(0x9fe4ff);
        this.tweens.add({ targets: ob.sprite, y: y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        const it = add({ label: P('label', item ? 'Take' : 'Look'), use: () => this.takePickup(ob, it) });
        this.makeHideable(ob, it);
        break;
      }
      case 'o2': {
        ob.sprite = solid(WP.o2_station, 12, 6);
        add({ label: 'Refill O2', use: () => this.useO2(ob) });
        break;
      }
      case 'circuit': case 'flow': {
        ob.sprite = solid(PROP_FRAME.terminal, 14, 8, 'props');
        if (o.type === 'flow') ob.sprite.setTint(0x9be27e);
        add({ label: P('label', G.flag(`solved_${P('puzzle')}`) ? 'Check' : 'Fix'), use: () => this.openPuzzle(ob) });
        break;
      }
      case 'emitter': {
        ob.dir = P('dir', 'right');
        ob.powered = !!G.flag(`powered_${name}`) || P('powered', false);
        ob.sprite = solid(ob.powered ? WP.emitter_on : WP.emitter_off, 12, 8);
        ob.reactive = true;
        this.emitters.push(ob);
        ob.lightIt = add({ label: 'Shine light', use: () => this.tuneWithE(ob), enabled: !ob.powered });
        break;
      }
      case 'receiver': {
        ob.group = P('group', 'beam');
        ob.color = P('color', null);
        ob.sprite = solid(WP.receiver_off, 12, 8);
        if (ob.color) ob.sprite.setTint({ red: 0xff6b6b, green: 0x6bff8e, blue: 0x6bb5ff }[ob.color]);
        ob.lit = false;
        this.receivers.push(ob);
        break;
      }
      case 'mirror': case 'splitter': {
        ob.orient = G.state.flags[`orient_${this.roomKey}_${name}`] ?? P('orient', 'a');
        ob.rotate = P('rotate', true);
        ob.push = P('push', false);
        ob.slide = P('slide', false);
        const frame = o.type === 'splitter' ? WP.crystal : ob.orient === 'a' ? WP.mirror_a : WP.mirror_b;
        ob.sprite = solid(frame, 14, 10);
        if (o.type === 'splitter') ob.sprite.setFlipX(ob.orient === 'b');
        this.blocks.push(ob);
        if (ob.rotate) add({ label: 'Rotate', use: () => this.rotateMirror(ob) });
        break;
      }
      case 'solar': {
        ob.on = !!G.flag(`powered_${name}`);
        ob.sprite = solid(ob.on ? WP.solar_on : WP.solar_off, 14, 6);
        ob.reactive = true;
        ob.lightIt = add({ label: 'Shine light', use: () => this.tuneWithE(ob), enabled: !ob.on });
        break;
      }
      case 'lamp': {
        ob.on = !!G.flag(`powered_${name}`) || G.flag(`${this.roomKey}_lit`);
        ob.sprite = solid(ob.on ? WP.lamp_on : WP.lamp_off, 8, 6);
        ob.reactive = true;
        ob.lightIt = add({ label: 'Shine light', use: () => this.tuneWithE(ob), enabled: !ob.on });
        if (ob.on) this.lights.push({ x, y: y - 8, r: 70 });
        break;
      }
      case 'core': {
        if (G.flag('lumenUnlocked')) break;
        ob.sprite = worldSprite(WP.core_fragment, 0);
        this.tweens.add({ targets: ob.sprite, y: y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.lights.push({ x, y, r: 50, ob });
        add({ label: 'Touch', use: () => this.fire('core', ob) });
        break;
      }
      case 'hatch': {
        ob.to = P('to'); ob.spawn = P('spawn');
        ob.sprite = worldSprite(WP.hatch, -20);
        ob.sprite.setDepth(-4);
        const it = add({ label: P('label', 'Enter'), use: () => this.useHatch(ob) });
        this.makeHideable(ob, it);
        break;
      }
      case 'trigger': {
        ob.event = P('event');
        ob.once = P('once', true);
        ob.w = P('w', 1) * TILE; ob.h = P('h', 1) * TILE;
        ob.rx = o.x; ob.ry = o.y;
        this.triggers = this.triggers ?? [];
        if (!(ob.once && G.flag(`trig_${this.roomKey}_${name}`))) this.triggers.push(ob);
        break;
      }
      case 'gate': {
        if (P('openFlag') && G.flag(P('openFlag'))) break;
        ob.sprite = solid(WP.gate, 16, 12);
        if (P('text')) add({ label: 'Look', use: () => this.say(P('text')) });
        break;
      }
      case 'starling': {
        if (G.flag(`starling_${name}`)) break;
        ob.sprite = this.add.star(x, y, 4, 1.5, 4.5, 0xfff3a0).setDepth(9000);
        ob.glow = this.add.circle(x, y, 7, 0xffe066, 0.25).setDepth(8999);
        this.tweens.add({ targets: [ob.sprite], angle: 360, duration: 3000, repeat: -1 });
        this.tweens.add({ targets: [ob.glow], scale: 1.4, duration: 600, yoyo: true, repeat: -1 });
        ob.target = P('target');
        this.starlings = this.starlings ?? [];
        this.starlings.push(ob);
        break;
      }
      case 'pedestal': {
        ob.sprite = solid(WP.pedestal, 12, 8);
        const tid = P('trophy');
        if (G.trophies.has(tid)) ob.cup = this.add.sprite(x, y - 9, 'world', WP.trophy).setDepth(y + 9);
        add({ label: 'Look', use: () => this.lookPedestal(ob) });
        break;
      }
      case 'crystalwall': {
        if (G.flag(`broken_${this.roomKey}_${name}`)) break;
        ob.sprite = solid(WP.crystal, 16, 12);
        ob.sprite.setTint(0xff9ff0);
        ob.reactive = true; ob.permAura = 'CRYSTAL';
        if (P('text')) add({ label: 'Look', use: () => this.say(P('text')) });
        else add({ label: 'Tune (PULSE)', use: () => this.tuneWithE(ob) });
        break;
      }
      case 'soundswitch': {
        ob.order = P('order', 1); ob.group = P('group', 'chime'); ob.pitch = P('pitch', 600);
        ob.sprite = solid(WP.receiver_off, 12, 8);
        ob.sprite.setTint(0xff9ff0);
        ob.reactive = true;
        this.switches = this.switches ?? [];
        this.switches.push(ob);
        if (G.flag(`chime_${this.roomKey}_${ob.group}`)) ob.sprite.setFrame(WP.receiver_on);
        break;
      }
      case 'steamvent': {
        ob.sprite = solid(WP.vent, 14, 8);
        ob.sprite.setTint(0xff7a3d);
        ob.reactive = true; ob.permAura = 'PLASMA';
        add({ label: 'Cool it (FROST)', use: () => this.tuneWithE(ob) });
        this.time.addEvent({ delay: 220, loop: true, callback: () => { if (Math.random() < 0.6) { const p = this.add.rectangle(x + Math.random() * 8 - 4, y - 4, 2, 2, 0xff7a3d, 0.8).setDepth(y + 9); this.tweens.add({ targets: p, y: y - 18, alpha: 0, duration: 700, onComplete: () => p.destroy() }); } } });
        break;
      }
      case 'turbine': {
        ob.sprite = solid(WP.vent, 14, 10);
        ob.sprite.setTint(0x8c93c8);
        if (G.flag(`spun_${this.roomKey}_${name}`)) this.tweens.add({ targets: ob.sprite, angle: 360, duration: 800, repeat: -1 });
        break;
      }
      case 'icewall': {
        if (G.flag(`broken_${this.roomKey}_${name}`)) break;
        ob.sprite = solid(WP.crystal, 16, 12);
        ob.sprite.setTint(0x9fe4ff);
        ob.reactive = true;
        add({ label: 'Tune', use: () => this.tuneWithE(ob) });
        break;
      }
      case 'prism': {
        ob.dir = G.state.flags[`orient_${this.roomKey}_${name}`] ?? P('dir', 'up');
        ob.powered = !!G.flag(`powered_${name}`);
        ob.sprite = solid(WP.crystal, 12, 8);
        ob.sprite.setTint(0xfff3a0);
        ob.reactive = true; ob.permAura = 'CRYSTAL'; ob.isPrism = true;
        this.emitters.push(ob);
        add({ label: 'Turn prism', use: () => this.turnPrism(ob) });
        break;
      }
      default:
        if (o.type) console.warn(`World: unknown object type "${o.type}" (${name})`);
    }
  }

  makeDecor(ob) {
    const kind = ob.P('kind', 'plant');
    const frame = WP[kind] ?? WP.plant;
    const big = kind === 'stall';
    const s = this.solids.create(ob.x, ob.y, 'world', frame);
    s.body.setSize(big ? 16 : 12, big ? 8 : 6).setOffset(big ? 0 : 2, big ? 8 : 10);
    s.refreshBody();
    s.setDepth(ob.y + 8);
    return s;
  }

  /** Objects with sightTier > 0 are invisible until Star Sight reveals them. */
  makeHideable(ob, it) {
    const tier = ob.P('sightTier', 0);
    if (!tier || G.flag(`seen_${this.roomKey}_${ob.name}`)) return;
    ob.tier = tier;
    ob.sprite.setAlpha(0);
    it.enabled = false;
    ob.interactable = it;
    this.hidden.push(ob);
  }

  makeDoor(ob) {
    ob.to = ob.P('to'); ob.spawn = ob.P('spawn');
    ob.requires = ob.P('requiresFlag');
    ob.lockedText = ob.P('lockedText', 'It won\'t open.');
    this.doors = this.doors ?? [];
    this.doors.push(ob);
    this.refreshDoor(ob);
    ob.interact = this.addInteractable({ ob, x: ob.x, y: ob.y + 12, label: ob.P('label', 'Open'), use: () => this.useDoor(ob) });
  }

  doorOpen(ob) { return !!ob.to && (!ob.requires || !!G.flag(ob.requires)); }

  refreshDoor(ob) {
    const open = this.doorOpen(ob);
    const t = this.walls.putTileAt(open ? GID.door_open : GID.door_closed, ob.tx, ob.ty);
    t.setCollision(!open, !open, !open, !open);
    if (ob.interact) ob.interact.enabled = !open;
    ob.isOpen = open;
  }

  /** Re-checks every door (call after setting a flag that opens one). */
  refreshDoors() {
    for (const d of this.doors ?? []) {
      const was = d.isOpen;
      this.refreshDoor(d);
      if (!was && d.isOpen) { Audio.sfx('door'); this.sparkle(d.x, d.y, 0x5cf2a1); }
    }
  }

  addInteractable(def) {
    const it = { enabled: true, x: def.ob?.x, y: def.ob ? def.ob.y + 4 : 0, ...def };
    this.interactables.push(it);
    return it;
  }

  // =====================================================================
  // ACTIONS
  // =====================================================================

  /** Runs an async story function while the player is frozen. */
  async run(fn) {
    this.busy++;
    this.player.frozen = true;
    try { await fn(); } catch (e) { console.error(e); }
    this.busy = Math.max(0, this.busy - 1);
    if (!this.busy) this.player.frozen = false;
    this.inputs.flush();
    this.refreshObjective();
  }

  /** Shows text. speaker = character id from characters.json */
  say(pages, speaker = null, face) { return this.run(() => this.dialogue.say(pages, speaker, face)); }
  /** Bolt says something (if Bolt is in the party). */
  boltSay(pages, face = 'neutral') { return this.say(pages, 'bolt', face); }
  /** Runs a branching dialogue by id. */
  talkTo(id) { const d = DIALOGUES[id]; if (!d) { console.warn('missing dialogue', id); return Promise.resolve(); } return this.run(() => this.dialogue.run(d)); }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }

  /**
   * Bolt pipes up with a short line in a speech bubble above its head.
   * Non-blocking (play continues) and rate-limited so it never gets annoying.
   */
  quip(kind, delay = 0) {
    if (!this.bolt || !G.flag('boltFreed')) return;
    if (this.time.now < (this.quipUntil ?? 0)) return;
    const list = QUIPS[kind];
    if (!list?.length) return;
    this.quipUntil = this.time.now + 6000;
    this.time.delayedCall(delay, () => {
      if (!this.bolt?.active || this.sys.isPaused()) return;
      const text = list[Math.floor(Math.random() * list.length)];
      const t = txt(this, 0, 0, text, { maxWidth: 150, color: 0x0b0e2a });
      const w = t.width + 8, h = t.height + 6;
      const bg = this.add.graphics();
      bg.fillStyle(0xf2f0ff, 0.95).fillRoundedRect(0, 0, w, h, 3);
      bg.fillTriangle(w / 2 - 3, h, w / 2 + 3, h, w / 2, h + 4);
      t.setPosition(4, 2);
      const c = this.add.container(0, 0, [bg, t]).setDepth(9400);
      const follow = () => { if (this.bolt?.active) c.setPosition(Math.round(this.bolt.x - w / 2), Math.round(this.bolt.y - 22 - h)); };
      follow();
      const ev = this.time.addEvent({ delay: 16, loop: true, callback: follow });
      c.setScale(0.6); this.tweens.add({ targets: c, scale: 1, duration: 150, ease: 'Back.Out' });
      G.bus.emit('ui:blip', 880);
      this.time.delayedCall(2600, () => this.tweens.add({ targets: c, alpha: 0, duration: 250, onComplete: () => { ev.remove(); c.destroy(); } }));
    });
  }

  /** Shows a short line block from src/data/dialogue/lines.json by id. */
  line(id) {
    const l = LINES[id];
    if (!l) { console.warn('missing line', id); return Promise.resolve(); }
    return this.dialogue.say(l.text, l.speaker, l.emotion ?? 'neutral');
  }

  /** Plays a story cutscene on top of the world and waits for it to finish. */
  playCutscene(id) {
    return new Promise((resolve) => {
      this.scene.launch('Cutscene', { id, from: this.scene.key });
      this.scene.pause();
      this.events.once('resume', () => { this.inputs.flush(); resolve(); });
    });
  }

  /** Sends a named event to the room script (e.g. 'circuit:solved'). */
  async fire(name, arg) {
    this.progress();
    const h = this.script.on?.[name];
    if (h) await this.run(() => h(this, arg));
    this.refreshDoors();
    this.refreshObjective();
  }

  progress() { this.lastProgress = this.time.now; this.nudged = false; }

  refreshObjective() {
    const o = typeof this.script.objective === 'function' ? this.script.objective(this) : this.script.objective;
    if (this.hud) this.hud.setObjective(o ?? '');
    for (const ob of this.objs.values()) {
      if (ob.hiddenUntil && G.flag(ob.hiddenUntil) && ob.sprite && !ob.sprite.visible) {
        ob.sprite.setVisible(true); ob.sprite.body.enable = true; ob.hiddenUntil = null;
      }
    }
  }

  async talk(ob) {
    if (this.script.on?.[`talk:${ob.name}`]) return this.fire(`talk:${ob.name}`, ob);
    const d = ob.P('dialogue');
    if (d) await this.talkTo(d);
    this.refreshDoors();
  }

  async readThing(ob) {
    if (ob.P('event')) return this.fire(ob.P('event'), ob);
    if (ob.P('dialogue')) return this.talkTo(ob.P('dialogue'));
    await this.say(ob.P('text'), ob.P('speaker', null));
    if (ob.P('log')) G.log.add(ob.P('log'));
  }

  async takePickup(ob, it) {
    it.enabled = false;
    G.setFlag(`got_${ob.name}`);
    if (ob.P('item')) G.inventory.add(ob.P('item'));
    if (ob.P('log')) G.log.add(ob.P('log'));
    if (ob.P('xp')) G.xp.gain(ob.P('xp'), ob.P('reason', 'Discovery'));
    if (ob.P('secret')) G.state.stats_counters.secrets++;
    this.sparkle(ob.x, ob.y, 0xffe066);
    this.tweens.killTweensOf(ob.sprite);
    this.tweens.add({ targets: ob.sprite, y: ob.y - 14, alpha: 0, duration: 300, onComplete: () => ob.sprite.destroy() });
    if (ob.P('text')) await this.say(ob.P('text'), ob.P('speaker', null));
    if (ob.P('event')) await this.fire(ob.P('event'), ob);
  }

  async useO2(ob) {
    G.setOxygen(G.maxOxygen());
    G.state.checkpoint = { level: this.scene.key, room: this.roomKey, x: ob.x, y: ob.y + 14 };
    G.saves.save('auto');
    Audio.sfx('o2');
    this.sparkle(ob.x, ob.y - 4, 0x5cf2a1);
    this.hud.toast('Oxygen full · Checkpoint saved', UI.good);
    if (!G.flag('o2Tutorial')) { G.setFlag('o2Tutorial'); G.log.add('oxygen'); }
  }

  async useDoor(ob) {
    if (this.doorOpen(ob)) return this.goTo(ob.to, ob.spawn);
    if (this.script.on?.[`locked:${ob.name}`]) return this.fire(`locked:${ob.name}`, ob);
    await this.say(ob.lockedText);
  }

  async useHatch(ob) {
    const req = ob.P('requiresFlag');
    if (req && !G.flag(req)) return this.say(ob.P('lockedText', 'It\'s sealed shut.'));
    if (ob.P('event')) return this.fire(ob.P('event'), ob);
    this.goTo(ob.to, ob.spawn);
  }

  async lookPedestal(ob) {
    const tid = ob.P('trophy');
    const t = G.trophies.info(tid);
    if (G.trophies.has(tid)) await this.say(`${t.name}: ${t.desc}`);
    else await this.say(`An empty pedestal. A little plaque reads: "${t.hint}"`);
  }

  rotateMirror(ob) {
    ob.orient = ob.orient === 'a' ? 'b' : 'a';
    G.state.flags[`orient_${this.roomKey}_${ob.name}`] = ob.orient;
    if (ob.type === 'splitter') ob.sprite.setFlipX(ob.orient === 'b');
    else ob.sprite.setFrame(ob.orient === 'a' ? WP.mirror_a : WP.mirror_b);
    this.tweens.add({ targets: ob.sprite, scaleX: { from: 0.6, to: 1 }, duration: 150, ease: 'Back.Out' });
    Audio.sfx('rotate');
    this.progress();
  }

  async openPuzzle(ob) {
    const id = ob.P('puzzle');
    const solved = G.flag(`solved_${id}`);
    if (solved) return this.say(ob.P('solvedText', 'Everything here is working now.'));
    if (this.script.on?.[`before:${id}`]) { const ok = await this.script.on[`before:${id}`](this, ob); if (ok === false) return; }
    this.busy++;
    this.player.frozen = true;
    const sceneKey = { circuit: 'CircuitPuzzle', flow: 'FlowPuzzle', dials: 'DialPuzzle', stars: 'StarLock', orbit: 'OrbitPuzzle' }[PUZZLES[id]?.type] ?? 'FlowPuzzle';
    this.scene.launch(sceneKey, { id, from: this.scene.key });
    this.scene.pause();
    this.events.once('resume', (_sys, data) => {
      this.busy = Math.max(0, this.busy - 1);
      this.player.frozen = false;
      this.inputs.flush();
      if (!data?.solved && data?.failed) G.bus.emit('puzzle:fail');
      if (data?.solved) {
        G.setFlag(`solved_${id}`);
        G.state.stats_counters.puzzles++;
        Audio.jingle('solve');
        this.cameras.main.flash(200, 255, 240, 180);
        G.bus.emit('puzzle:fired', `${id}:solved`);
        this.fire(`${id}:solved`, ob);
      }
    });
  }

  /** Opens a puzzle by id from a script (resolves true if solved). */
  openPuzzleById(id) {
    return new Promise((resolve) => {
      const once = (name) => { if (name === `${id}:solved`) { off(); resolve(true); } };
      const off = () => G.bus.off('puzzle:fired', once);
      G.bus.on('puzzle:fired', once);
      this.openPuzzle({ P: (k) => (k === 'puzzle' ? id : undefined), type: 'terminal' }).then(() => {});
      this.events.once('resume', (_s, data) => { if (!data?.solved) { off(); resolve(false); } });
    });
  }

  /** Starts an encounter (calm-down puzzle). Resolves with the result. */
  startEncounter(id) {
    return new Promise((resolve) => {
      this.busy++;
      this.player.frozen = true;
      Audio.playMusic('encounter');
      this.cameras.main.fadeOut(250, 20, 24, 60); // a soft fade, not an alarm
      this.time.delayedCall(250, () => {
        this.scene.launch('Encounter', { id, from: this.scene.key });
        this.scene.pause();
        this.cameras.main.fadeIn(10);
      });
      this.events.once('resume', (_s, data) => {
        this.busy = Math.max(0, this.busy - 1);
        this.player.frozen = false;
        this.inputs.flush();
        if (this.script.music) Audio.playMusic(typeof this.script.music === 'function' ? this.script.music(this) : this.script.music);
        resolve(data ?? {});
      });
    });
  }

  /** Moves to another room (same level) with a fade, saving on the way. */
  goTo(room, spawn, sceneKey = this.scene.key) {
    if (this.leaving) return;
    this.leaving = true;
    this.player.frozen = true;
    Audio.sfx('door');
    G.state.location = { level: sceneKey, room, spawn };
    G.saves.save('auto');
    this.cameras.main.fadeOut(250, 11, 14, 42);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (sceneKey === this.scene.key) this.scene.restart({ room, spawn });
      else this.scene.start(sceneKey, { room, spawn });
    });
  }

  /** A little burst of sparkles (juice!). */
  sparkle(x, y, color = 0xffe066, n = 10) {
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(x, y, 2, 2, color).setDepth(9001);
      const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 14;
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 400 + Math.random() * 300, ease: 'Quad.Out', onComplete: () => p.destroy() });
    }
  }

  /** Small zoom + flash for discoveries. */
  discoveryZoom() {
    const cam = this.cameras.main;
    this.tweens.add({ targets: cam, zoom: 1.15, duration: 250, yoyo: true, hold: 500, ease: 'Sine.InOut' });
    Audio.jingle('discovery');
  }

  // =====================================================================
  // LIGHTING (dark rooms)
  // =====================================================================

  isDark() { return !!this.script.dark && !G.flag(`${this.roomKey}_lit`); }

  setupLighting() {
    if (!this.textures.exists('lightdot')) {
      const size = 128;
      const c = this.textures.createCanvas('lightdot', size, size);
      const ctx = c.getContext();
      const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, size, size);
      c.refresh();
    }
    this.darkRT = this.add.renderTexture(0, 0, GAME_W, GAME_H).setOrigin(0).setScrollFactor(0).setDepth(8000);
    this.lightStamp = this.make.image({ key: 'lightdot', add: false });
  }

  updateLighting() {
    const dark = this.isDark();
    this.darkRT.setVisible(dark);
    if (!dark) return;
    const cam = this.cameras.main;
    this.darkRT.clear();
    this.darkRT.fill(0x05061a, 0.9);
    const stamp = (x, y, r) => {
      this.lightStamp.setScale((r * 2) / 128);
      this.darkRT.erase(this.lightStamp, Math.round(x - cam.worldView.x), Math.round(y - cam.worldView.y));
    };
    stamp(this.player.x, this.player.y - 12, 34 + (G.flag('lumenUnlocked') ? 10 : 0));
    for (const l of this.lights) if (!l.until || l.until > this.time.now) stamp(l.x, l.y, l.r * (0.95 + 0.05 * Math.sin(this.time.now / 150)));
    for (const s of this.lumenShots) stamp(s.x, s.y, 30);
    for (const e of this.emitters) if (e.powered) stamp(e.x, e.y, 30);
    for (const seg of this.beamSegs ?? []) stamp(seg.x, seg.y, 20);
  }

  // =====================================================================
  // LUMEN (the light element)
  // =====================================================================

  aimDir() {
    if (this.time.now - this.pointerMovedAt < 3000) {
      const p = this.input.activePointer;
      const wx = p.worldX, wy = p.worldY;
      const a = Math.atan2(wy - (this.player.y - 10), wx - this.player.x);
      return { x: Math.cos(a), y: Math.sin(a) };
    }
    const d = DIRS[this.player.facing];
    return { x: d[0], y: d[1] };
  }

  /**
   * THE STAR LENS: a handheld scanner that "tunes" an object with an element.
   * Nothing is fired. The lens finds the nearest thing in front of Kai (within
   * 10 tiles, stopping at walls), draws a soft shimmering stream onto it for a
   * moment, and the element takes effect on that OBJECT. Living things are
   * never targets: only objects marked "reactive" (panels, crystals, vents,
   * crates) plus water (FROST) and dark air (LUMEN) can be tuned.
   */
  channel() {
    const el = G.activeElement();
    if (!el || this.channelCooldown > this.time.now) return;
    this.channelCooldown = this.time.now + 450;
    const d = this.aimDir();
    const sx = this.player.x + d.x * 6, sy = this.player.y - 10 + d.y * 6;
    // Trace forward in small steps to find what the lens is pointed at.
    let hit = null, water = null, ex = sx, ey = sy;
    for (let dist = 4; dist <= 10 * TILE; dist += 4) {
      const x = sx + d.x * dist, y = sy + d.y * dist;
      for (const ob of this.objs.values()) {
        if (!ob.reactive || !ob.sprite?.active) continue;
        const ox = ob.isCrate ? ob.sprite.x : ob.x, oy = ob.isCrate ? ob.sprite.y : ob.y;
        if (Math.abs(ox - x) < 12 && Math.abs(oy - y) < 12) { hit = ob; break; }
      }
      ex = x; ey = y;
      if (hit) { ex = hit.isCrate ? hit.sprite.x : hit.x; ey = hit.isCrate ? hit.sprite.y : hit.y; break; }
      const tile = this.walls.getTileAtWorldXY(x, y);
      if (tile?.index === GID.water) { water = tile; break; }
      if (tile?.collides && tile.index !== GID.void) { ex -= d.x * 6; ey -= d.y * 6; break; }
    }
    this.lensStream(el, sx, sy, ex, ey, !!(hit || water));
    Audio.sfx(el === 'FROST' ? 'frost' : el === 'PULSE' ? 'calm' : 'lumen');
    this.time.delayedCall(260, () => {
      if (hit) this.elementHit(hit, el);
      else if (water && el === 'FROST') { if (this.freezeTile(water.x, water.y)) { this.progress(); this.fire('frozeWater'); } }
      else if (el === 'LUMEN' && this.isDark()) {
        // In dark rooms LUMEN leaves a gentle floating light for 20 seconds.
        const l = { x: ex, y: ey, r: 40, until: this.time.now + 20000 };
        this.lights.push(l);
        const glow = this.add.circle(l.x, l.y, 3, 0xffe066).setDepth(8001);
        this.tweens.add({ targets: glow, alpha: 0.3, duration: 400, yoyo: true, repeat: 24, onComplete: () => glow.destroy() });
      }
    });
    this.progress();
  }

  /**
   * E on an element object does the same as aiming the Star Lens and pressing Space,
   * with the right element picked for you, because most players try E first:
   *   solar panel / light emitter / lamp → LUMEN · hot vent → FROST (makes STEAM)
   *   crystal wall → PULSE · ice wall → FROST, then PULSE once it's frosted (SHATTER)
   */
  tuneWithE(ob) {
    if (ob.on || ob.powered) return;
    const has = (el) => G.state.elements.unlocked.includes(el);
    let el = null;
    if (['solar', 'emitter', 'lamp'].includes(ob.type)) el = 'LUMEN';
    else if (ob.type === 'steamvent') el = 'FROST';
    else if (ob.type === 'crystalwall') el = 'PULSE';
    else if (ob.type === 'icewall') el = currentAura(ob, this.time.now) === 'FROST' && has('PULSE') ? 'PULSE' : 'FROST';
    if (!el) return;
    if (!has(el)) {
      const need = { LUMEN: 'light', FROST: 'something very cold', PULSE: 'a strong vibration' }[el];
      return this.boltSay(`This needs ${need}, and we cannot make that yet. Keep exploring!`);
    }
    this.lensStream(el, this.player.x, this.player.y - 10, ob.x, ob.y, true);
    Audio.sfx(el === 'FROST' ? 'frost' : el === 'PULSE' ? 'calm' : 'lumen');
    this.time.delayedCall(260, () => this.elementHit(ob, el));
    this.progress();
  }

  /** Draws the lens's shimmering stream: a soft wavy ribbon of light with drifting sparkles. */
  lensStream(el, sx, sy, ex, ey, connected) {
    const color = parseInt(ELEMENT_COLORS[el].slice(1), 16);
    const g = this.add.graphics().setDepth(9000).setBlendMode(Phaser.BlendModes.ADD);
    const len = Math.hypot(ex - sx, ey - sy) || 1;
    const nx = -(ey - sy) / len, ny = (ex - sx) / len; // perpendicular, for the wave
    const start = this.time.now;
    const draw = () => {
      const t = (this.time.now - start) / 420;
      g.clear();
      const reach = Math.min(1, t * 3); // the ribbon unrolls quickly, then glows
      const alpha = t < 0.6 ? 0.9 : Math.max(0, 0.9 - (t - 0.6) * 2.4);
      for (const [w, a] of [[5, 0.18], [2, 0.8]]) {
        g.lineStyle(w, color, a * alpha);
        g.beginPath();
        for (let i = 0; i <= 24; i++) {
          const f = (i / 24) * reach;
          const wave = Math.sin(f * 14 - this.time.now / 60) * 2.5 * Math.sin(f * Math.PI);
          const px = sx + (ex - sx) * f + nx * wave, py = sy + (ey - sy) * f + ny * wave;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.strokePath();
      }
      // A small lens glow in Kai's hand, and a soft halo on the tuned object.
      g.fillStyle(color, 0.6 * alpha).fillCircle(sx, sy, 3);
      if (connected && reach >= 1) g.lineStyle(1, color, alpha).strokeCircle(ex, ey, 6 + t * 6);
    };
    const ev = this.time.addEvent({ delay: 16, loop: true, callback: draw });
    this.time.delayedCall(420, () => { ev.remove(); g.destroy(); });
    draw();
    if (connected) this.time.delayedCall(250, () => this.sparkle(ex, ey, color, 6));
  }

  updateShots() { /* the Star Lens has no projectiles; kept so older code paths stay harmless */ }

  async elementHit(ob, el) {
    // 1) Reactions: the new element meets the object's aura.
    const aura = currentAura(ob, this.time.now);
    const r = reactionFor(el, aura);
    if (r) { ob.aura = null; return this.reaction(r.result, ob); }
    // 2) Element-specific effects.
    if (el === 'GRAVITY' && ob.isCrate) {
      // GRAVITY pulls the crate toward you along the straightest line.
      const dx = this.player.x - ob.sprite.x, dy = this.player.y - 8 - ob.sprite.y;
      const horiz = Math.abs(dx) > Math.abs(dy);
      // Like a magnet: it slides until it's right next to you or bumps into something.
      ob.sprite.pull = { vx: horiz ? Math.sign(dx) * 150 : 0, vy: horiz ? 0 : Math.sign(dy) * 150, horiz, start: this.time.now, until: this.time.now + 3000 };
      ob.sprite.setTint(0xc9a6ff);
      Audio.sfx('zap');
      return;
    }
    if (el === 'PULSE' && ob.type === 'soundswitch') return this.ringSwitch(ob);
    if (el === 'PULSE' && ob.type === 'crystalwall') return this.breakWall(ob, 0xff9ff0);
    if (el === 'FROST' && ob.type === 'icewall') { ob.aura = { el: 'FROST', until: this.time.now + auraDuration(G) }; ob.sprite.setTint(0xffffff); this.time.delayedCall(auraDuration(G), () => ob.sprite?.active && ob.sprite.setTint(0x9fe4ff)); Audio.sfx('frost'); return; }
    if (el !== 'LUMEN') {
      if (!ob.permAura) ob.aura = { el, until: this.time.now + auraDuration(G) };
      if (this.script.on?.[`element:${el}:${ob.name}`]) this.fire(`element:${el}:${ob.name}`, ob);
      return;
    }
    if (ob.lightIt) ob.lightIt.enabled = false; // lit now: hide the "Shine light" prompt
    if (ob.type === 'solar' && !ob.on) {
      ob.on = true; G.setFlag(`powered_${ob.name}`);
      ob.sprite.setFrame(WP.solar_on);
      Audio.sfx('zap');
      this.sparkle(ob.x, ob.y, 0xffe066, 16);
      this.fire(`solar:${ob.name}`, ob);
    } else if (ob.type === 'emitter' && !ob.powered) {
      ob.powered = true; G.setFlag(`powered_${ob.name}`);
      ob.sprite.setFrame(WP.emitter_on);
      Audio.sfx('zap');
      this.fire(`emitter:${ob.name}`, ob);
    } else if (ob.type === 'lamp' && !ob.on) {
      ob.on = true; G.setFlag(`powered_${ob.name}`);
      ob.sprite.setFrame(WP.lamp_on);
      this.lights.push({ x: ob.x, y: ob.y - 8, r: 70 });
      Audio.sfx('zap');
      this.fire(`lamp:${ob.name}`, ob);
    }
  }

  /** A reaction happened on an object (STEAM, PRISM, SHATTER…). */
  async reaction(result, ob) {
    const first = discoverReaction(G, result);
    this.cameras.main.shake(120, 0.004);
    const banner = txt(this, GAME_W / 2, 74, `${first ? 'REACTION DISCOVERED: ' : ''}${result}!`, { originX: 0.5, scale: first ? 2 : 1, color: 0xffd447 }).setScrollFactor(0).setDepth(9700);
    this.tweens.add({ targets: banner, alpha: 0, y: 64, delay: 900, duration: 600, onComplete: () => banner.destroy() });
    if (first) this.discoveryZoom();
    if (result === 'STEAM') {
      for (let i = 0; i < 26; i++) {
        const c = this.add.circle(ob.x + Math.random() * 30 - 15, ob.y, 3 + Math.random() * 4, 0xf2f0ff, 0.7).setDepth(ob.y + 20);
        this.tweens.add({ targets: c, y: ob.y - 30 - Math.random() * 30, x: c.x + Math.random() * 30 - 15, alpha: 0, scale: 2, duration: 1200 + Math.random() * 800, onComplete: () => c.destroy() });
      }
      Audio.sfx('zap');
    } else if (result === 'PRISM') {
      ob.powered = true;
      G.setFlag(`powered_${ob.name}`);
      Audio.sfx('lumen');
    } else if (result === 'SHATTER') {
      this.breakWall(ob, 0x9fe4ff);
    } else if (result === 'METEOR') {
      // A glowing rock launches from the vent and smashes into the far switch.
      const target = this.receivers.find((r) => r.group === 'meteor') ?? null;
      const rock = this.add.circle(ob.x, ob.y, 4, 0xff7a3d).setDepth(9000);
      const glow = this.add.circle(ob.x, ob.y, 8, 0xffb36b, 0.4).setDepth(8999);
      const tx = target ? target.x : ob.x + 200, ty = target ? target.y : ob.y;
      this.tweens.add({ targets: [rock, glow], x: tx, y: ty, duration: 700, ease: 'Quad.In', onComplete: () => {
        rock.destroy(); glow.destroy();
        this.cameras.main.shake(200, 0.008);
        this.sparkle(tx, ty, 0xff7a3d, 24);
        if (target) { target.forceLit = true; }
      } });
    }
    this.fire(`reaction:${result}:${ob.name}`, ob);
  }

  breakWall(ob, color) {
    G.setFlag(`broken_${this.roomKey}_${ob.name}`);
    Audio.sfx('fail');
    this.sparkle(ob.x, ob.y, color, 24);
    for (let i = 0; i < 6; i++) {
      const sh = this.add.rectangle(ob.x, ob.y, 3, 3, color).setDepth(ob.y + 9);
      this.tweens.add({ targets: sh, x: ob.x + Math.random() * 40 - 20, y: ob.y + Math.random() * 20 - 4, angle: 180, alpha: 0, duration: 600, onComplete: () => sh.destroy() });
    }
    ob.sprite.destroy();
    ob.reactive = false;
    for (const it of this.interactables) if (it.ob === ob) it.enabled = false; // no prompt over empty floor
    this.fire(`broken:${ob.name}`, ob);
  }

  /** Sound switches must be rung with PULSE in the right order (low, middle, high…). */
  ringSwitch(ob) {
    const group = (this.switches ?? []).filter((s) => s.group === ob.group);
    if (G.flag(`chime_${this.roomKey}_${ob.group}`)) return;
    this.chimeProgress = this.chimeProgress ?? {};
    const next = (this.chimeProgress[ob.group] ?? 0) + 1;
    Audio.sfx('blip', ob.pitch);
    this.tweens.add({ targets: ob.sprite, scale: { from: 1.3, to: 1 }, duration: 200 });
    if (ob.order === next) {
      this.chimeProgress[ob.group] = next;
      ob.sprite.setFrame(WP.receiver_on);
      if (next === group.length) {
        G.setFlag(`chime_${this.roomKey}_${ob.group}`);
        G.state.stats_counters.puzzles++;
        Audio.jingle('solve');
        this.fire(`chime:${ob.group}`);
      }
    } else {
      this.chimeProgress[ob.group] = 0;
      G.bus.emit('puzzle:fail');
      group.forEach((s) => s.sprite.setFrame(WP.receiver_off));
      Audio.sfx('fail');
      this.fire(`chimeWrong:${ob.group}`);
    }
  }

  turnPrism(ob) {
    const order = ['up', 'right', 'down', 'left'];
    ob.dir = order[(order.indexOf(ob.dir) + 1) % 4];
    G.state.flags[`orient_${this.roomKey}_${ob.name}`] = ob.dir;
    this.tweens.add({ targets: ob.sprite, angle: { from: -45, to: 0 }, duration: 150 });
    Audio.sfx('rotate');
    this.progress();
  }

  /** FROST on water: the tile becomes walkable ice (and stays that way). */
  freezeTile(tx, ty, effects = true) {
    const t = this.walls.getTileAt(tx, ty);
    if (!t || t.index !== GID.water) return false;
    this.walls.removeTileAt(tx, ty);
    this.ground.putTileAt(GID.ice, tx, ty);
    if (effects) {
      G.setFlag(`frozen_${this.roomKey}_${tx}_${ty}`);
      this.sparkle(tx * TILE + 8, ty * TILE + 8, 0x9fe4ff, 8);
    }
    return true;
  }

  /** Orra's Deep Freeze (F): freezes water and frosts objects in a 5x5 area. */
  deepFreeze() {
    if (!G.state.party.includes('orra') || this.freezeCooldown > this.time.now) return;
    this.freezeCooldown = this.time.now + 2500;
    const d = DIRS[this.player.facing];
    const cx = Math.floor(this.player.x / TILE) + d[0] * 3, cy = Math.floor((this.player.y - 3) / TILE) + d[1] * 3;
    let n = 0;
    for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (this.freezeTile(x, y)) n++;
    for (const ob of this.objs.values()) if (ob.reactive && Math.abs(ob.tx - cx) <= 2 && Math.abs(ob.ty - cy) <= 2) this.elementHit(ob, 'FROST');
    const ring = this.add.circle(cx * TILE + 8, cy * TILE + 8, 8).setStrokeStyle(2, 0x9fe4ff).setDepth(9000);
    this.tweens.add({ targets: ring, radius: 44, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
    Audio.sfx('frost');
    this.hud.toast(n ? `Orra's Deep Freeze froze ${n} tiles!` : "Orra's Deep Freeze!", 0x9fe4ff);
    this.progress();
  }

  /** SCIENCE preview: shows what reaction you'd cause before you fire. */
  updatePreview() {
    const el = G.activeElement();
    this.previewLabel = this.previewLabel ?? txt(this, 0, 0, '', { originX: 0.5, color: 0xffd447 }).setDepth(9600);
    let best = null;
    if (el && !this.busy) {
      const d = this.aimDir();
      for (const ob of this.objs.values()) {
        if (!ob.reactive || !ob.sprite?.active) continue;
        const dx = ob.x - this.player.x, dy = ob.y - (this.player.y - 10);
        const along = dx * d.x + dy * d.y, off = Math.abs(dx * d.y - dy * d.x);
        if (along > 0 && along < 8 * TILE && off < 10 && (!best || along < best.along)) best = { ob, along };
      }
    }
    const text = best && previewText(G, el, currentAura(best.ob, this.time.now));
    this.previewLabel.setVisible(!!text);
    if (text) this.previewLabel.setText(`> ${text}`).setPosition(Math.round(best.ob.x), Math.round(best.ob.y - 22));
  }

  // =====================================================================
  // LIGHT BEAMS (mirrors, splitters, receivers)
  // =====================================================================

  blockAt(tx, ty) { return this.blocks.find((b) => b.tx === tx && b.ty === ty); }

  updateBeams() {
    this.beamGfx.clear();
    this.beamSegs = [];
    const litNow = new Set();
    const LEFT_OF = { up: 'left', left: 'down', down: 'right', right: 'up' };
    const RIGHT_OF = { up: 'right', right: 'down', down: 'left', left: 'up' };
    const queue = [];
    for (const e of this.emitters.filter((x) => x.powered)) {
      if (e.isPrism) queue.push({ tx: e.tx, ty: e.ty, dir: LEFT_OF[e.dir], color: 'red' }, { tx: e.tx, ty: e.ty, dir: e.dir, color: 'green' }, { tx: e.tx, ty: e.ty, dir: RIGHT_OF[e.dir], color: 'blue' });
      else queue.push({ tx: e.tx, ty: e.ty, dir: e.dir, color: null });
    }
    const seen = new Set();
    let guard = 0;
    while (queue.length && guard++ < 40) {
      let { tx, ty, dir, color } = queue.shift();
      const sx = tx * TILE + 8, sy = ty * TILE + 8;
      let ex = sx, ey = sy;
      for (let i = 0; i < 60; i++) {
        const [dx, dy] = DIRS[dir];
        tx += dx; ty += dy;
        const key = `${tx},${ty},${dir}`;
        if (seen.has(key)) break;
        seen.add(key);
        ex = tx * TILE + 8; ey = ty * TILE + 8;
        const tile = this.walls.getTileAt(tx, ty);
        if (tile?.collides) { ex -= dx * 8; ey -= dy * 8; break; }
        const rec = this.receivers.find((r) => r.tx === tx && r.ty === ty);
        if (rec) { if (!rec.color || rec.color === color) litNow.add(rec); break; }
        const b = this.blockAt(tx, ty);
        if (b) {
          if (b.type === 'splitter') queue.push({ tx, ty, dir, color });
          const nd = REFLECT[b.orient][dir];
          queue.push({ tx, ty, dir: nd, color });
          break;
        }
        const solid = [...this.objs.values()].find((o) => o.tx === tx && o.ty === ty && o.sprite?.body?.enable && ['npc', 'sign', 'terminal', 'circuit', 'flow', 'o2', 'gate', 'solar', 'lamp', 'emitter', 'decor'].includes(o.type));
        if (solid) { ex -= dx * 8; ey -= dy * 8; break; }
        this.beamSegs.push({ x: ex, y: ey });
      }
      const flicker = 0.85 + 0.15 * Math.sin(this.time.now / 60);
      const bc = { red: [0xff6b6b, 0xffc0c0], green: [0x6bff8e, 0xc8ffd6], blue: [0x6bb5ff, 0xc8e4ff] }[color] ?? [0xffe066, 0xfff6c8];
      this.beamGfx.lineStyle(5, bc[0], 0.25 * flicker).lineBetween(sx, sy, ex, ey);
      this.beamGfx.lineStyle(2, bc[1], 0.9 * flicker).lineBetween(sx, sy, ex, ey);
    }
    for (const r of this.receivers) {
      const lit = litNow.has(r) || !!r.forceLit;
      if (lit !== r.lit) {
        r.lit = lit;
        r.sprite.setFrame(lit ? WP.receiver_on : WP.receiver_off);
        if (lit) { Audio.sfx('success'); this.sparkle(r.x, r.y, 0xffe066, 14); this.fire(`receiver:${r.name}`, r); }
      }
    }
    // A group is complete when all its receivers are lit at the same time.
    const groups = new Set(this.receivers.map((r) => r.group));
    for (const g of groups) {
      const flag = `beam_${this.roomKey}_${g}`;
      if (!G.flag(flag) && this.receivers.filter((r) => r.group === g).every((r) => r.lit)) {
        G.setFlag(flag);
        G.state.stats_counters.puzzles++;
        Audio.jingle('solve');
        this.cameras.main.flash(200, 255, 240, 180);
        G.bus.emit('beam:complete', g);
        this.fire(`beam:${g}`);
      }
    }
  }

  /** Pushable / sliding mirrors move one tile (or slide on ice) when walked into. */
  updateBlockPush(vec, dt) {
    const pushable = this.blocks.filter((b) => b.push || b.slide);
    if (!pushable.length || (!vec.x && !vec.y) || (vec.x && vec.y)) { this.pushTimer = 0; return; }
    const dir = vec.x > 0 ? 'right' : vec.x < 0 ? 'left' : vec.y > 0 ? 'down' : 'up';
    const [dx, dy] = DIRS[dir];
    const ptx = Math.floor(this.player.x / TILE), pty = Math.floor((this.player.y - 3) / TILE);
    const b = pushable.find((k) => k.tx === ptx + dx && k.ty === pty + dy && !k.moving);
    const touching = this.player.body.blocked[dir] || this.player.body.touching[dir];
    if (!b || !touching) { this.pushTimer = 0; return; }
    this.pushTimer = (this.pushTimer ?? 0) + dt;
    if (this.pushTimer < 0.18) return;
    this.pushTimer = 0;
    const free = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
      const t = this.walls.getTileAt(tx, ty); // null means plain floor (no wall here)
      if (t && t.collides) return false;
      if (this.blockAt(tx, ty)) return false;
      if (this.receivers.some((r) => r.tx === tx && r.ty === ty) || this.emitters.some((e) => e.tx === tx && e.ty === ty)) return false;
      return ![...this.objs.values()].some((o) => o.tx === tx && o.ty === ty && o.sprite?.body?.enable && o !== b && o.type !== 'trigger' && o.type !== 'exit');
    };
    let nx = b.tx, ny = b.ty, steps = 0;
    do {
      if (!free(nx + dx, ny + dy)) break;
      nx += dx; ny += dy; steps++;
    } while (b.slide && steps < 30);
    if (!steps) { Audio.sfx('push'); return; }
    b.moving = true;
    Audio.sfx('push');
    b.tx = nx; b.ty = ny;
    const x = nx * TILE + 8, y = ny * TILE + 8;
    this.tweens.add({ targets: b.sprite, x, y, duration: 120 * steps, ease: b.slide ? 'Quad.Out' : 'Linear',
      onUpdate: () => b.sprite.refreshBody?.(), onComplete: () => { b.x = x; b.y = y; b.moving = false; b.sprite.setDepth(y + 8); b.sprite.refreshBody(); this.progress(); } });
  }

  // =====================================================================
  // STAR SIGHT
  // =====================================================================

  sightStats() {
    const per = G.stats.effective('PER');
    const radiusMul = G.xp.hasPerk('eagle_eye') ? 1.25 : 1;
    return { duration: 3 + 0.7 * per, radius: (48 + 12 * per) * radiusMul, per };
  }

  setupSightOverlay() {
    this.sightRT = this.add.renderTexture(0, 0, GAME_W, GAME_H).setOrigin(0).setScrollFactor(0).setDepth(8500).setVisible(false);
    this.sightRing = this.add.circle(0, 0, 10).setStrokeStyle(1, 0xc9a6ff, 0.6).setDepth(8501).setVisible(false);
  }

  updateSight(dt) {
    const S = this.sight;
    const { duration, radius, per } = this.sightStats();
    const want = G.flag('sightUnlocked') && !this.busy && (this.inputs.isDown('sight') || this.input.activePointer.rightButtonDown());
    if (want && !S.active && S.charge >= 0.25) { S.active = true; S.t = S.charge * duration; Audio.sfx('sight'); }
    if (S.active) {
      S.t -= dt;
      S.charge = Math.max(0, S.t / duration);
      if (!want || S.t <= 0) S.active = false;
    } else {
      S.charge = Math.min(1, S.charge + dt / 4); // full recharge in 4 s
    }
    this.sightRT.setVisible(S.active);
    this.sightRing.setVisible(S.active);
    if (S.active) {
      const cam = this.cameras.main;
      this.sightRT.clear();
      this.sightRT.fill(0x1a1040, 0.62);
      this.lightStamp.setScale((radius * 2.2) / 128);
      const px = this.player.x - cam.worldView.x, py = this.player.y - 10 - cam.worldView.y;
      this.sightRT.erase(this.lightStamp, Math.round(px), Math.round(py));
      this.sightRing.setPosition(this.player.x, this.player.y - 10).setRadius(radius);
    }
    // Reveal hidden objects within range (tier needs enough PERCEPTION).
    for (const ob of [...this.hidden]) {
      const near = Phaser.Math.Distance.Between(this.player.x, this.player.y - 10, ob.x, ob.y) < radius;
      const tierOk = ob.tier <= 1 || (ob.tier === 2 && per >= 4) || (ob.tier >= 3 && per >= 7);
      if (S.active && near && tierOk) {
        this.hidden = this.hidden.filter((h) => h !== ob);
        G.setFlag(`seen_${this.roomKey}_${ob.name}`);
        ob.interactable.enabled = true;
        this.tweens.add({ targets: ob.sprite, alpha: 1, duration: 400 });
        const ring = this.add.circle(ob.x, ob.y, 4).setStrokeStyle(1, 0xffffff).setDepth(9002);
        this.tweens.add({ targets: ring, radius: 18, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
        Audio.sfx('pickup');
        this.fire(`seen:${ob.name}`, ob);
      } else if (G.xp.hasPerk('starling_friend') && near && Math.random() < 0.02) {
        this.sparkle(ob.x, ob.y, 0xc9a6ff, 2);
      }
    }
    // Star Sight also makes un-revealed secrets shimmer faintly at the edge of range.
    return S.charge;
  }

  // =====================================================================
  // STARLINGS (guide spirits)
  // =====================================================================

  updateStarlings() {
    for (const s of this.starlings ?? []) {
      if (s.done || s.flying) continue;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, s.sprite.x, s.sprite.y) > 40) continue;
      const target = this.objs.get(s.target);
      if (!target) continue;
      const tx = target.x, ty = target.y - 6;
      const d = Phaser.Math.Distance.Between(s.sprite.x, s.sprite.y, tx, ty);
      if (d < 10) {
        s.done = true;
        G.setFlag(`starling_${s.name}`);
        this.sparkle(tx, ty, 0xfff3a0, 20);
        this.tweens.add({ targets: [s.sprite, s.glow], alpha: 0, scale: 2, duration: 500 });
        this.hud.toast('The starling found something!', 0xfff3a0);
        continue;
      }
      const hop = Math.min(64, d);
      const a = Math.atan2(ty - s.sprite.y, tx - s.sprite.x);
      s.flying = true;
      Audio.sfx('blip', 1400);
      this.tweens.add({ targets: [s.sprite, s.glow], x: s.sprite.x + Math.cos(a) * hop, y: s.sprite.y + Math.sin(a) * hop, duration: 500, ease: 'Sine.InOut', onComplete: () => { s.flying = false; } });
    }
  }

  // =====================================================================
  // HINTS (3 tiers, voiced by Bolt)
  // =====================================================================

  currentHints() {
    const h = typeof this.script.hints === 'function' ? this.script.hints(this) : this.script.hints;
    return h?.length ? h : null;
  }

  async showHint() {
    const hints = this.currentHints();
    if (!hints) return this.boltSay('Hmm. Nothing here needs solving, I think! Explore, or follow the objective at the top right.', 'happy');
    const key = hints.join('|');
    if (this.hintKey !== key) { this.hintKey = key; this.hintTier = 0; this.hintShownAt = 0; }
    // Hints are free and instant: each press of H gives the next level (nudge → clue → big hint).
    let tier = this.hintTier;
    if (this.hintShownAt && tier < hints.length - 1) tier++;
    // Overclock: one free near-solution hint per level.
    if (G.xp.hasPerk('overclock') && G.state.perkUses.overclock !== G.state.level && tier < hints.length - 1) {
      tier = hints.length - 1;
      G.state.perkUses.overclock = G.state.level;
      this.hud.toast('Overclock: full hint!', 0xffd447);
    }
    this.hintTier = tier;
    this.hintShownAt = this.time.now;
    G.state.stats_counters.hintsUsed++;
    Audio.sfx('hint');
    const label = ['Little nudge:', 'Clue:', 'Big hint:'][tier];
    let more = '';
    if (tier < hints.length - 1) more = ' (Press H again for a bigger hint.)';
    await this.boltSay(`${label} ${hints[tier]}${more}`, tier === 2 ? 'happy' : 'neutral');
  }

  // =====================================================================
  // OXYGEN
  // =====================================================================

  updateOxygen(dt) {
    const drain = typeof this.script.o2drain === 'function' ? this.script.o2drain(this) : this.script.o2drain ?? 0;
    if (drain > 0 && !this.busy) {
      const mul = Settings.get('storyMode') ? 0.5 : 1;
      G.setOxygen(G.state.oxygen - drain * mul * dt);
      if (G.state.oxygen <= 0 && !this.fainting) this.faint();
    }
    return drain > 0 || G.state.oxygen < G.maxOxygen();
  }

  /** Out of oxygen: Bolt brings Kai back to the last checkpoint. No game over. */
  faint() {
    this.fainting = true;
    this.player.frozen = true;
    this.cameras.main.fadeOut(600, 5, 6, 26);
    this.cameras.main.once('camerafadeoutcomplete', async () => {
      G.setOxygen(G.maxOxygen());
      const cp = G.state.checkpoint;
      G.setFlag('fainted', (G.flag('fainted') ?? 0) + 1);
      if (cp && cp.level === this.scene.key) this.scene.restart({ room: cp.room, point: { x: cp.x, y: cp.y } });
      else this.scene.restart({ room: this.roomKey, spawn: this.spawnName });
      G.setFlag('justFainted');
    });
  }

  // =====================================================================
  // DEBUG (development builds only)
  // =====================================================================

  setupDebug() {
    this.physics.world.drawDebug = false;
    this.physics.world.debugGraphic?.clear();
    this.fpsText = txt(this, 4, GAME_H - 34, '', { color: UI.good }).setScrollFactor(0).setDepth(20000).setVisible(false);
    const kb = this.input.keyboard;
    kb.on('keydown-F9', () => {
      const on = !this.physics.world.drawDebug;
      this.physics.world.drawDebug = on;
      if (!on) this.physics.world.debugGraphic.clear();
      this.fpsText.setVisible(on);
    });
    kb.on('keydown-F7', () => G.xp.gain(100, 'debug'));
    kb.on('keydown-F6', () => { G.checks.force = G.checks.force === 'pass' ? 'fail' : G.checks.force === 'fail' ? null : 'pass'; this.hud.toast(`Checks forced: ${G.checks.force ?? 'off'}`); });
    kb.on('keydown-F8', () => this.scene.launch('DebugMenu', { from: this.scene.key }) && this.scene.pause());
  }

  // =====================================================================
  // MAIN LOOP
  // =====================================================================

  /**
   * The usable thing Kai is facing. Two ways to count as "facing it":
   *  1. it's near the point just in front of Kai, or
   *  2. it's very close AND in the direction Kai faces (covers bumping right
   *     up against something, which happens a lot in low gravity).
   */
  /**
   * What E would use right now. Forgiving on purpose, so it works while running:
   *   - anything within ~2 tiles of Kai counts, whichever way Kai faces
   *     (objects in front get priority when two are close);
   *   - the last target stays selected for a moment after you pass it, so a
   *     slightly late E press still works.
   */
  findInteractable() {
    const cx = this.player.x, cy = this.player.y - 6;
    const [fx, fy] = DIRS[this.player.facing];
    let best = null, bestS = Infinity;
    for (const it of this.interactables) {
      if (!it.enabled) continue;
      if (it.ob?.sprite && it.ob.sprite.visible === false) continue;
      const dx = it.x - cx, dy = it.y - cy, d = Math.hypot(dx, dy);
      const front = d ? (dx * fx + dy * fy) / d : 1; // 1 = straight ahead, -1 = behind
      if (d > (front > 0.3 ? INTERACT_FRONT : INTERACT_AROUND)) continue;
      const score = d - front * 8;
      if (score < bestS) { best = it; bestS = score; }
    }
    const now = this.time.now;
    if (best) { this.lastTarget = best; this.lastTargetAt = now; return best; }
    const last = this.lastTarget;
    if (last?.enabled && now - this.lastTargetAt < INTERACT_GRACE && Math.hypot(last.x - cx, last.y - cy) < INTERACT_FRONT + 10) return last;
    return null;
  }

  updateCrates(vec) {
    const pushSpeed = 40 + 8 * G.stats.effective('ENG');
    const pb = this.player.body;
    for (const c of this.crates.getChildren()) {
      const cb = c.body;
      const overlapY = pb.bottom > cb.top + 2 && pb.top < cb.bottom - 2;
      const overlapX = pb.right > cb.left + 2 && pb.left < cb.right - 2;
      let vx = 0, vy = 0;
      if (vec.x > 0 && !vec.y && overlapY && Math.abs(pb.right - cb.left) < 2) vx = pushSpeed;
      if (vec.x < 0 && !vec.y && overlapY && Math.abs(pb.left - cb.right) < 2) vx = -pushSpeed;
      if (vec.y > 0 && !vec.x && overlapX && Math.abs(pb.bottom - cb.top) < 2) vy = pushSpeed;
      if (vec.y < 0 && !vec.x && overlapX && Math.abs(pb.top - cb.bottom) < 2) vy = -pushSpeed;
      if (c.pull) {
        const near = c.pull.horiz ? Math.abs(c.x - this.player.x) < 20 : Math.abs(c.y - (this.player.y - 6)) < 20;
        const stuck = this.time.now - c.pull.start > 150 && Math.hypot(c.body.velocity.x, c.body.velocity.y) < 5;
        if (this.time.now > c.pull.until || near || stuck) { c.pull = null; c.clearTint(); Audio.sfx('push'); }
        else { c.setVelocity(c.pull.vx, c.pull.vy); c.setDepth(c.y + 8); continue; }
      }
      c.setVelocity(vx, vy);
      c.setDepth(c.y + 8);
    }
    // Pressure plates: pressed while any crate sits on them.
    for (const p of this.plates) {
      const on = this.crates.getChildren().some((c) => Math.abs(c.x - p.x) < 9 && Math.abs(c.y - p.y) < 9);
      if (on !== p.pressed) {
        p.pressed = on;
        p.sprite.setTint(on ? 0x5cf2a1 : 0x9b6bff);
        Audio.sfx(on ? 'success' : 'back');
        if (on) G.setFlag(`plate_${this.roomKey}_${p.name}`);
        this.fire(`plate:${p.name}`, on);
      }
    }
  }

  checkExits() {
    if (this.leaving || this.busy || this.time.now - this.startedAt < 500) return;
    const px = this.player.x, py = this.player.y;
    for (const e of this.exits) {
      if (px > e.o.x && px < e.o.x + TILE && py > e.o.y && py < e.o.y + TILE + 2) return this.goTo(e.to, e.spawn);
    }
    for (const d of this.doors ?? []) {
      if (d.isOpen && Math.abs(px - d.x) < 7 && py < (d.ty + 1) * TILE + 3) return this.goTo(d.to, d.spawn);
    }
    for (const t of this.triggers ?? []) {
      if (px > t.rx && px < t.rx + t.w && py > t.ry && py < t.ry + t.h) {
        if (t.once) { G.setFlag(`trig_${this.roomKey}_${t.name}`); this.triggers = this.triggers.filter((x) => x !== t); }
        this.fire(t.event, t);
        return;
      }
    }
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    G.state.playTimeMs += delta;
    this.dialogue.update(dt);

    const o2Visible = this.updateOxygen(dt);
    const sightFrac = this.updateSight(dt);
    this.updateShots(dt);
    this.updateBeams();
    this.updateLighting();
    this.updateStarlings();
    this.hud.update(o2Visible, sightFrac);
    this.script.update?.(this, dt);

    if (this.dialogue.isOpen || this.busy) {
      this.player.move({ x: 0, y: 0 });
      this.prompt.show(null);
      return;
    }

    // Level-up screen appears as soon as nothing else is happening.
    if (G.state.perkChoicesPending > 0) {
      this.busy++;
      this.scene.launch('LevelUp', { from: this.scene.key });
      this.scene.pause();
      this.events.once('resume', () => { this.busy = Math.max(0, this.busy - 1); this.inputs.flush(); });
      return;
    }

    const vec = this.inputs.moveVector();
    this.player.move(vec, dt);
    this.updateCrates(vec);
    this.updateBlockPush(vec, dt);
    if (this.companion) {
      const k = 1 - Math.pow(0.9, delta / 16.67);
      this.companion.x += (this.player.x + (this.player.facing === 'left' ? 18 : -18) - this.companion.x) * k;
      this.companion.y += (this.player.y + 4 - this.companion.y) * k;
      this.companion.setDepth(this.companion.y);
    }

    const it = this.findInteractable();
    this.prompt.show(it, it?.label);
    if (it && this.inputs.justDown('interact')) it.use();
    if ((this.inputs.justDown('element') || (this.input.activePointer.leftButtonDown() && !this.wasDown)) && G.activeElement()) this.channel();
    this.wasDown = this.input.activePointer.leftButtonDown();
    if (this.inputs.justDown('nextElement')) G.cycleElement(1);
    if (this.inputs.justDown('prevElement')) G.cycleElement(-1);
    if (this.inputs.justDown('hint')) this.showHint();
    if (this.inputs.justDown('ability')) this.deepFreeze();
    this.updatePreview();
    if (this.inputs.justDown('menu')) { this.scene.launch('CommPad', { from: this.scene.key }); this.scene.pause(); }
    if (this.inputs.justDown('pause')) { this.scene.launch('Pause', { from: this.scene.key }); this.scene.pause(); }

    // Gentle auto-nudge after 90 s with no progress.
    if (Settings.get('autoHint') && !this.nudged && this.currentHints() && time - this.lastProgress > 90000) {
      this.nudged = true;
      this.hud.toast('Bolt: Psst! Press H if you want a hint!', 0x3ee6f0);
    }

    this.checkExits();
    if (DEBUG && this.fpsText?.visible) this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} FPS  ${this.roomKey} ${Math.round(this.player.x)},${Math.round(this.player.y)}`);
  }
}
