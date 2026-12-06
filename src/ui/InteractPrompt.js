/**
 * InteractPrompt.js — the floating "[E] Talk" hint above whatever Kai can use.
 *
 * Teaching through the screen, not text walls (the Portal rule from the GDD):
 * whenever Kai is next to something usable, this prompt appears with the real
 * key icon, so players learn the controls by seeing them at the right moment.
 */
import { UI } from '../art/palette.js';
import { txt } from './text.js';
import { keyIcon } from './Prompts.js';

export class InteractPrompt {
  constructor(scene, input) {
    this.scene = scene;
    this.icon = keyIcon(scene, 0, 0, input.primaryKey('interact'));
    this.label = txt(scene, 0, 0, '', { color: UI.text });
    this.bg = scene.add.rectangle(0, 0, 10, 14, UI.bg, 0.8).setOrigin(0, 0);
    this.root = scene.add.container(0, 0, [this.bg, this.icon, this.label]).setDepth(9000).setVisible(false);
    this.target = null;
  }

  /** Point the prompt at a world position with a label, or hide it with show(null). */
  show(target, label) {
    if (!target) { this.root.setVisible(false); this.target = null; return; }
    if (this.target !== target || this.label.text !== label) {
      this.label.setText(label);
      this.icon.setPosition(2, -1);
      this.label.setPosition(18, 2);
      const w = 18 + this.label.width + 4;
      this.bg.setSize(w, 15);
      this.width = w;
      this.target = target;
    }
    const bob = Math.round(Math.sin(this.scene.time.now / 200));
    this.root.setPosition(Math.round(target.x - this.width / 2), Math.round(target.y - 34 + bob));
    this.root.setVisible(true);
  }
}
