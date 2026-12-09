// slice.ink — every spoken line in Level 1 so far.
// The game binds these EXTERNAL functions to the store (see src/dialogue/inkRunner.ts),
// so Ink reads and changes the real game state and never keeps its own copy.
EXTERNAL has(card)
EXTERNAL trust(who, delta)
EXTERNAL xp(amount, reason)
EXTERNAL check(id, stat, difficulty)
EXTERNAL set(name)
EXTERNAL ensure_level(level)
EXTERNAL log(id)

VAR answered = 0

=== wake ===
# speaker: wren
...Cadet? You're awake. Good.
# speaker: wren
The power's out. The breakers are downstairs, far right.
# speaker: wren
A and D to walk. W and S on the ladder. E to use things.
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
# speaker: science
The red line on that gauge is real: NASA's limit is 3 mmHg, averaged over an hour.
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
Nothing works without power. Breakers are downstairs.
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
It's counting. And every count comes with a shape.
# speaker: wren
I've opened a Lexicon. Tell me what the shapes mean.
-> END

=== commander_busy ===
# speaker: commander
Not now, Cadet. Unless you know what that signal is.
-> END

=== commander_done ===
# speaker: commander
Go and listen. Carefully.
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
* {has("power_audit")} [Show: Power audit]
    # speaker: commander
    That's what it costs. Not what it is.
    ~ trust("commander", -5)
    -> claim1
+ [Say nothing]
    -> claim2

= claim2
# speaker: commander
# claim: 2
Then it's natural. A pulsar.
* {has("prime_sequence")} [Show: Prime sequence]
    # speaker: cadet
    Pulsars tick evenly. This sends five, seven, eleven. Primes.
    # speaker: commander
    Somebody picked those numbers.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim3
* {has("counting_pattern")} [Show: Counting pattern]
    # speaker: commander
    A clock counts too.
    ~ trust("commander", -5)
    -> claim2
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
