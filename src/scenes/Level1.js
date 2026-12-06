/**
 * Level1.js — "HAVEN RING: FIRST LIGHT".
 *
 * Step a scope: the Docking Bay room. It teaches movement, interaction and
 * pushing through play (no tutorial text walls), and Kai frees Bolt.
 *
 * How a room is built:
 *   1. Load the Tiled map: "ground" and "walls" tile layers, plus an "objects" layer.
 *   2. Each object's `type` (spawn, crate, terminal, door…) creates the matching
 *      game object. Adding a crate to a room means editing the map, not this code.
 *   3. Anything usable registers an INTERACTABLE: a position, a label for the
 *      "[E] label" prompt, and a function to run.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { PROP_FRAME } from '../art/characters.js';
import { makeKaiTexture } from '../art/ArtFactory.js';
import { InputSystem } from '../systems/InputSystem.js';
import { Player } from '../entities/Player.js';
import { Bolt } from '../entities/Bolt.js';
import { MessageBox } from '../ui/MessageBox.js';
import { InteractPrompt } from '../ui/InteractPrompt.js';
import { Hud } from '../ui/Hud.js';
import { txt } from '../ui/text.js';
import { DEBUG, TILE, GAME_W, GAME_H } from '../config.js';

/** How close (px) the point in front of Kai must be to an object to use it. */
const REACH = 14;

/** Reads a Tiled custom property from an object. */
const prop = (obj, name, fallback) => obj.properties?.find((p) => p.name === name)?.value ?? fallback;

export class Level1 extends Phaser.Scene {
  constructor() { super('Level1'); }

  create() {
    this.state = this.registry.get('state');
    this.inputs = new InputSystem(this);
    this.cameras.main.setBackgroundColor(UI.bg);
    makeKaiTexture(this, this.state.player.suit, this.state.player.visor);

    this.buildRoom('docking_bay');

    this.msg = new MessageBox(this, this.inputs);
    this.prompt = new InteractPrompt(this, this.inputs);
    this.hud = new Hud(this);
    this.hud.roomBanner(this.mapTitle);
    this.hud.setObjective('Look around the Docking Bay');

    if (DEBUG) this.setupDebug();
    this.cameras.main.fadeIn(500, 11, 14, 42);
  }

