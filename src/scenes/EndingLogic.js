/** EndingLogic.js — the trust score that picks the ending (pure, unit-tested). See Ending.js. */
/** Works out the trust score and its parts (pure, unit-tested). */
export function trustScore(state) {
  const f = state.flags;
  const rel = state.relationships ?? {};
  const bonds = ['orra', 'quill', 'vexo', 'bolt'].reduce((a, k) => a + (rel[k] ?? 40), 0);
  const parts = [
    ['Kindness', state.kindness],
    ['Bonds with your crew', Math.round(bonds / 50)],
    ['How you greeted Murmur', Number(f.mTrust ?? 0)],
    ['What you offered Murmur', { invite: 3, together: 2, light: 2, ask: 0 }[f.mOffer] ?? 0],
    ["Your answer to Orra", { invite: 2, together: 2, understand: 2, protect: 0 }[f.orraFinal] ?? 0],
    ['The Song Crystal', { chimelings: 1, both: 2, quill: 0 }[f.songChoice] ?? 0],
    ["Vexo's constellation", f.allStarsLit ? 1 : 0],
  ];
  const total = parts.reduce((a, [, v]) => a + v, 0);
  const ending = total >= 16 ? 'neighbor' : total >= 9 ? 'promise' : 'thaw';
  return { total, parts, ending };
}

