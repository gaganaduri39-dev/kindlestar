/**
 * level3.js — room scripts for Level 3: "THE MAW'S EDGE" (prototype).
 *
 *   Bent Hangar      GRAVITY unlocked from a warped shard fragment. GRAVITY pulls
 *                    crates (onto a pressure plate) and GRAVITY + heat = METEOR.
 *   Navigation Deck  StarMap puzzle: plot an escape orbit with gravity slingshots
 *                    (the rule is knowledge from Old Juna's note on the Rec Deck).
 *   Heart of the Maw The final puzzle uses EVERY element plus a companion ability,
 *                    then a conversation with Murmur decides 1 of 3 hopeful endings.
 */
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';

const once = (flag) => { if (G.flag(flag)) return false; G.setFlag(flag); return true; };
const MAW = { tint: 0xd8c8ff };

export const LEVEL3_ROOMS = {
  maw_hangar: {
    ...MAW,
    music: 'ice',
    o2drain: 0.6,
    objective: () => (!G.state.elements.unlocked.includes('GRAVITY') ? 'Touch the warped shard fragment'
      : !G.flag('plate_maw_hangar_plate1') || !G.flag('meteorHit') ? 'Send both signals: crate on the plate, and hit the far switch' : 'Go through the north door'),
    hints: () => (!G.state.elements.unlocked.includes('GRAVITY') ? ['A purple fragment floats on the left side.', 'It is a piece of the Star Core, warped by The Maw.', 'Walk to the purple crystal on the left and press E.']
      : [
        'GRAVITY pulls objects toward you. Two signals are needed: the plate, and the switch on the far right.',
        'Stand so the crate is between you and the plate, then pull it with GRAVITY. For the switch: GRAVITY + a hot vent = METEOR!',
        'Stand left of the plate and fire GRAVITY at the crate to pull it onto the plate. Then fire GRAVITY at the orange vent in the top-left corner.',
      ]),
    async enter(w) {
      if (!once('mawIntro')) return;
      await w.dialogue.say(['The Maw\'s Edge... everything here is bent. Even the floor feels like it is leaning.', 'Watch your oxygen, Cadet. And look! Another warped piece of the core!'], 'bolt', 'worried');
    },
    on: {
      async fragment(w, ob) {
        ob.sprite.destroy();
        w.lights = w.lights.filter((l) => l.ob !== ob);
        w.interactables = w.interactables.filter((i) => i.ob !== ob);
        w.cameras.main.flash(500, 200, 160, 255);
        Audio.jingle('shard');
        G.unlockElement('GRAVITY');
        G.xp.gain(20, 'GRAVITY unlocked');
        await w.dialogue.say(['GRAVITY! You can pull things toward you now. Press SPACE with GRAVITY selected (Q/R to switch).', 'And remember: elements mix. GRAVITY plus something HOT might do something exciting...'], 'bolt', 'surprised');
      },
      async 'plate:plate1'(w, on) { if (on) { G.xp.gain(15, 'Plate pressed'); w.fire('checkHangar'); } },
      async 'reaction:METEOR:mvent'() { G.setFlag('meteorHit'); },
      async 'receiver:meteor_target'(w) { G.setFlag('meteorHit'); await w.dialogue.say('METEOR! Gravity flung a glowing rock right into the switch!', 'bolt', 'surprised'); w.fire('checkHangar'); },
      async checkHangar(w) {
        if (G.flag('plate_maw_hangar_plate1') && G.flag('meteorHit') && !G.flag('hangarOpen')) {
          G.setFlag('hangarOpen');
          G.xp.gain(40, 'Hangar puzzle solved');
          w.refreshDoors();
          await w.dialogue.say('Both signals! The door is open.', 'bolt', 'happy');
        }
      },
    },
  },

  maw_nav: {
    ...MAW,
    music: 'chamber',
    objective: () => (!G.flag('solved_escape_orbit') ? 'Plot the escape orbit at the console' : 'Go north, into the heart of The Maw'),
    hints: () => (!G.flag('solved_escape_orbit') ? ['Every planet bends your path a quarter turn toward it, once.', 'Old Juna\'s note on the Rec Deck explains slingshots. Try each lane and watch where the probe goes.', 'Launch from the very bottom lane.'] : null),
    async enter(w) { if (once('navIntro')) await w.dialogue.say('Hoo! A navigation console! Before we go deeper, let\'s plot our way home. Footnote: always plan the way home first.', 'quill', 'happy'); },
    on: {
      'talk:quill': (w) => w.dialogue.say('The orbit rule: pass beside a planet, and it bends you a quarter turn toward itself. Once per planet. Elegant!', 'quill'),
      async 'escape_orbit:solved'(w) { G.xp.gain(50, 'Escape orbit plotted'); await w.dialogue.say('Course locked! Whatever happens in there, we can get home.', 'bolt', 'happy'); },
    },
  },

  maw_heart: {
    ...MAW,
    music: 'ice',
    objective: () => {
      const left = ['powered_sock_lumen', 'broken_maw_heart_sock_pulse', 'heartSteam', 'plate_maw_heart_sock_gravity'].filter((f) => !G.flag(f)).length;
      return left ? `Light the four sockets (${4 - left}/4): LIGHT, SOUND, STEAM, GRAVITY` : 'Talk to the small light in the middle';
    },
    hints: () => {
      if (!G.flag('powered_sock_lumen')) return ['The socket on the far left drinks light.', 'Use LUMEN on the solar panel.', 'Switch to LUMEN and fire it at the panel in the top-left corner.'];
      if (!G.flag('broken_maw_heart_sock_pulse')) return ['A crystal wall hides the sound socket.', 'PULSE shatters crystal.', 'Switch to PULSE and fire it at the pink crystal.'];
      if (!G.flag('heartSteam')) return ['The hot vent needs a cold friend.', 'FROST on the hot vent makes STEAM.', 'Fire FROST at the orange vent on the right.'];
      if (!G.flag('plate_maw_heart_sock_gravity')) return ['The crate needs to reach the plate, but water is in the way.', 'Freeze the water first: FROST, or Orra\'s Deep Freeze (F). Then pull the crate with GRAVITY.', 'Press F near the water (or shoot FROST at it), then stand below the plate and pull the crate down with GRAVITY.'];
      return null;
    },
    setup(w) {
      const m = w.objs.get('murmur');
      if (m && !G.flag('heartDone')) { m.sprite.setAlpha(0.25); m.sprite.body.enable = true; }
    },
    async enter(w) {
      if (!once('heartIntro')) return;
      await w.dialogue.say(['Something small is hiding in the middle of the room. It is... trembling.', 'Four empty sockets ring the chamber. I think lighting them will help it feel safe enough to come out.'], 'bolt', 'worried');
      if (G.state.party.includes('vexo')) await w.dialogue.say('Leave the heavy lifting to us, partner. Every element, every friend. That is how we finish this.', 'vexo', 'happy');
    },
    on: {
      async 'solar:sock_lumen'(w) { w.fire('checkHeart'); },
      async 'broken:sock_pulse'(w) { w.fire('checkHeart'); },
      async 'reaction:STEAM:sock_steam'(w) {
        G.setFlag('heartSteam');
        const t = w.objs.get('heart_turbine');
        w.tweens.add({ targets: t.sprite, angle: 360, duration: 800, repeat: -1 });
        w.fire('checkHeart');
      },
      async 'plate:sock_gravity'(w, on) { if (on) w.fire('checkHeart'); },
      async checkHeart(w) {
        const all = ['powered_sock_lumen', 'broken_maw_heart_sock_pulse', 'heartSteam', 'plate_maw_heart_sock_gravity'].every((f) => G.flag(f));
        w.refreshObjective();
        if (!all || G.flag('heartDone')) return;
        G.setFlag('heartDone');
        G.xp.gain(80, 'The Heart puzzle');
        const m = w.objs.get('murmur');
        w.tweens.add({ targets: m.sprite, alpha: 1, duration: 1500 });
        w.cameras.main.flash(800, 220, 200, 255);
        await w.dialogue.say('All four sockets are glowing. Look... the little light is coming out.', 'bolt', 'surprised');
      },
      async 'talk:murmur'(w) {
        if (!G.flag('heartDone')) return w.dialogue.say('(The tiny light hides behind its shards and trembles. Maybe if the room felt warmer and safer...)');
        G.log.add('murmur');
        await w.talkTo('murmur');
      },
      async murmur_done(w) {
        G.trophies.earn('starlight');
        G.xp.gain(100, 'Murmur is safe');
        G.setFlag('gameComplete');
        Audio.jingle('shard');
        w.scene.start('Ending');
      },
    },
  },
};