  /** Builds a room from a Tiled map key. */
  buildRoom(key) {
    const map = this.make.tilemap({ key });
    this.mapTitle = map.properties?.find?.((p) => p.name === 'title')?.value ?? key;
    const tiles = map.addTilesetImage('station', 'tiles');
    map.createLayer('ground', tiles, 0, 0).setDepth(-10);
    this.walls = map.createLayer('walls', tiles, 0, 0).setDepth(-5);
    this.walls.setCollisionByProperty({ collides: true });
    this.doorTiles = []; // door tiles get swapped open/closed later

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    // If a room is smaller than the screen, grow the camera bounds equally on both
    // sides so the room sits in the middle instead of stuck in a corner.
    const bw = Math.max(map.widthInPixels, GAME_W), bh = Math.max(map.heightInPixels, GAME_H);
    this.cameras.main.setBounds(-Math.floor((bw - map.widthInPixels) / 2), -Math.floor((bh - map.heightInPixels) / 2), bw, bh);
    this.cameras.main.setRoundPixels(true);

    this.crates = this.physics.add.group();
    this.solids = this.physics.add.staticGroup();
    this.interactables = [];

    let spawn = { x: 64, y: 64 };
    for (const o of map.getObjectLayer('objects').objects) {
      const cx = o.x + TILE / 2, cy = o.y + TILE / 2;
      switch (o.type) {
        case 'spawn': spawn = { x: cx, y: o.y + TILE - 2 }; break;
        case 'crate': this.addCrate(cx, cy); break;
        case 'terminal': this.addTerminal(o, cx, cy); break;
        case 'fallen_panel': this.addBoltPanel(o, cx, cy); break;
        case 'door': this.addDoor(o, cx, cy); break;
        default: console.warn(`Unknown object type "${o.type}" in ${key}`);
      }
    }

    this.player = new Player(this, spawn.x, spawn.y, this.state.stats);
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.collider(this.player, this.crates);
    this.physics.add.collider(this.crates, this.walls);
    this.physics.add.collider(this.crates, this.crates);
    this.physics.add.collider(this.crates, this.solids);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 12);
  }

  // ---------- Object builders ----------

  /**
   * Crates are pushed in straight lines. Push speed uses ENGINEERING (GDD §7.2):
   *   push speed = 40 + 8 × ENG  pixels per second.
   * `pushable = false` means Arcade physics won't shove the crate on contact; our
   * own code in updateCrates() decides when and how fast it moves instead.
   */
  addCrate(x, y) {
    const c = this.crates.create(x, y, 'props', PROP_FRAME.crate);
    c.body.setSize(14, 12).setOffset(1, 3);
    c.setPushable(false);
    c.setDepth(y + 8);
  }

  addTerminal(o, x, y) {
    const t = this.solids.create(x, y, 'props', PROP_FRAME.terminal);
    t.body.setSize(14, 8).setOffset(1, 8);
    t.refreshBody();
    t.setDepth(y + 8);
    const text = prop(o, 'text', '...');
    this.addInteractable({ x, y: y + 6, label: prop(o, 'label', 'Use'), use: () => this.say(text) });
  }

  /** Bolt is stuck under a fallen panel at the start of the game. */
  addBoltPanel(o, x, y) {
    this.bolt = new Bolt(this, x - 2, y + 4);
    this.bolt.setVisible(false);
    this.bolt.shadow.setVisible(false);
    const eye = this.add.rectangle(x - 3, y + 3, 2, 1, 0x3ee6f0).setDepth(y + 7); // peeking eye
    this.tweens.add({ targets: eye, alpha: 0, duration: 120, yoyo: true, repeat: -1, repeatDelay: 1800 });
    const panel = this.add.sprite(x, y, 'props', PROP_FRAME.fallen_panel).setDepth(y + 8);
    const it = this.addInteractable({
      x, y: y + 4, label: prop(o, 'label', 'Lift'),
      use: async () => {
        it.enabled = false;
        await this.say("There's something wiggling under this panel...");
        this.player.frozen = true;
        this.cameras.main.shake(150, 0.004);
        this.tweens.add({ targets: panel, x: x + 18, y: y - 4, angle: 25, alpha: 0, duration: 450, ease: 'Quad.Out' });
        eye.destroy();
        this.bolt.setVisible(true);
        this.bolt.shadow.setVisible(true);
        this.tweens.add({ targets: this.bolt, scaleX: { from: 1.4, to: 1 }, scaleY: { from: 0.6, to: 1 }, duration: 350, ease: 'Back.Out' });
        await this.wait(500);
        await this.say([
          'OH! Light! Air! A face!',
          "Thank you, Cadet ${name}! I am BOLT, station maintenance unit 7. I was fixing that panel when it decided to fix ME.",
          'The whole station lost power. I think the Star Core is... broken? That is very bad. Like a toaster with no bread, but for a space station.',
          'I will come with you! I am small, but I am excellent at noticing things.',
        ], 'BOLT');
        this.state.flags.boltFreed = true;
        this.bolt.follow(this.player);
        this.player.frozen = false;
        this.hud.setObjective('Find a way into Engineering');
      },
    });
  }

  addDoor(o, x, y) {
    const locked = prop(o, 'lockedText', 'Locked.');
    this.addInteractable({
      x, y: y + 10, label: prop(o, 'label', 'Open'),
      use: async () => {
        await this.say(locked);
        if (this.state.flags.boltFreed) await this.say('No power means no doors. Do not worry! I know a shortcut through Engineering... once we fix it.', 'BOLT');
        else this.hud.setObjective('Look around the Docking Bay');
      },
    });
  }

  addInteractable(def) {
    const it = { enabled: true, ...def };
    this.interactables.push(it);
    return it;
  }

  // ---------- Helpers ----------

  /** Shows text and resolves when closed. Replaces ${name} with the player's name. */
  async say(pages, speaker) {
    this.player.frozen = true;
    const fill = (s) => s.replaceAll('${name}', this.state.player.name);
    const list = (Array.isArray(pages) ? pages : String(pages).split('|')).map(fill);
    await this.msg.show(list, speaker);
    this.player.frozen = false;
    this.inputs.flush();
  }

  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }

  /** Finds the nearest usable thing in front of Kai. */
  findInteractable() {
    const p = this.player.facingPoint();
    let best = null, bestD = REACH;
    for (const it of this.interactables) {
      if (!it.enabled) continue;
      const d = Phaser.Math.Distance.Between(p.x, p.y, it.x, it.y);
      if (d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  /**
   * Moves crates Kai is pushing. A crate moves when Kai holds a direction and the
   * crate is right in front of Kai's feet in that direction. Kai can push one crate;
   * if it hits a wall or another crate, it stops (physics colliders handle that).
   */
  updateCrates(vec) {
    const pushSpeed = 40 + 8 * this.state.stats.ENG;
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
      c.setVelocity(vx, vy); // exactly the push speed while pushed, stopped otherwise
      c.setDepth(c.y + 8);
    }
  }

  // ---------- Debug (development builds only) ----------

  setupDebug() {
    this.physics.world.drawDebug = false;
    this.physics.world.debugGraphic?.clear();
    this.fps = txt(this, 4, 4, '', { color: UI.good }).setScrollFactor(0).setDepth(20000).setVisible(false);
    this.input.keyboard.on('keydown-F9', () => {
      const on = !this.physics.world.drawDebug;
      this.physics.world.drawDebug = on;
      if (!on) this.physics.world.debugGraphic.clear();
      this.fps.setVisible(on);
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.msg.update(dt);
    if (this.msg.isOpen) { this.player.move({ x: 0, y: 0 }); this.prompt.show(null); return; }

    const vec = this.inputs.moveVector();
    this.player.move(vec);
    this.updateCrates(vec);

    const it = this.player.frozen ? null : this.findInteractable();
    this.prompt.show(it, it?.label);
    if (it && this.inputs.justDown('interact')) it.use();

    if (this.inputs.justDown('pause')) this.scene.start('Title');
    if (DEBUG && this.fps?.visible) this.fps.setText(`${Math.round(this.game.loop.actualFps)} FPS`);
  }
}
