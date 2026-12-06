/**
 * Level3.js — "THE MAW'S EDGE" (prototype): GRAVITY, METEOR, the escape-orbit
 * StarMap puzzle, the all-elements Heart puzzle, and Murmur.
 */
import { World } from './World.js';
import { LEVEL3_ROOMS } from '../levels/level3.js';

export class Level3 extends World {
  constructor() { super('Level3', LEVEL3_ROOMS, 'maw_hangar'); }
}
