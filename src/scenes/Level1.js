/**
 * Level1.js — "HAVEN RING: FIRST LIGHT".
 * All the gameplay comes from the World engine; this file just names the
 * level, its rooms (src/levels/level1.js), and the room it starts in.
 */
import { World } from './World.js';
import { LEVEL1_ROOMS } from '../levels/level1.js';

export class Level1 extends World {
  constructor() { super('Level1', LEVEL1_ROOMS, 'docking_bay'); }
}
