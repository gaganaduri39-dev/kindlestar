// story.ink — every spoken line in the game, level by level.
// The game binds these EXTERNAL functions to the store (see src/dialogue/inkRunner.ts),
// so Ink reads and changes the real game state and never keeps its own copy.
EXTERNAL has(card)
EXTERNAL trust(who, delta)
EXTERNAL xp(amount, reason)
EXTERNAL check(id, stat, difficulty)
EXTERNAL set(name)
EXTERNAL flagged(name)
EXTERNAL ensure_level(level)
EXTERNAL log(id)

VAR answered = 0

=== wake ===
# speaker: wren
...Cadet? You're awake. Good.
# speaker: wren
A storm knocked the power out, and the mission clock is running. The breakers are in the Power Bay, bottom right.
# speaker: wren
%PERK%
# speaker: wren
W, A, S and D to walk. E to use things. Follow the arrow.
-> END

=== window ===
# speaker: wren
That bright star is the Sun. We're a long way out.
# speaker: wren
The purple one is new.
~ log("sun_is_a_star")
-> END

=== air_offline ===
# speaker: wren
No power, no air pumps. Breakers first.
-> END

=== air_done ===
# speaker: wren
The air's clearing. We can breathe.
-> END

=== science_power ===
# speaker: science
This station runs on a radioisotope generator, like the Voyager probes. It makes a fixed amount of power, so you choose what gets it.
~ log("rtg_power")
-> END

=== science_air ===
# speaker: science
Lithium hydroxide soaks up carbon dioxide. Apollo 13's crew fitted a square canister to a round socket with a bag, a hose and tape.
~ log("lioh_scrubbing")
-> END

=== panel_done ===
# speaker: wren
Lights! And me. Thanks.
# speaker: wren
Bad news: the air's going stale. Life support is on this deck, to the left.
-> END

=== console_locked ===
# speaker: wren
Nothing works without power. The breakers are in the Power Bay.
-> END

=== console_air_first ===
# speaker: wren
The radio's picking something up. Fix the air first.
-> END

=== signal_found ===
# speaker: wren
Something's in the static. Tune the radio and find it.
-> END

=== science_spectrogram ===
# speaker: science
That picture was worked out live from the signal. A short slice shows when a sound happened. A long slice shows its pitch. Never both.
~ log("spectrogram")
-> END

=== console_intro ===
# speaker: wren
It's counting. And every count comes with a sign.
# speaker: wren
I've opened a Lexicon. Tell me what the signs mean.
-> END

=== commander_busy ===
# speaker: commander
Not now, Cadet. Unless you know what that signal is.
-> END

