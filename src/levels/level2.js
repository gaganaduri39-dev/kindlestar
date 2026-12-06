/**
 * level2.js — room scripts for Level 2: "CRYSTAL NEBULA".
 *
 * New ideas, one per room (GDD §12.1):
 *   Landing Shelf  calm a shy Chimeling → it GIFTS you PULSE (kindness = power)
 *   Echo Bridges   PULSE rings sound switches; order learned from a carving
 *   Steam Vents    FROST freezes water into bridges; FROST + heat = STEAM;
 *                  FROST then PULSE = SHATTER (optional secret)
 *   Prism Garden   LUMEN + crystal = PRISM: red/green/blue beams for a color lock
 *   Crystal Vault  knowledge from LEVEL 1 (The Lantern) opens the star lock;
 *                  the Song Crystal choice (story choice #4)
 *   Riddle Archive Professor Quill's three tests (riddle · glyphs · ink)
 * Low gravity everywhere: you drift a little (NAVIGATION improves control).
 */
import { G } from '../systems/Game.js';
import { Audio } from '../systems/AudioManager.js';
import { getDialogue } from '../scenes/World.js';

const once = (flag) => { if (G.flag(flag)) return false; G.setFlag(flag); return true; };
const NEBULA = { tint: 0xe7a6ff, lowGravity: true };
const LANDING_WALLS = ['wall1_25_6', 'wall1_25_7', 'wall1_25_8'];
const wallOpen = () => LANDING_WALLS.some((n) => G.flag(`broken_nebula_landing_${n}`));

