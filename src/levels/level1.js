/**
 * level1.js — room scripts for Level 1: "HAVEN RING: FIRST LIGHT".
 *
 * Each room script can define:
 *   music, dark, o2drain   room settings
 *   objective(w)           the line shown top-right (changes as you progress)
 *   hints(w)               [nudge, clue, near-solution] for Bolt's 3-tier hints
 *   setup(w)               runs after the room is built
 *   enter(w)               runs when you arrive (story beats; usually once)
 *   on: { event: fn }      reactions to puzzle/door/NPC events
 *
 * Teaching order (GDD §11): move → interact → push → circuit → LUMEN →
 * light beams → Star Sight → branching dialogue + GOLD check → encounter →
 * oxygen + flow puzzle → optional chamber → champion trial → Level 2.
 */
import { G } from '../systems/Game.js';
import { xpForLevel } from '../systems/XPSystem.js';
import { Audio } from '../systems/AudioManager.js';
import { getDialogue } from '../scenes/World.js';
import { WP } from '../art/world.js';
import { Bolt } from '../entities/Bolt.js';

const once = (flag) => { if (G.flag(flag)) return false; G.setFlag(flag); return true; };

export const LEVEL1_ROOMS = {
  // ------------------------------------------------------------------ DOCKING BAY
  docking_bay: {
    music: 'hub_dark',
    objective: () => (!G.flag('boltFreed') ? 'Look around the Docking Bay'
      : !G.flag('emergencyPower') ? 'Climb down the maintenance hatch' : 'Market Row is through the north door'),
    hints: () => (!G.flag('boltFreed')
      ? ['Something under that fallen panel is wiggling...', 'The fallen vent panel is in the middle-right of the bay.', 'Walk up to the fallen panel, face it, and press E to lift it.']
      : ['Bolt mentioned a shortcut through Engineering.', 'Maintenance hatches lead below decks.', 'The hatch is in the bottom-right corner of the bay. Walk to it and press E.']),
    setup(w) {
      if (G.flag('boltFreed')) return;
      const p = w.objs.get('bolt_panel');
      w.boltEye = w.add.rectangle(p.x - 3, p.y + 3, 2, 1, 0x3ee6f0).setDepth(p.y + 9);
      w.tweens.add({ targets: w.boltEye, alpha: 0, duration: 120, yoyo: true, repeat: -1, repeatDelay: 1600 });
    },
    async enter(w) {
      if (!once('introDone')) return;
      await w.wait?.(300);
      await w.line('docking_bay_01');
      G.log.add('star_core');
      G.log.add('the_maw');
    },
    on: {
      async lift_panel(w) {
        if (G.flag('boltFreed')) return w.line('docking_bay_02');
        const p = w.objs.get('bolt_panel');
        await w.line('docking_bay_03');
        w.cameras.main.shake(150, 0.004);
        Audio.sfx('push');
        w.tweens.add({ targets: p.sprite, x: p.x + 18, y: p.y - 4, angle: 25, alpha: 0, duration: 450, ease: 'Quad.Out' });
        p.sprite.body.enable = false;
        w.boltEye?.destroy();
        w.bolt = new Bolt(w, p.x - 2, p.y + 6);
        w.tweens.add({ targets: w.bolt, scaleX: { from: 1.5, to: 1 }, scaleY: { from: 0.5, to: 1 }, duration: 350, ease: 'Back.Out' });
        await new Promise((r) => w.time.delayedCall(500, r));
        await w.talkTo('bolt_intro');
        G.setFlag('boltFreed');
        G.log.add('bolt');
        G.xp.gain(15, 'Rescued Bolt');
        w.bolt.follow(w.player);
      },
    },
  },

  // ------------------------------------------------------------------ ENGINEERING JUNCTION
  eng_junction: {
    music: 'hub_dark',
    dark: true,
    objective: () => (!G.flag('emergencyPower') ? 'Fix the breaker panel to restore the lights' : 'Go through the north door to the Core Chamber'),
    hints: () => (!G.flag('emergencyPower')
      ? ['The breaker panel on the left side controls the emergency lights.', 'Inside the panel, rotate tiles so a wire path connects the power socket to the light.', 'Start at the glowing socket and follow the path tile by tile. Click a tile (or press E) to turn it until the wires line up.']
      : null),
    async enter(w) {
      if (once('engIntro')) await w.line('eng_junction_05');
    },
    on: {
      async 'emergency_lights:solved'(w) {
        G.setFlag('emergencyPower');
        G.setFlag('eng_junction_lit');
        G.state.stationPower = Math.max(G.state.stationPower, 1);
        G.xp.gain(40, 'Circuit restored');
        G.log.add('emergency_power');
        w.cameras.main.flash(400, 255, 255, 220);
        await w.line('eng_junction_06');
        await w.talkTo('sel_report');
      },
    },
  },

  // ------------------------------------------------------------------ CORE CHAMBER
  core_chamber: {
    music: 'hub_dark',
    objective: () => (!G.flag('lumenUnlocked') ? 'Touch the floating core fragment'
      : !G.flag('powered_solar1') ? 'Shine LUMEN at the solar panel (Space or click)' : 'Continue through the north door'),
    hints: () => (!G.flag('lumenUnlocked') ? ['That glowing crystal in the middle of the room looks important.', 'It is a piece of the Star Core!', 'Walk up to the glowing crystal and press E to touch it.']
      : !G.flag('powered_solar1') ? ['The door is dark, but it has a solar panel beside it.', 'Solar panels drink light. You can make light now!', 'Face the solar panel next to the north door and press SPACE (or click on it) to channel LUMEN.'] : null),
    async enter(w) {
      if (once('coreIntro')) await w.line('core_chamber_07');
    },
    on: {
      async core(w, ob) {
        w.cameras.main.flash(600, 255, 240, 160);
        Audio.jingle('shard');
        ob.sprite.destroy();
        w.lights = w.lights.filter((l) => l.ob !== ob);
        w.interactables = w.interactables.filter((i) => i.ob !== ob);
        await w.playCutscene('lumen_bond');
        G.unlockElement('LUMEN');
        G.setFlag('lumenUnlocked');
        G.log.add('lumen');
        G.xp.gain(20, 'Bonded with the Star Core');
        G.setFlag('sightUnlocked');
        G.log.add('star_sight');
        await w.line('core_chamber_08');
      },
      async 'solar:solar1'(w) {
        G.xp.gain(10, 'Powered the door');
        await w.line('core_chamber_09');
      },
    },
  },

  // ------------------------------------------------------------------ REFLECTOR HALL
  reflector_hall: {
    music: 'chamber',
    objective: () => (!G.flag('powered_emitter1') ? 'Power the lens on the left with LUMEN'
      : !G.flag('beam_reflector_hall_beam') ? 'Turn the mirrors to guide the light to the sensor' : 'Go through the north door'),
    hints: () => (!G.flag('powered_emitter1') ? ['That lens on the left wall needs light.', 'You can make light with LUMEN.', 'Face the lens on the left side and press SPACE to channel LUMEN into it.']
      : !G.flag('beam_reflector_hall_beam') ? ['Light bounces off mirrors. Press E next to a mirror to turn it.', 'The first mirror should send light DOWN, the second one RIGHT, and the last one UP to the sensor.', 'All three mirrors start facing the wrong way. Turn each one exactly once.'] : null),
    async enter(w) {
      if (once('reflectIntro')) await w.line('reflector_hall_10');
    },
    on: {
      async 'emitter:emitter1'(w) {
        await w.line('reflector_hall_11');
      },
      async dish_panel(w) {
        await w.dialogue.run(getDialogue('reflector_dish'));
        if (G.flag('dishAligned')) {
          const m = w.objs.get('m3');
          if (m.orient !== 'a') w.rotateMirror(m);
          m.rotate = false;
          w.interactables = w.interactables.filter((i) => i.ob !== m);
          m.sprite.setTint(0xfff3a0);
        }
      },
      async 'beam:beam'(w) {
        G.xp.gain(40, 'Light puzzle solved');
        await w.line('reflector_hall_12');
      },
    },
  },

  // ------------------------------------------------------------------ FUSE ROOM
  fuse_room: {
    music: 'hub_dark',
    objective: () => (!G.inventory.has('fuse') && !G.flag('fuseInstalled') ? 'Find a spare fuse (hold SHIFT for Star Sight)'
      : !G.flag('fuseInstalled') ? 'Put the fuse in the fuse box by the door' : 'Go through the north door to Market Row'),
    hints: () => (!G.inventory.has('fuse') && !G.flag('fuseInstalled') ? ['Some things only show up with Star Sight.', 'Hold SHIFT and walk slowly around the room. Look near the vents.', 'Hold SHIFT near the wall vent on the left side. The fuse is hidden right below it.']
      : !G.flag('fuseInstalled') ? ['You have the fuse!', 'The fuse box is next to the door.', 'Walk to the fuse box under the north door and press E.'] : null),
    async enter(w) {
      if (!once('sightIntro')) return;
      await w.line('fuse_room_13');
      G.setFlag('sightUnlocked');
      G.log.add('star_sight');
    },
    on: {
      async 'seen:fuse_pickup'(w) { await w.line('fuse_room_14'); },
      async 'seen:coolant_pickup'(w) { await w.line('fuse_room_15'); },
      async fusebox(w) {
        if (G.flag('fuseInstalled')) return w.line('fuse_room_16');
        if (!G.inventory.has('fuse')) return w.line('fuse_room_17');
        G.inventory.remove('fuse');
        G.setFlag('fuseInstalled');
        G.xp.gain(10, 'Fuse installed');
        w.sparkle(w.objs.get('fusebox').x, w.objs.get('fusebox').y, 0x5cf2a1, 14);
        await w.line('fuse_room_18');
      },
    },
  },

  // ------------------------------------------------------------------ MARKET ROW
  market_row: {
    music: 'market',
    objective: () => (!G.flag('tallyGateOpen') ? 'Get past the security gate (talk to Tally on the right)' : 'Go through the security gate (top right)'),
    hints: () => (!G.flag('tallyGateOpen') ? ['Tally the shopkeeper robot controls the security gate.', 'Talk to Tally. Different stats open different ways to convince it, and failing a check still works out.', 'Tally is standing near the top-right gate. Walk up and press E. Any choice you make will eventually open the gate.'] : null),
    async enter(w) {
      if (once('marketIntro')) {
        await w.line('market_row_19');
        G.log.add('haven_ring');
      }
    },
    on: {
      'talk:tally': (w) => w.talkTo(G.flag('tallyGateOpen') ? 'tally_after' : 'tally_gate'),
      'talk:ondo': (w) => w.talkTo('ondo'),
      'talk:dell': (w) => w.talkTo('dell'),
      'talk:pip': (w) => w.talkTo('pip'),
      'talk:mib': (w) => w.talkTo('mib'),
      async found_sprocket(w) {
        if (!G.quests.isActive('sprocket')) G.quests.start('sprocket');
        G.quests.advance('sprocket', 1);
        await w.line('sprocket_found');
      },
      async disco(w) {
        G.setFlag('mibAppeared');
        G.trophies.earn('disco_inferno');
        G.log.add('space_disco');
        w.refreshObjective();
        w.cameras.main.flash(300, 255, 95, 200);
        Audio.playMusic('market');
      },
    },
  },

  // ------------------------------------------------------------------ TROPHY HALL
  trophy_hall: {
    music: 'market',
    noBanner: false,
    objective: 'Look at the pedestals, then return to Market Row',
    async enter(w) {
      if (once('trophyIntro')) await w.line('trophy_hall_20');
    },
  },

  // ------------------------------------------------------------------ SECURITY
  security: {
    music: 'hub_dark',
    objective: () => (!G.flag('wardenCalmed') ? 'Calm the security drone' : 'Enter the Hydro Gardens'),
    hints: () => (!G.flag('wardenCalmed') ? ['That drone is not mean. It is scared and confused.', 'In the encounter, use SCAN first to learn what it needs. Then pick the right ACT and TALK choices.', 'Scan it, then Show your ID badge, Speak calmly, and Reset its sensor.'] : null),
    setup(w) {
      const d = w.objs.get('warden');
      if (G.flag('wardenCalmed')) d.sprite.setTint(0x9fe4ff);
      else w.tweens.add({ targets: d.sprite, y: d.sprite.y - 3, duration: 300, yoyo: true, repeat: -1 });
    },
    async enter(w) {
      if (once('securityIntro')) await w.line('security_21');
    },
    on: {
      async 'talk:warden'(w) {
        if (G.flag('wardenCalmed')) return w.line('security_22');
        const res = await w.startEncounter('warden9');
        if (res.calmed) {
          G.setFlag('wardenCalmed');
          G.log.add('warden9');
          G.state.stats_counters.encounters++;
          G.trophies.earn('peacekeeper');
          // Guaranteed first level-up (TSA scope): calming WARDEN-9 always tops XP up to level 2,
          // so every player sees the stat point + perk screen by the middle of Level 1.
          G.xp.gain(Math.max(40, xpForLevel(2) - G.state.xp), 'WARDEN-9 calmed');
          w.objs.get('warden').sprite.setTint(0x9fe4ff);
          w.tweens.killTweensOf(w.objs.get('warden').sprite);
          await w.talkTo('warden_after');
          w.refreshDoors();
        } else if (res.retreat) {
          await w.line('security_24');
        }
      },
    },
  },

  // ------------------------------------------------------------------ HYDRO GARDENS
  hydro_gardens: {
    music: 'gardens',
    o2drain: () => (G.flag('solved_garden_flow') ? 0 : 1.2),
    objective: () => (!G.flag('solved_garden_flow') ? 'Fix the air pumps (green terminal by the north door)' : 'Go north to the Ice Dock'),
    hints: () => (!G.flag('solved_garden_flow') ? ['The air pumps are broken, which is why the air is thin.', 'At the green terminal, connect pipes from the oxygen tank to every garden dome. Watch the pressure numbers!', 'Each pipe can carry only so much air. Split the flow so no pipe goes over its limit, and every dome gets some.'] : null),
    async enter(w) {
      if (once('gardenIntro')) {
        await w.line('hydro_gardens_25');
        G.log.add('oxygen');
      }
    },
    on: {
      'talk:fennimore': (w) => w.talkTo('fennimore'),
      async 'garden_flow:solved'(w) {
        G.xp.gain(40, 'Air restored');
        G.state.stationPower = Math.max(G.state.stationPower, 2);
        await w.line('hydro_gardens_26');
      },
      async 'seen:chamber_hatch'(w) { await w.line('hydro_gardens_27'); },
    },
  },

  // ------------------------------------------------------------------ CHAMBER: LIGHT THE WAY
  chamber_light: {
    music: 'chamber',
    title: 'CHAMBER: Light the Way',
    objective: () => (!G.flag('powered_c_emitter') ? 'Power the lens' : !G.flag('beam_chamber_light_chamber') ? 'Light BOTH crystals (push and turn the mirrors)' : 'Chamber complete! Leave through the hatch'),
    hints: () => (!G.flag('beam_chamber_light_chamber') ? ['Mirrors in this chamber can be PUSHED by walking into them, and turned with E.', 'The crystal splitter in the middle sends light two ways at once.', 'Push a mirror into the beam below the lens, then turn it so the light travels right along the splitter\'s row.'] : null),
    on: {
      reset: (w) => w.goTo('chamber_light', 'default'),
      async 'beam:chamber'(w) {
        G.xp.gain(50, 'Chamber solved');
        G.inventory.add('focus_lens');
        G.trophies.earn('bright_idea');
        w.discoveryZoom();
        await w.line('chamber_light_28');
      },
    },
  },

  // ------------------------------------------------------------------ ICE DOCK TRIALS
  ice_trial_1: {
    music: 'ice',
    objective: () => (!G.flag('beam_ice_trial_1_beam') ? 'Trial 1: guide the light to the crystal' : 'Go through the melted ice wall'),
    hints: () => (!G.flag('beam_ice_trial_1_beam') ? ['On ice, mirrors SLIDE until they bump into something.', 'Rocks stop sliding mirrors. Use them as brakes.', 'Push the mirror RIGHT until it stops at the rock, then push it UP. It will stop under the top rock, right in the beam.'] : null),
    async enter(w) { if (once('orraIntro')) await w.talkTo('orra_intro'); },
    on: {
      reset: (w) => w.goTo('ice_trial_1', 'default'),
      'talk:orra': (w) => w.talkTo('orra_hint'),
      async 'beam:beam'(w) { G.xp.gain(25, 'First Reflection'); await w.talkTo('orra_q1'); },
    },
  },
  ice_trial_2: {
    music: 'ice',
    objective: () => (!G.flag('beam_ice_trial_2_beam') ? 'Final trial: light BOTH crystals' : 'Talk to Captain Orra'),
    hints: () => (!G.flag('beam_ice_trial_2_beam') ? ['The ice crystal SPLITS light: part goes straight, part turns.', 'Turn the splitter so one beam goes up. Then slide the mirror into the other beam.', 'Turn the splitter once. Push the mirror RIGHT, then UP. It stops under the rock.'] : null),
    // Orra's Trial of Reflection is one room (TSA scope: Level 1 about 4–6 minutes).
    async enter(w) { if (once('orraIntro')) await w.talkTo('orra_intro'); if (once('orraT2')) await w.line('ice_trial_2_29'); },
    on: {
      reset: (w) => w.goTo('ice_trial_2', 'default'),
      'talk:orra': (w) => (G.flag('beam_ice_trial_2_beam') ? w.fire('orra_final') : w.talkTo('orra_hint')),
      async 'beam:beam'(w) { G.xp.gain(30, 'Final Reflection'); await w.fire('orra_final'); },
      async orra_final(w) {
        if (G.flag('level1Complete')) return;
        await w.talkTo('orra_q3');
        G.unlockElement('FROST');
        G.inventory.add('frost_shard');
        if (!G.state.party.includes('orra')) G.state.party.push('orra');
        G.bus.emit('party:change');
        G.log.add('frost');
        G.log.add('orra');
        G.xp.gain(80, 'Trial of Reflection complete');
        G.trophies.earn('first_light');
        G.setFlag('level1Complete');
        G.state.stationPower = 3;
        Audio.jingle('shard');
        await w.playCutscene('orra_victory');
        await w.talkTo('sel_level1_end');
        w.scene.start('LevelComplete', { level: 1 });
      },
    },
  },
};

