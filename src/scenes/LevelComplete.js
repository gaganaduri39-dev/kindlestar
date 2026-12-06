/**
 * LevelComplete.js — the end-of-level summary and the transition to the next level.
 * Shows what the player achieved, then launches the shuttle to the next sector.
 */
import Phaser from 'phaser';
import { UI } from '../art/palette.js';
import { txt } from '../ui/text.js';
import { keyIcon } from '../ui/Prompts.js';
import { InputSystem } from '../systems/InputSystem.js';
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { makeStarfield } from './Title.js';
import { GAME_W, GAME_H } from '../config.js';

const LEVELS = {
  1: { title: 'HAVEN RING: FIRST LIGHT', next: { scene: 'Level2', room: 'nebula_landing', name: 'CRYSTAL NEBULA' } },
  2: { title: 'CRYSTAL NEBULA', mainDone: true, next: { scene: 'Level3', room: 'maw_hangar', name: "BONUS CHAPTER: THE MAW'S EDGE" } },
};

const WAYS = { calm: 'calmed with kindness', scanner: 'promised to find its scanner', hack: 'reprogrammed it', disco: 'started a space disco', readings: 'showed the power readings', laugh: 'made it laugh' };

export class LevelComplete extends Phaser.Scene {
  constructor() { super('LevelComplete'); }
  init(data) { this.level = data.level ?? 1; }

  create() {
    this.inputs = new InputSystem(this);
    this.ready = false; this.launching = false; // scenes are reused: reset per-run state
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 120);
    Audio.playMusic('title');
    const L = LEVELS[this.level];
    const c = G.state.stats_counters;
    txt(this, GAME_W / 2, 14, `LEVEL ${this.level} COMPLETE`, { originX: 0.5, scale: 2, color: UI.accent });
    txt(this, GAME_W / 2, 40, L.title, { originX: 0.5, color: UI.dim });
    const rows = [
      ['Level reached', `${G.state.level}`],
      ['Total XP', `${G.state.xp}`],
      ['Puzzles solved', `${c.puzzles}`],
      ['Secrets found', `${c.secrets}`],
      ['Encounters calmed', `${c.encounters}`],
      ['Trophies', `${G.state.trophies.length}`],
      ['Data Log entries', `${G.state.log.length} / ${G.log.total()}`],
      ['Hints used', `${c.hintsUsed}`],
    ];
    if (this.level === 1) {
      rows.push(['Tally\'s gate', WAYS[G.flag('tallyWay')] ?? '—']);
      rows.push(['Your answer to Orra', { together: 'Help them fix it, together', understand: 'Find out why they were lonely', protect: 'Make sure it never happens again', invite: 'Invite them to stay' }[G.flag('orraFinal')] ?? '—']);
    }
    rows.forEach(([k, v], i) => {
      this.time.delayedCall(250 + i * 160, () => {
        txt(this, 110, 64 + i * 14, k, { color: UI.dim });
        const t = txt(this, 370, 64 + i * 14, v, { originX: 1, color: UI.text });
        this.tweens.add({ targets: t, scale: { from: 1.6, to: 1 }, duration: 200 });
        Audio.sfx('blip', 900);
      });
    });
    this.time.delayedCall(300 + rows.length * 160, () => {
      this.ready = true;
      if (L.mainDone) {
        G.setFlag('mainComplete');
        txt(this, GAME_W / 2, 22, 'MAIN MISSION COMPLETE!', { originX: 0.5, color: UI.good }).setDepth(5);
      }
      txt(this, GAME_W / 2, GAME_H - 34, `Next: ${L.next.name}`, { originX: 0.5, color: UI.good });
      keyIcon(this, GAME_W / 2 - 40, GAME_H - 20, 'E');
      txt(this, GAME_W / 2 - 22, GAME_H - 17, L.mainDone ? 'Play bonus   Esc: title' : 'Launch shuttle', { color: UI.text });
    });
    G.saves.save('auto');
  }

  launch() {
    if (this.launching) return;
    this.launching = true;
    const L = LEVELS[this.level];
    // Shuttle launch animation: a little ship streaks across the stars.
    const ship = this.add.container(-40, GAME_H / 2);
    const g = this.add.graphics();
    g.fillStyle(0xf2f0ff, 1).fillTriangle(0, -8, 30, 0, 0, 8);
    g.fillStyle(0x3ee6f0, 1).fillRect(10, -2, 6, 4);
    g.fillStyle(0xffb36b, 1).fillTriangle(0, -5, -12, 0, 0, 5);
    ship.add(g);
    Audio.sfx('door');
    this.cameras.main.shake(800, 0.004);
    this.tweens.add({ targets: ship, x: GAME_W + 60, duration: 1400, ease: 'Cubic.In' });
    for (let i = 0; i < 30; i++) {
      const s = this.add.rectangle(GAME_W + Math.random() * 100, Math.random() * GAME_H, 12, 1, 0xffffff, 0.7);
      this.tweens.add({ targets: s, x: -40, duration: 300 + Math.random() * 400, delay: 600 + Math.random() * 400 });
    }
    this.time.delayedCall(1500, () => {
      this.cameras.main.fadeOut(500, 11, 14, 42);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        G.state.location = { level: L.next.scene, room: L.next.room, spawn: 'default' };
        G.saves.save('auto');
        this.scene.start('LevelTitle', { level: L.mainDone ? 'BONUS' : this.level + 1, name: L.next.name.replace('BONUS CHAPTER: ', ''), next: L.next });
      });
    });
  }

  update() {
    if (this.ready && (this.inputs.justDown('interact') || this.inputs.justDown('element'))) this.launch();
    if (this.ready && LEVELS[this.level].mainDone && this.inputs.justDown('pause')) { G.saves.save('auto'); this.scene.start('Title'); }
  }
}

/** A short title card ("LEVEL 2: CRYSTAL NEBULA") between levels. */
export class LevelTitle extends Phaser.Scene {
  constructor() { super('LevelTitle'); }
  init(d) { this.d = d; }
  create() {
    this.cameras.main.setBackgroundColor(UI.bg);
    makeStarfield(this, 100);
    const a = txt(this, GAME_W / 2, 100, this.d.level === 'BONUS' ? 'BONUS CHAPTER' : `LEVEL ${this.d.level}`, { originX: 0.5, color: UI.dim }).setAlpha(0);
    const b = txt(this, GAME_W / 2, 116, this.d.name, { originX: 0.5, scale: 3, color: UI.accent }).setAlpha(0);
    this.tweens.add({ targets: [a, b], alpha: 1, duration: 600 });
    this.time.delayedCall(2200, () => {
      this.cameras.main.fadeOut(400, 11, 14, 42);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(this.d.next.scene, { room: this.d.next.room, spawn: 'default' }));
    });
  }
}
