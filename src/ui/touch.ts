/**
 * touch.ts — on-screen buttons for phones and tablets.
 *
 * WHAT: on a touch screen, a direction pad appears in the bottom-left corner and
 * the action buttons in the bottom-right: OK (E or Enter), the Space action, a
 * hint, the Lexicon and pause. They only appear when the device has a touch
 * screen, so nothing changes for keyboard players.
 * HOW: each button sends the same key presses the keyboard would, so every
 * screen in the game (station, puzzles, menus, dialogue) works with them without
 * any change of its own. The rules ask for a game that plays on any computer or
 * device; this is how a tablet can.
 */

/** Key codes the game listens for. */
const KEYS = {
  up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  // OK sends Enter, not E: Enter also finishes typing a name, where an E would be typed as a letter.
  ok: { key: 'Enter', code: 'Enter', keyCode: 13 },
  space: { key: ' ', code: 'Space', keyCode: 32 },
  hint: { key: 'h', code: 'KeyH', keyCode: 72 },
  book: { key: 'Tab', code: 'Tab', keyCode: 9 },
  pause: { key: 'Escape', code: 'Escape', keyCode: 27 },
} as const;
type Key = keyof typeof KEYS;

function send(type: 'keydown' | 'keyup', k: Key): void {
  const { key, code, keyCode } = KEYS[k];
  const event = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
  // Browsers ignore keyCode in the constructor; the game reads it, so set it by hand.
  Object.defineProperty(event, 'keyCode', { get: () => keyCode });
  Object.defineProperty(event, 'which', { get: () => keyCode });
  window.dispatchEvent(event);
}

export function isTouchDevice(): boolean {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches;
}

export function addTouchControls(): void {
  if (!isTouchDevice()) return;
  // A laptop with a touch screen is a "touch device" too, so the buttons stay hidden until the
  // screen is really touched, and a real key press (someone is using the keyboard) hides them again.
  document.body.classList.add('tc-off');
  window.addEventListener('touchstart', () => document.body.classList.remove('tc-off'), { passive: true });
  window.addEventListener('keydown', (e) => { if (e.isTrusted) document.body.classList.add('tc-off'); });
  const style = document.createElement('style');
  style.textContent = `
    .tc { position: fixed; z-index: 20; display: grid; gap: 8px; touch-action: none; user-select: none; -webkit-user-select: none; }
    .tc button { font: bold 15px monospace; color: #f4f1ff; background: rgba(34, 42, 88, 0.72); border: 2px solid #8793d6;
      border-radius: 10px; width: 54px; height: 54px; padding: 0; touch-action: none; }
    .tc button.on { background: rgba(255, 212, 71, 0.55); }
    .tc .big { width: 70px; height: 70px; font-size: 18px; border-color: #ffd447; }
    .tc .small { width: 46px; height: 38px; font-size: 12px; }
    #tc-pad { left: 14px; bottom: 14px; grid-template-columns: repeat(3, 54px); grid-template-rows: repeat(3, 54px); }
    #tc-act { right: 14px; bottom: 14px; grid-template-columns: repeat(2, auto); align-items: end; justify-items: center; }
    #tc-top { left: 50%; transform: translateX(-50%); top: 6px; grid-template-columns: repeat(3, auto); } /* centred: clear of the goal (left) and RANK (right) */
    body.tc-off .tc { display: none; }
    /* Held upright, a phone shows the game very small: ask for it to be turned. */
    #tc-rotate { display: none; position: fixed; inset: 0; z-index: 30; background: #05061a; color: #f4f1ff; font: bold 18px monospace;
      align-items: center; justify-content: center; text-align: center; padding: 24px; line-height: 1.6; }
    @media (orientation: portrait) { #tc-rotate { display: flex; } }
  `;
  document.head.appendChild(style);
  const rotate = document.createElement('div');
  rotate.id = 'tc-rotate';
  rotate.textContent = 'Turn your phone sideways to play KINDLESTAR.';
  document.body.appendChild(rotate);

  const button = (label: string, k: Key, cls = ''): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = cls;
    b.setAttribute('aria-label', k);
    const up = (e: Event) => { e.preventDefault(); if (!b.classList.contains('on')) return; b.classList.remove('on'); send('keyup', k); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.((e as PointerEvent).pointerId); b.classList.add('on'); send('keydown', k); });
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    return b;
  };
  const group = (id: string, items: (HTMLElement | null)[]): void => {
    const g = document.createElement('div');
    g.id = id;
    g.className = 'tc';
    for (const item of items) g.appendChild(item ?? document.createElement('span'));
    document.body.appendChild(g);
  };
  // The direction pad: a plus shape on a 3 × 3 grid.
  group('tc-pad', [null, button('▲', 'up'), null, button('◀', 'left'), null, button('▶', 'right'), null, button('▼', 'down'), null]);
  group('tc-act', [button('SPACE', 'space', 'small'), button('OK', 'ok', 'big')]);
  group('tc-top', [button('HINT', 'hint', 'small'), button('BOOK', 'book', 'small'), button('II', 'pause', 'small')]);
}