// ------------------------------------------------------------------ REC DECK (between Level 2 and 3)
LEVEL1_ROOMS.rec_deck = {
  music: 'market',
  objective: () => (!G.flag('vexoJoined') ? 'BONUS: challenge Vexo at Zero-G Tennis' : 'BONUS: try Legend Mode, or explore Haven Ring'),
  hints: () => (!G.flag('vexoJoined')
    ? ['Vexo is the four-armed alien by the court. Talk to Vexo to play.', 'Swing EARLY for cross-court, LATE for down the line. Watch the ball\'s SHADOW.', 'Stay near the middle and swing just before the ball reaches you. Hitting a gold star target wins the point instantly!']
    : null),
  async enter(w) {
    const t = w.tennisResult;
    if (t) {
      w.tennisResult = null;
      if (t.won && t.mode === 'legend') {
        if (!G.trophies.has('legend')) G.trophies.earn('legend');
        return w.line('ice_trial_2_30');
      }
      if (t.won && t.mode === 'match' && !G.flag('vexoJoined')) {
        if (G.state.flags.tennisStars >= 7) G.setFlag('allStarsLit');
        await w.talkTo('vexo_win');
        G.inventory.add('nav_chip');
        G.inventory.add('shard_3');
        G.state.statPoints++;
        G.trophies.earn('zero_g_champion');
        if (!G.state.party.includes('vexo')) G.state.party.push('vexo');
        G.bus.emit('party:change');
        G.setFlag('vexoJoined');
        G.xp.gain(80, 'Zero-G Champion!');
        Audio.jingle('shard');
        return;
      }
      if (t.mode === 'practice') return w.line('ice_trial_2_31');
      if (!t.won) {
        const losses = (G.flag('tennisLosses') ?? 0) + 1;
        G.setFlag('tennisLosses', losses);
        await w.line('tennis_loss');
        await w.line(`tennis_tip_${((losses - 1) % 5) + 1}`);
        if (losses >= 3 && !G.flag('practiceUnlocked')) { G.setFlag('practiceUnlocked'); await w.line('ice_trial_2_32'); }
        return;
      }
    }
    if (once('recIntro')) await w.line('ice_trial_2_33');
  },
  on: {
    'talk:vexo': (w) => w.talkTo('vexo'),
    'talk:pip': (w) => w.line(G.flag('pipHappy') ? 'rec_pip_happy' : 'rec_pip'),
    'talk:ondo': (w) => w.line(G.flag('ondoThanked') ? 'rec_ondo_happy' : 'rec_ondo'),
    async start_tennis(w) { w.scene.start('TennisScene', { mode: 'match', from: 'Level1' }); },
    async start_practice(w) { w.scene.start('TennisScene', { mode: 'practice', from: 'Level1' }); },
    async start_legend(w) { w.scene.start('TennisScene', { mode: 'legend', from: 'Level1' }); },
    async 'seen:band'(w) { await w.line('on_34'); },
    async launch_maw(w) {
      await w.line('on_35');
      w.goTo('docking_bay', 'default');
    },
  },
};

// Make WP available to scripts that need prop frames.
export { WP };
