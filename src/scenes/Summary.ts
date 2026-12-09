/**
 * Summary.ts — the end-of-slice summary: time, XP, glyphs, trust, choices, and
 * what the player missed (to invite a replay).
 */
import Phaser from 'phaser';
import { COLORS, GAME_H, GAME_W } from '../config';
import { EVIDENCE, PAGES } from '../content';
import { START_CLOCK_HOURS } from '../core/state';
import { startedAt, store } from '../game';
import { Input } from '../input';
import { knownMeanings } from '../systems/lexicon';
import { PROTOCOLS } from './LevelUp';
import { panel, txt } from '../ui/text';

export class Summary extends Phaser.Scene {
  private keys!: Input;

  constructor() {
    super('Summary');
  }

  create(): void {
    this.keys = new Input(this);
    this.keys.reset();
    const s = store.state;
    this.cameras.main.setBackgroundColor(COLORS.bg);
    panel(this, 20, 14, GAME_W - 40, GAME_H - 28);
    txt(this, GAME_W / 2, 22, 'VERTICAL SLICE COMPLETE', { scale: 2, originX: 0.5, color: COLORS.amber });

    const seconds = Math.round((performance.now() - startedAt) / 1000);
    const glyphs = Object.values(knownMeanings(PAGES, s.lexicon.confirmedPages));
    const outcome = s.flags.replyApproved ? 'The Commander keeps the dish on' : 'The dish goes offline; Dr. Sato keeps a lab receiver running';
    const rows: [string, string][] = [
      ['Time played', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`],
      ['Level and XP', `Level ${s.level}, ${s.xp} XP`],
      ['Protocol', s.protocols.map((p) => PROTOCOLS[p]?.name ?? p).join(', ') || 'none'],
      ['Glyphs learned', glyphs.length ? glyphs.join(', ') : 'none'],
      ['Evidence cards', `${s.evidence.length} of ${EVIDENCE.length}`],
      ['Commander trust', `40 -> ${s.trust.commander}`],
      ['The debate', outcome],
      ['Mission clock', `${s.clockHours} of ${START_CLOCK_HOURS} hours left`],
    ];
    rows.forEach(([k, v], i) => {
      txt(this, 40, 52 + i * 15, k, { color: COLORS.dim });
      txt(this, 150, 52 + i * 15, v, { maxWidth: 290 });
    });

    const missed: string[] = [];
    if (!s.lexicon.confirmedPages.includes('p2_primes')) missed.push('the second Lexicon page (and its evidence)');
    if (!s.flags.gridUsedJumper) missed.push('the TECH jumper route through the power grid');
    if (s.flags.check_d1_empathy === undefined) missed.push('the EMPATHY route in the debate');
    txt(this, 40, 180, missed.length ? `You missed: ${missed.join('; ')}.` : 'You found everything in this slice.', { color: COLORS.violet, maxWidth: 400 });
    txt(this, GAME_W / 2, GAME_H - 30, 'E: back to the title screen', { originX: 0.5, color: COLORS.dim });
  }

  override update(): void {
    if (this.keys.just('confirm')) this.scene.start('Title');
  }
}