export const LEVEL2_ROOMS = {
  nebula_landing: {
    ...NEBULA,
    music: 'gardens',
    objective: () => (!G.flag('pulseUnlocked') ? 'Approach the shy crystal creature' : !wallOpen() ? 'Shatter the crystal wall with PULSE (Q/R to switch element)' : 'Head east through the broken crystal'),
    hints: () => (!G.flag('pulseUnlocked')
      ? ['That little crystal creature is scared, not dangerous.', 'Walk up to it slowly and press E. SCAN first to learn what it needs.', 'Use SCAN, then "Answer with a high note" or "Hum softly". High notes mean happy!']
      : !wallOpen() ? ['PULSE is the element of sound. Some crystals can\'t stand a good vibration.', 'Switch to PULSE with Q or R. Check the bottom-left icon.', 'With PULSE selected, face the pink crystal wall on the right and press SPACE.'] : null),
    async enter(w) {
      if (!once('nebulaIntro')) return;
      await w.dialogue.say(['Whoa! The gravity is LOW here. You float a little when you move. Higher NAVIGATION means better control.', 'Look! A Chimeling! They are very shy. Be gentle!'], 'bolt', 'surprised');
      await w.dialogue.say('The Crystal Nebula. I can feel the second shard somewhere ahead, little cadet.', 'orra');
      G.log.add('chimelings');
    },
    on: {
      async 'talk:chimeling'(w) {
        if (G.flag('pulseUnlocked')) return w.dialogue.say('Ting! (The Chimeling spins happily in the air.)', 'chimeling', 'happy');
        const res = await w.startEncounter('chimeling');
        if (!res.calmed) return;
        G.state.stats_counters.encounters++;
        await w.dialogue.run(getDialogue('chimeling_gift'));
        G.unlockElement('PULSE');
        G.setFlag('pulseUnlocked');
        G.log.add('pulse');
        Audio.jingle('shard');
      },
      async 'broken:wall1_25_7'(w) {
        if (!once('wallShatterXP')) return;
        G.xp.gain(15, 'Crystal shattered');
        await w.dialogue.say('The crystal wall shattered into harmless sparkles! PULSE: great for crystals, terrible for wind chimes.', 'bolt', 'happy');
      },
    },
  },

  echo_bridges: {
    ...NEBULA,
    music: 'gardens',
    objective: () => (!G.flag('chime_echo_bridges_chime') ? 'Ring the three sound switches in the right order (PULSE)' : 'Go through the crystal door'),
    hints: () => (!G.flag('chime_echo_bridges_chime') ? ['The carving on the floor tells the order.', '"Low wakes the bridge, middle walks it, high welcomes you home." Each switch has its own pitch.', 'Hit the switches with PULSE in this order: the middle one (low), then the right one (middle), then the left one (high).'] : null),
    async enter(w) { if (once('echoIntro')) await w.dialogue.say('Those crystal posts are sound switches! Each one sings a different note when you PULSE it.', 'bolt'); },
    on: {
      async 'chime:chime'(w) { G.xp.gain(40, 'Sound switches solved'); await w.dialogue.say('Low, middle, high! The crystal door is singing along. It is open!', 'bolt', 'happy'); },
      async 'chimeWrong:chime'(w) { if (once('chimeWrongTip')) await w.dialogue.say('Hmm, a sour note. The switches reset. Maybe the carving has the order?', 'bolt', 'worried'); },
    },
  },

  steam_vents: {
    ...NEBULA,
    music: 'chamber',
    objective: () => (!G.flag('spun_steam_vents_turbine') ? 'Cross the water, then make STEAM to spin the turbine' : 'Go through the north door'),
    hints: () => (!G.flag('spun_steam_vents_turbine')
      ? ['The water is too wide to cross. What makes water solid?', 'Use FROST on the water to freeze a bridge (or press F for Orra\'s Deep Freeze). Then look at the hot vent near the turbine.', 'Shoot FROST at the hot orange vent: cold + heat = STEAM, and steam spins the turbine.'] : null),
    async enter(w) {
      if (!once('steamIntro')) return;
      await w.dialogue.say('Water. Lots of it. I am a robot. We do not swim. We sink.', 'bolt', 'worried');
      await w.dialogue.say('Water is just ice that has forgotten itself. Remind it. Use my FROST, or press F and I will freeze a wide area.', 'orra');
    },
    on: {
      async frozeWater(w) { if (once('frozeTip')) await w.dialogue.say('A bridge of ice! FROST freezes water into solid platforms. They will stay frozen, so you can always get back.', 'bolt', 'happy'); },
      async 'reaction:STEAM:vent'(w) {
        const t = w.objs.get('turbine');
        G.setFlag('spun_steam_vents_turbine');
        w.tweens.add({ targets: t.sprite, angle: 360, duration: 800, repeat: -1 });
        Audio.sfx('door');
        G.xp.gain(40, 'Turbine spinning');
        w.refreshDoors();
        await w.dialogue.say('STEAM! The cold hit the hot vent and puffed into a cloud. The turbine is spinning and the door is open!', 'bolt', 'surprised');
      },
      async 'reaction:SHATTER:icewall'(w) { await w.dialogue.say('FROST then PULSE: SHATTER! The frozen wall cracked into harmless chunks. Something is hiding behind it!', 'bolt', 'happy'); },
    },
  },

  prism_garden: {
    ...NEBULA,
    music: 'chamber',
    objective: () => (!G.flag('powered_prism') ? 'Shine LUMEN into the prism crystal' : !G.flag('beam_prism_garden_prism') ? 'Turn the prism and mirror so each flower gets its color' : 'Go through the north door'),
    hints: () => (!G.flag('beam_prism_garden_prism')
      ? ['Light through crystal splits into three colors: red goes left, green straight, blue right.', 'Turn the prism (E) so green points at the green flower. Then fix the mirror for red.', 'Turn the prism until it faces UP (north). Then turn the mirror once so the red beam bounces up to the red flower.'] : null),
    async enter(w) { if (once('prismIntro')) await w.dialogue.say('A crystal prism! If you shine LUMEN into it, the light might split into colors. Science!', 'bolt', 'surprised'); },
    on: {
      async 'reaction:PRISM:prism'(w) { await w.dialogue.say('PRISM! Red, green and blue beams! Now each crystal flower needs its own color.', 'bolt', 'happy'); },
      async 'beam:prism'(w) { G.xp.gain(40, 'Color lock solved'); await w.dialogue.say('All three flowers are glowing! That is the prettiest lock I have ever seen.', 'bolt', 'happy'); },
    },
  },

  crystal_vault: {
    ...NEBULA,
    music: 'ice',
    objective: () => (!G.flag('vaultOpen') ? 'Open the star lock' : !G.flag('got_song_crystal') ? 'Take the Song Crystal from the vault' : !G.flag('songChoice') ? 'Talk to the Chimeling elder' : 'Go north to the Riddle Archive'),
    hints: () => (!G.flag('vaultOpen')
      ? ['The lock wants "the stars that light the way home".', 'Someone in Haven Ring\'s gardens talked about a constellation that "lights the way home". Check your Data Log (Tab).', 'THE LANTERN: a tilted kite (diamond) with a tail pointing down-left.'] : null),
    on: {
      'talk:elder': (w) => w.talkTo('elder'),
      async starlock(w) {
        if (G.flag('vaultOpen')) return w.dialogue.say('The star lock glows: THE LANTERN.');
        await w.dialogue.run(getDialogue('vault_lock'));
        if (G.flag('vaultForce')) { G.setFlag('vaultOpen'); return w.refreshObjective(); }
        if (!G.flag('vaultTry')) return;
        G.setFlag('vaultTry', false);
        const solved = await w.openPuzzleById('lantern_lock');
        if (solved) G.setFlag('vaultOpen');
      },
      async 'lantern_lock:solved'(w) {
        G.setFlag('vaultOpen');
        G.xp.gain(40, 'Knowledge puzzle: The Lantern');
        const gate = w.objs.get('vault_gate');
        if (gate?.sprite?.active) { w.sparkle(gate.x, gate.y, 0x9fe4ff, 20); gate.sprite.destroy(); }
        await w.dialogue.say('Fennimore\'s constellation opened a vault in a whole other galaxy-neighborhood. Knowledge travels!', 'bolt', 'surprised');
      },
      async got_song(w) { await w.dialogue.say('The Song Crystal hums in your hands. The Chimeling elder is watching you hopefully...', 'bolt'); },
    },
  },

  quill_archive: {
    ...NEBULA,
    tint: 0xf0c8ff,
    music: 'chamber',
    objective: () => {
      if (!G.flag('quillMet')) return 'Talk to Professor Quill';
      const left = ['test_riddle', 'test_glyph', 'solved_starlight_ink'].filter((f) => !G.flag(f)).length;
      return left ? `Pass Quill's tests (${3 - left}/3 done)` : 'Talk to Professor Quill';
    },
    hints: () => {
      if (!G.flag('test_riddle')) return ['Test 1 is a riddle at the desk on the left.', 'Keys, space, enter... where do you see all three together?', 'The answer is: a keyboard!'];
      if (!G.flag('test_glyph')) return ['Test 2 is the glyph door at the top. The signs around the archive explain the glyphs.', 'Read both glyph signs at the bottom left, then try the door again.', 'Circle-dot = S, two lines = T, wave = A, triangle = R. The word is STAR.'];
      if (!G.flag('solved_starlight_ink')) return ['Test 3 is the ink bench on the right. Quill wrote the recipe down somewhere.', "Read Quill's notebook on the table. Look for footnote 47.", 'Blue 3, gold 1, silver 2.'];
      return null;
    },
    async enter(w) { if (once('archiveIntro')) await w.dialogue.say('Books! Floating books! Everywhere! Quill must be the owl in the middle.', 'bolt', 'surprised'); },
    on: {
      async 'talk:quill'(w) {
        const done = G.flag('test_riddle') && G.flag('test_glyph') && G.flag('solved_starlight_ink');
        if (done && !G.flag('quillJoined')) return w.fire('quill_win');
        await w.talkTo('quill_intro');
      },
      async test_riddle(w) { if (!G.flag('quillMet')) await w.talkTo('quill_intro'); await w.talkTo('quill_riddle'); },
      async test_glyph(w) { if (!G.flag('quillMet')) await w.talkTo('quill_intro'); await w.talkTo('quill_glyph'); },
      async 'before:starlight_ink'(w) { if (!G.flag('quillMet')) await w.talkTo('quill_intro'); return true; },
      async 'starlight_ink:solved'(w) { G.xp.gain(30, 'Ink mixed'); await w.dialogue.say('TEST THREE: PASSED! The ink sparkles like the Milky Way. Hoo-hoo!', 'quill', 'happy'); },
      async quill_win(w) {
        await w.talkTo('quill_final');
        G.setFlag('quillJoined');
        G.inventory.add('shard_2');
        if (!G.state.party.includes('quill')) G.state.party.push('quill');
        G.bus.emit('party:change');
        G.xp.gain(80, "Quill's Riddle Archive complete");
        G.setFlag('level2Complete');
        Audio.jingle('shard');
        await w.playCutscene('quill_victory');
        w.scene.start('LevelComplete', { level: 2 });
      },
    },
  },
};
