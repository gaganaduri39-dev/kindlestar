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
import { Audio } from '../systems/AudioManager.js';
import { getDialogue } from '../scenes/World.js';
import { WP } from '../art/world.js';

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
      await w.dialogue.say([
        'Cadet ${name}? This is Commander Sel. Can you hear me?',
        'Welcome to Haven Ring. I am so sorry your first day is starting like this.',
        'The STAR CORE, the heart of our station, just shattered. Power is out everywhere, and without it our orbit is slowly sinking toward The Maw.',
        'Stay calm, look around, and help anyone you can. I will call again soon. Sel out.',
      ], 'sel', 'worried');
      G.log.add('star_core');
      G.log.add('the_maw');
    },
    on: {
      async lift_panel(w) {
        if (G.flag('boltFreed')) return w.dialogue.say('Just a panel. It looks a bit embarrassed about falling.');
        const p = w.objs.get('bolt_panel');
        await w.dialogue.say("There's something wiggling under this panel...");
        w.cameras.main.shake(150, 0.004);
        Audio.sfx('push');
        w.tweens.add({ targets: p.sprite, x: p.x + 18, y: p.y - 4, angle: 25, alpha: 0, duration: 450, ease: 'Quad.Out' });
        p.sprite.body.enable = false;
        w.boltEye?.destroy();
        const { Bolt } = await import('../entities/Bolt.js');
        w.bolt = new Bolt(w, p.x - 2, p.y + 6);
        w.tweens.add({ targets: w.bolt, scaleX: { from: 1.5, to: 1 }, scaleY: { from: 0.5, to: 1 }, duration: 350, ease: 'Back.Out' });
        await new Promise((r) => w.time.delayedCall(500, r));
        await w.dialogue.say([
          'OH! Light! Air! A face!',
          'Thank you, Cadet ${name}! I am BOLT, maintenance unit 7. I was fixing that panel when it decided to fix ME.',
          'The power is out because the Star Core broke. That is very bad. Like a toaster with no bread, but for a whole space station.',
          'I will come with you! I am small, but I am excellent at noticing things. If you ever get stuck, press H and I will give you a hint.',
          'I know a shortcut to Engineering: the maintenance hatch in the corner. I can open it from... oh. I am already out here. I will open it from out here!',
        ], 'bolt', 'happy');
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
      if (once('engIntro')) await w.dialogue.say(['It is so dark down here! Your helmet light only reaches a little way.', 'That breaker panel should bring the emergency lights back. Engineering puzzles are my favorite kind of puzzle!'], 'bolt', 'worried');
    },
    on: {
      async 'emergency_lights:solved'(w) {
        G.setFlag('emergencyPower');
        G.setFlag('eng_junction_lit');
        G.state.stationPower = Math.max(G.state.stationPower, 1);
        G.xp.gain(40, 'Circuit restored');
        G.log.add('emergency_power');
        w.cameras.main.flash(400, 255, 255, 220);
        await w.dialogue.say(['LIGHTS! Beautiful, beautiful lights!', 'Emergency power is flowing all over the station. The doors work again, too!'], 'bolt', 'happy');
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
      if (once('coreIntro')) await w.dialogue.say(['This is where the Star Core lived... it is gone. But look! One little piece is still floating there.'], 'bolt', 'surprised');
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
        await w.dialogue.say([
          'Cadet! You are GLOWING. The fragment... it went INTO your glove!',
          'You can channel LUMEN now: the element of light. Press SPACE, or click where you want it to go.',
          'Try it on that dark solar panel by the door!',
        ], 'bolt', 'surprised');
      },
      async 'solar:solar1'(w) {
        G.xp.gain(10, 'Powered the door');
        await w.dialogue.say('It worked! Light in, power out. You are like a walking flashlight with a purpose.', 'bolt', 'happy');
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
      if (once('reflectIntro')) await w.dialogue.say(['Mirrors! If we shine light into that lens on the left, these mirrors could bounce it all the way to the sensor by the door.', 'There is a note on the wall, too. Reading things is how we learn things!'], 'bolt');
    },
    on: {
      async 'emitter:emitter1'(w) {
        await w.dialogue.say('The lens is shining! Now turn the mirrors with E so the beam reaches the sensor.', 'bolt', 'happy');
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
        await w.dialogue.say('The sensor is glowing! You bent light around a room. That is basically a superpower.', 'bolt', 'happy');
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
      await w.dialogue.say([
        'This door needs a fuse, and the box is empty. There must be a spare somewhere...',
        'Cadet, the core fragment bonded with YOU. I think it lets you see things that are hidden. It is called STAR SIGHT.',
        'Hold SHIFT (or the right mouse button) and look around!',
      ], 'bolt');
      G.setFlag('sightUnlocked');
      G.log.add('star_sight');
    },
    on: {
      async 'seen:fuse_pickup'(w) { await w.dialogue.say('There! Tucked under the vent! Star Sight is amazing.', 'bolt', 'surprised'); },
      async 'seen:coolant_pickup'(w) { await w.dialogue.say('A coolant cell behind that crate! Your eyes are sharp, Cadet. That could cool down something hot.', 'bolt', 'happy'); },
      async fusebox(w) {
        if (G.flag('fuseInstalled')) return w.dialogue.say('The fuse is humming happily.');
        if (!G.inventory.has('fuse')) return w.dialogue.say('The fuse slot is empty. A fuse should be hiding somewhere in here.');
        G.inventory.remove('fuse');
        G.setFlag('fuseInstalled');
        G.xp.gain(10, 'Fuse installed');
        w.sparkle(w.objs.get('fusebox').x, w.objs.get('fusebox').y, 0x5cf2a1, 14);
        await w.dialogue.say('Click! The door to Market Row is powered.');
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
        await w.dialogue.say(['Market Row! Usually it is full of music and noodle smells.', 'Tally runs the gate to Security. We need to get through there to reach the Hydro Gardens.'], 'bolt');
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
        await w.dialogue.say(['Bzzt? Bzzt!', '(A tiny robo-pup wags its antenna. Its tag says SPROCKET. It follows you happily.)'], null);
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
      if (once('trophyIntro')) await w.dialogue.say(['The Trophy Hall! Every pedestal is for something kind or clever someone did.', 'The empty ones have little hints. Maybe we can fill them!'], 'bolt', 'happy');
    },
  },

  // ------------------------------------------------------------------ SECURITY
  security: {
    music: 'hub_dark',
    objective: () => (!G.flag('wardenCalmed') ? 'Calm the security drone' : 'Enter the Hydro Gardens'),
    hints: () => (!G.flag('wardenCalmed') ? ['That drone is not mean. It is scared and confused.', 'In the encounter, use SCAN first to learn what it needs. Then ACT or give an ITEM.', 'Scan it, then Show your ID badge, Speak calmly, or give it the Coolant Cell if you found one.'] : null),
    setup(w) {
      const d = w.objs.get('warden');
      if (G.flag('wardenCalmed')) d.sprite.setTint(0x9fe4ff);
      else w.tweens.add({ targets: d.sprite, y: d.sprite.y - 3, duration: 300, yoyo: true, repeat: -1 });
    },
    async enter(w) {
      if (once('securityIntro')) await w.dialogue.say(['Uh oh. That is WARDEN-9, a security drone. Its alarm got stuck in the blackout.', 'It thinks EVERYONE is an intruder. We do not fight here. We help! Walk up to it.'], 'bolt', 'worried');
    },
    on: {
      async 'talk:warden'(w) {
        if (G.flag('wardenCalmed')) return w.dialogue.say(['ALL CLEAR. HAVE A NICE DAY, CADET ${name}.', '(Its visor glows a calm blue. It does a tiny happy spin.)'], 'warden', 'happy');
        const res = await w.startEncounter('warden9');
        if (res.calmed) {
          G.setFlag('wardenCalmed');
          G.log.add('warden9');
          G.state.stats_counters.encounters++;
          G.trophies.earn('peacekeeper');
          w.objs.get('warden').sprite.setTint(0x9fe4ff);
          w.tweens.killTweensOf(w.objs.get('warden').sprite);
          await w.dialogue.say(['REBOOT COMPLETE. ...OH. I AM SO SORRY. I THOUGHT YOU WERE A SPACE PIRATE.', 'GARDENS DOOR: UNLOCKED. THANK YOU FOR BEING PATIENT WITH ME.'], 'warden', 'happy');
          w.refreshDoors();
        } else if (res.retreat) {
          await w.dialogue.say('Good idea to take a breather. We can try again whenever you are ready.', 'bolt');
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
        await w.dialogue.say(['The air is thin in here! See the OXYGEN bar at the top left? It goes down slowly.', 'If it runs low, refill at the green O2 station. And if it ever runs out, do not worry: I will carry you back. I am stronger than I look!'], 'bolt', 'worried');
        G.log.add('oxygen');
      }
    },
    on: {
      'talk:fennimore': (w) => w.talkTo('fennimore'),
      async 'garden_flow:solved'(w) {
        G.xp.gain(40, 'Air restored');
        G.state.stationPower = Math.max(G.state.stationPower, 2);
        await w.dialogue.say(['Ahhh. Smell that? Fresh air! The plants are cheering. Quietly. Because they are plants.', 'The Ice Dock is open to the north. Captain Orra lives there.'], 'bolt', 'happy');
      },
      async 'seen:chamber_hatch'(w) { await w.dialogue.say('A hidden hatch! Those lead to puzzle chambers. Totally optional, totally fun.', 'bolt', 'surprised'); },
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
        await w.dialogue.say('CHAMBER COMPLETE! You found a FOCUS LENS: +1 PERCEPTION while you carry it.', 'bolt', 'happy');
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
    objective: () => (!G.flag('beam_ice_trial_2_beam') ? 'Trial 2: light BOTH crystals' : 'Go through the melted ice wall'),
    hints: () => (!G.flag('beam_ice_trial_2_beam') ? ['The ice crystal SPLITS light: part goes straight, part turns.', 'Turn the splitter so one beam goes up. Then slide the mirror into the other beam.', 'Turn the splitter once. Push the mirror RIGHT, then UP. It stops under the rock.'] : null),
    async enter(w) { if (once('orraT2')) await w.dialogue.say('You learn quickly, little cadet. This crystal splits light in two. Two paths. Both matter.', 'orra'); },
    on: {
      reset: (w) => w.goTo('ice_trial_2', 'default'),
      'talk:orra': (w) => w.talkTo('orra_hint'),
      async 'beam:beam'(w) { G.xp.gain(25, 'Second Reflection'); await w.talkTo('orra_q2'); },
    },
  },
  ice_trial_3: {
    music: 'ice',
    objective: () => (!G.flag('beam_ice_trial_3_beam') ? 'Final trial: light all THREE crystals' : 'Talk to Captain Orra'),
    hints: () => (!G.flag('beam_ice_trial_3_beam') ? ['Two splitters and one sliding mirror. Each crystal on the floor needs its own beam.', 'Both splitters need to send light DOWN as well as straight.', 'Turn both splitters once. Then push the mirror RIGHT to the wall and UP until the rock stops it.'] : null),
    async enter(w) { if (once('orraT3')) await w.dialogue.say('The last reflection. Three lights. Take your time. The ice is patient. So am I.', 'orra'); },
    on: {
      reset: (w) => w.goTo('ice_trial_3', 'default'),
      'talk:orra': (w) => (G.flag('beam_ice_trial_3_beam') ? w.fire('orra_final') : w.talkTo('orra_hint')),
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
        w.scene.start('LevelComplete', { level: 1 });
      },
    },
  },
};

// ------------------------------------------------------------------ REC DECK (between Level 2 and 3)
LEVEL1_ROOMS.rec_deck = {
  music: 'market',
  objective: () => (!G.flag('vexoJoined') ? 'Beat Vexo at Zero-G Tennis (talk to Vexo)' : 'Take the shuttle to The Maw\'s Edge (terminal, top left)'),
  hints: () => (!G.flag('vexoJoined')
    ? ['Vexo is the four-armed alien by the court. Talk to Vexo to play.', 'Swing EARLY for cross-court, LATE for down the line. Watch the ball\'s SHADOW.', 'Stay near the middle and swing just before the ball reaches you. Hitting a gold star target wins the point instantly!']
    : null),
  async enter(w) {
    const t = w.tennisResult;
    if (t) {
      w.tennisResult = null;
      if (t.won && t.mode === 'legend') {
        if (!G.trophies.has('legend')) G.trophies.earn('legend');
        return w.dialogue.say('LEGEND MODE... defeated?! You are the real legend, partner!', 'vexo', 'surprised');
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
      if (t.mode === 'practice') return w.dialogue.say('Good practice! TR-41N says you are "ACCEPTABLY BOUNCY." That is a compliment.', 'bolt', 'happy');
      if (!t.won) {
        const losses = (G.flag('tennisLosses') ?? 0) + 1;
        G.setFlag('tennisLosses', losses);
        const tips = [
          'Tip: watch the SHADOW on the ground, not the ball. The shadow shows where it really is.',
          'Tip: swing a little EARLY to send the ball cross-court, away from Vexo.',
          'Tip: aim for the gold stars on Vexo\'s side. Landing on one wins the point instantly!',
          'Tip: in LOW GRAVITY the ball floats slower. Wait for it!',
          'Tip: if Orra is with us, press F once per game to slow the ball with FROST.',
        ];
        await w.dialogue.say(['Close match! Vexo is REALLY good. But you are getting better!', tips[(losses - 1) % tips.length]], 'bolt', 'neutral');
        if (losses >= 3 && !G.flag('practiceUnlocked')) { G.setFlag('practiceUnlocked'); await w.dialogue.say('Psst: you can now ask Vexo to let you warm up against the training robot first.', 'bolt'); }
        return;
      }
    }
    if (once('recIntro')) await w.dialogue.say(['Haven Ring\'s Rec Deck! The lights are back on and people are out again. Look how happy everyone is!', 'Vexo the tennis champion has the navigation chip we need to reach The Maw. Let\'s say hi!'], 'bolt', 'happy');
  },
  on: {
    'talk:vexo': (w) => w.talkTo('vexo'),
    'talk:pip': (w) => w.dialogue.say(G.flag('pipHappy') ? 'Sprocket and I are here to cheer for you! GO CADET GO!' : 'I came to watch the tennis! Have you seen my robo-pup Sprocket? He likes Market Row...', 'pip', 'happy'),
    'talk:ondo': (w) => w.dialogue.say(G.flag('ondoThanked') ? 'Victory noodles are ready whenever you win! Extra spice!' : 'No spice, no noodles... but I can still cheer!', 'ondo', 'happy'),
    async start_tennis(w) { w.scene.start('TennisScene', { mode: 'match', from: 'Level1' }); },
    async start_practice(w) { w.scene.start('TennisScene', { mode: 'practice', from: 'Level1' }); },
    async start_legend(w) { w.scene.start('TennisScene', { mode: 'legend', from: 'Level1' }); },
    async 'seen:band'(w) { await w.dialogue.say('A sweatband, glowing in Star Sight! It must be Vexo\'s lucky one.', 'bolt', 'surprised'); },
    async launch_maw(w) {
      if (!G.inventory.has('nav_chip')) return w.dialogue.say('SHUTTLE TERMINAL: Route to The Maw\'s Edge requires a NAVIGATION CHIP.');
      await w.dialogue.say(['Route loaded. Destination: THE MAW\'S EDGE.', 'This is it, Cadet. Wherever the last shards are hiding, we find them together.'], 'bolt');
      G.state.location = { level: 'Level3', room: 'maw_hangar', spawn: 'default' };
      G.saves.save('auto');
      w.scene.start('LevelTitle', { level: 3, name: "THE MAW'S EDGE", next: { scene: 'Level3', room: 'maw_hangar' } });
    },
  },
};

// Make WP available to scripts that need prop frames.
export { WP };