=== commander_done ===
# speaker: commander
{&Go and listen. Carefully.|Report what you find, not what you hope.|You did well with the power. Don't let it go to your head.}
-> END

=== debate ===
~ answered = 0
# speaker: commander
I'm shutting the dish off, Cadet. Change my mind.
-> claim1

= claim1
# speaker: commander
# claim: 1
It's just noise from our broken antenna.
* {has("power_audit")} [Show: Power audit]
    # speaker: commander
    That's what it costs. Not what it is.
    ~ trust("commander", -5)
    -> claim1
* {has("spectrogram_capture")} [Show: Spectrogram capture]
    # speaker: cadet
    Here's our antenna's hum. The signal sits beside it. It's not ours.
    # speaker: commander
    ...All right. Not the antenna.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim2
* {has("counting_pattern")} [Show: Counting pattern]
    # speaker: cadet
    It counts. One, two, three. Noise doesn't count.
    # speaker: commander
    ...No. It doesn't.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim2
+ [Say nothing]
    -> claim2

= claim2
# speaker: commander
# claim: 2
Then it's natural. A pulsar.
* {has("counting_pattern")} [Show: Counting pattern]
    # speaker: commander
    A clock counts too.
    ~ trust("commander", -5)
    -> claim2
* {has("prime_sequence")} [Show: Prime sequence]
    # speaker: cadet
    Pulsars tick evenly. This says hello with one, then counts only primes: two, three, five, seven, eleven.
    # speaker: commander
    Somebody picked those numbers.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim3
+ [Say nothing]
    -> claim3

= claim3
# speaker: commander
# claim: 3
Fine. Something's talking. I've got four people and a cracked hull.
* {has("power_audit")} [Show: Power audit]
    # speaker: cadet
    Listening costs sixty watts. We can afford to listen.
    # speaker: commander
    Sixty watts. You checked.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> verdict
* [@check:d1_empathy:EMPATHY:Medium@ "You're scared for us. I get it."]
    { check("d1_empathy", "EMPATHY", "Medium"):
        # speaker: commander
        ...Yeah. I am. Okay.
        ~ trust("commander", 15)
        ~ answered = answered + 1
        -> verdict
    - else:
        # speaker: commander
        Don't handle me, Cadet.
        ~ trust("commander", -5)
    }
    -> claim3
+ [That's all I've got]
    -> verdict

= verdict
# claim: 0
{ answered >= 2:
    # speaker: commander
    The dish stays on. You listen, you log it, you tell me first.
    ~ set("replyApproved")
- else:
    # speaker: commander
    Not enough. The dish goes off. Sorry.
    # speaker: sato
    (quietly) The lab radio still works, Cadet. Come and find me.
    ~ set("replyViaLab")
}
~ set("debateDone")
~ ensure_level(2)
-> END

// ---------------------------------------------------------------- LEVEL 1: the reply
=== reply_ready ===
# speaker: wren
The Commander says we may answer. Send it the next number in its count.
-> END

=== reply_sato ===
# speaker: sato
The dish is off, but my lab radio isn't. Send it the next number in its count, Cadet.
-> END

// ---------------------------------------------------------------- LEVEL 2: HANDSHAKE
=== l2_start ===
# speaker: wren
New message. This one isn't a count. It's one long line of ones and zeros.
-> END

=== science_bitmap ===
# speaker: science
In 1974 we sent a message like this from Arecibo: 1,679 bits. That is 23 times 73, two primes, so it only makes a picture one way.
~ log("arecibo")
-> END

=== l2_radiation ===
# speaker: sato
A ship full of seeds. It isn't an invasion. It's a lifeboat.
# speaker: juno
Hold that thought. Do you hear that? The dosimeter.
# speaker: wren
Cadet! The storm tore our water wall. Radiation is getting into the bunks.
# speaker: wren
The tanks are in life support. Slide them back into the gap.
-> END

=== wall_later ===
# speaker: wren
The tanks can wait a minute. Read the message first.
-> END

=== wall_done ===
# speaker: wren
The wall is holding. Everyone can sleep.
# speaker: juno
Sleep? That thing showed us a cracked hull. It's a lifeboat, and it's sinking.
# speaker: sato
Then it's asking for help. We're the only ones close enough to hear.
* [Juno is right to be careful.]
    # speaker: juno
    Careful keeps us breathing. Thanks, Cadet.
    ~ trust("juno", 5)
* [Sato is right. It asked us.]
    # speaker: sato
    It did. And we answered once already.
    ~ trust("sato", 5)
* [@check:wall_both:EMPATHY:Medium@ "You're both scared of getting this wrong."]
    { check("wall_both", "EMPATHY", "Medium"):
        # speaker: juno
        ...Yeah. That's it exactly.
        ~ trust("juno", 5)
        ~ trust("sato", 5)
    - else:
        # speaker: sato
        Maybe. Let's sleep on it.
    }
-
-> END

=== science_shelter ===
# speaker: science
Water is full of hydrogen, and hydrogen is good at stopping radiation. Out here, past the Sun's bubble, the radiation is cosmic rays from the galaxy.
~ log("cosmic_rays")
-> END

=== look_locker ===
# speaker: wren
Your locker. One photo inside: your family at the launch, waving. They are a long way off now.
~ xp(5, "Curious")
~ set("lookLocker")
-> END

=== look_bunk ===
# speaker: wren
Dr. Sato's bunk. A star chart taped to the wall, every pulsar circled. She has been listening for years.
~ xp(5, "Curious")
~ set("lookBunk")
-> END

=== look_beans ===
# speaker: wren
Juno's beans. Four years of careful watering. They don't know the power is out.
~ xp(5, "Curious")
~ set("lookBeans")
-> END

=== look_board ===
# speaker: wren
The duty board. Today's line, in the Commander's handwriting: LISTEN FIRST.
~ xp(5, "Curious")
~ set("lookBoard")
-> END

=== dark_call ===
# speaker: commander
Cadet, is that you moving out there? Good. Follow the arrow to the Power Bay.
* [On my way, Commander.]
    # speaker: commander
    That's what I like to hear.
    ~ trust("commander", 5)
    ~ set("saidOnMyWay")
* [@check:dark_calm:COMPOSURE:Easy@ "The dark doesn't scare me."]
    { check("dark_calm", "COMPOSURE", "Easy"):
        # speaker: commander
        Steady voice. Good. I'll remember that.
        ~ trust("commander", 10)
        ~ set("steadyVoice")
    - else:
        # speaker: commander
        Your voice says otherwise. That's all right. Keep walking.
        ~ set("shakyVoice")
    }
-
~ set("darkCall")
-> END

=== juno_lights ===
# speaker: juno
Ha! Lights! Who showed you how to balance a breaker board?
* [I counted the load first.]
    # speaker: juno
    A cadet who counts. I like you already.
    ~ trust("juno", 5)
* [@check:juno_thanks:EMPATHY:Easy@ "You kept us alive in the dark."]
    { check("juno_thanks", "EMPATHY", "Easy"):
        # speaker: juno
        ...Huh. Nobody ever says that to the engineer. Thanks, kid.
        ~ trust("juno", 10)
    - else:
        # speaker: juno
        Don't butter me up. Go fix the air.
    }
* [Lucky guess.]
    # speaker: juno
    Lucky. Sure. Don't get lucky near my generator.
-
-> END

=== check_juno ===
# speaker: juno
That wall cost me my last spare hose. And now Sato wants to dock with that thing.
* [You're right to worry.]
    # speaker: juno
    Thank you. Somebody had to say it.
    ~ trust("juno", 5)
* [Let's hear her out first.]
    # speaker: juno
    Fine. But I'm bringing my checklist.
    ~ trust("sato", 5)
-
~ set("junoChecked")
-> END

=== ask_sato ===
# speaker: sato
We send it the route. It's lost, Cadet. I know what lost feels like out here.
* [Then we'll send it.]
    # speaker: sato
    Say that to the Commander. Exactly like that.
    ~ trust("sato", 5)
* [It's the Commander's call.]
    # speaker: sato
    Then help her make the right one.
-
~ set("heardSato")
-> END

=== ask_juno ===
# speaker: juno
Sixty watts for the dish means the heater stays off again. I'm the one who freezes.
* [I'll take the cold shift with you.]
    # speaker: juno
    ...Okay. Then I'd want somebody to do it for me, too.
    ~ trust("juno", 5)
* [It's one night, Juno.]
    # speaker: juno
    It's always one night.
-
~ set("heardJuno")
-> END

=== sato_idle ===
# speaker: sato
{&Do you hear it, Cadet? Somebody is out there. Somebody!|Every sign you decode, I write down twice. In case we lose power again.|My seedlings like the new light. Look, the tall one leans toward the window.|If it's counting, it can be counted back to. That's all a language is, to start with.}
-> END

=== juno_idle ===
# speaker: juno
{&If it holds air, I'm happy. Don't touch anything.|That generator is older than you. Be nice to it.|I patched the hull with tape. Twice. Don't tell the Commander.|Sixty watts here, sixty there. It adds up, you know.}
-> END

=== table_idle ===
# speaker: wren
The chart table. We'll need it when we know where that thing is going.
-> END

=== commander_wait ===
# speaker: commander
{&Bring me something I can act on, Cadet.|Evidence, Cadet. Not feelings.|Four people, one hull. That's what I'm weighing.}
-> END

=== debate2 ===
~ answered = 0
# speaker: sato
It's a ship full of seeds, and it's broken. We dock with it and help. Now!
# speaker: juno
Dock? My hull is held together with tape. No.
-> d2_sato

= d2_sato
# speaker: sato
# claim: 1
It can't hurt us. It's the find of the century!
* {has("broken_carrier")} [Show: Broken carrier]
    # speaker: cadet
    It's cracked open, Doctor. Docking with a wreck could crack us too.
    # speaker: sato
    ...Fine. That's fair.
    ~ trust("juno", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> d2_juno
* {has("prime_sequence")} [Show: Prime sequence]
    # speaker: juno
    Clever isn't the same as safe.
    ~ trust("juno", -5)
    -> d2_sato
+ [Say nothing]
    -> d2_juno

= d2_juno
# speaker: juno
# claim: 2
Then we do nothing. It's not our problem.
* {has("wall_fixed")} [Show: Water wall]
    # speaker: cadet
    An hour ago we were the broken ones. Somebody fixed us.
    # speaker: juno
    ...Low blow, Cadet. True, though.
    ~ trust("sato", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> d2_verdict
* [@check:d2_calm:COMPOSURE:Medium@ "Nobody docks. We send the repair drone."]
    { check("d2_calm", "COMPOSURE", "Medium"):
        # speaker: juno
        The drone. ...Okay. The drone I can live with.
        ~ trust("juno", 10)
        ~ trust("sato", 10)
        ~ answered = answered + 1
        -> d2_verdict
    - else:
        # speaker: juno
        You sound as scared as I am, kid.
    }
    -> d2_juno
+ [That's all I've got]
    -> d2_verdict

= d2_verdict
# claim: 0
{ answered >= 2:
    # speaker: sato
    The drone, then. It goes, we stay. Juno?
    # speaker: juno
    Deal.
    ~ set("droneSent")
- else:
    # speaker: juno
    We stay put. End of talk.
    # speaker: sato
    (quietly) I'll point the cameras at it anyway.
}
~ set("debate2Done")
~ ensure_level(3)
-> END

// ---------------------------------------------------------------- LEVEL 3: TRAJECTORY
=== l3_start ===
{ flagged("steadyVoice"):
    # speaker: commander
    Day one, in the dark, you told me you weren't scared. I need that voice today.
}
{ flagged("shakyVoice"):
    # speaker: commander
    Day one your voice shook in the dark. Listen to you now, Cadet.
}
{ flagged("saidOnMyWay"):
    # speaker: commander
    Day one you said "on my way" and you were. Same again today, Cadet.
}
# speaker: wren
More pictures came in overnight. These ones look like... us.
# speaker: wren
And one pair of signs keeps coming back. The Commander reads it as YOU. DANGER.
-> END

=== l3_twist ===
# speaker: wren
WE DANGER. Not YOU DANGER.
# speaker: wren
Cadet. It isn't threatening us. It's asking for help.
-> END

=== table_intro ===
# speaker: wren
It can't reach its star on the fuel it has. But if it falls past Neptune, Neptune will throw it the rest of the way.
-> END

=== table_wait ===
# speaker: wren
We don't know what it wants yet. Finish the Lexicon first.
-> END

=== science_route ===
# speaker: science
A gravity assist borrows a little of a planet's motion. Voyager 2 used Neptune this way in 1989.
~ log("gravity_assist")
-> END

=== compose_intro ===
# speaker: sato
Here's what we'd say. Now put it in its signs, Cadet, the way it taught you.
-> END

=== compose_done ===
# speaker: wren
WE HELP YOU HOME. In its own words.
# speaker: wren
Ask the others what they think. Then take it to the Commander.
-> END

=== route_done ===
# speaker: wren
Three hundred and forty years. We'll never see it arrive.
# speaker: wren
Now we write it a reply. At the console, in its own signs.
-> END

=== debate3 ===
~ answered = 0
# speaker: commander
Everyone's listening, Cadet. Tell us what we do.
-> d3_a

= d3_a
# speaker: commander
# claim: 1
It said DANGER. And it said YOU. That's a threat.
* {has("we_danger")} [Show: WE DANGER]
    # speaker: cadet
    It says WE danger. It's the one in trouble.
    # speaker: commander
    ...It's calling for help.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> d3_b
* {has("broken_carrier")} [Show: Broken carrier]
    # speaker: commander
    Broken things can still be dangerous.
    ~ trust("commander", -5)
    -> d3_a
+ [Say nothing]
    -> d3_b

= d3_b
# speaker: juno
# claim: 2
Helping costs power we don't have.
* {has("route_plan")} [Show: Route home]
    # speaker: cadet
    One short message. Sixty watts.
    # speaker: juno
    Sixty watts. Okay. I can do sixty.
    ~ trust("juno", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> d3_c
+ [Say nothing]
    -> d3_c

= d3_c
# speaker: sato
# claim: 3
Then bring it aboard! Think what we could learn!
* {has("broken_carrier")} [Show: Broken carrier]
    # speaker: cadet
    It's a seed ship, Doctor. It doesn't need a lab. It needs a way home.
    # speaker: sato
    ...A way home. Yes.
    ~ trust("sato", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> d3_end
* [@check:d3_empathy:EMPATHY:Medium@ "You want to keep it. I get it."]
    { check("d3_empathy", "EMPATHY", "Medium"):
        # speaker: sato
        I do. But it was never mine to keep.
        ~ trust("sato", 15)
        ~ answered = answered + 1
        -> d3_end
    - else:
        # speaker: sato
        Don't tell me what I want.
    }
    -> d3_c
+ [That's all I've got]
    -> d3_end

= d3_end
# claim: 0
{ answered >= 2:
    # speaker: commander
    You've made your case. It's your call, Cadet.
- else:
    # speaker: commander
    I'm not convinced. We don't send anything. But you choose how we leave it.
}
+ {answered >= 2} [Send it the route home]
    ~ set("endingGuide")
    -> END
+ [Record everything and keep our distance]
    ~ set("endingWitness")
    -> END
+ [Close the channel]
    ~ set("endingSilence")
    -> END
