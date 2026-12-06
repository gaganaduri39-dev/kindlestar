/**
 * Level2.js — "CRYSTAL NEBULA". The World engine with Level 2's rooms
 * (src/levels/level2.js): low gravity, PULSE, STEAM, PRISM, SHATTER, and
 * Professor Quill's Riddle Archive.
 */
import { World } from './World.js';
import { LEVEL2_ROOMS } from '../levels/level2.js';

export class Level2 extends World {
  constructor() { super('Level2', LEVEL2_ROOMS, 'nebula_landing'); }
}
