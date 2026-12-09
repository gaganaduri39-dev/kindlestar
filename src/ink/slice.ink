// slice.ink — all spoken lines for the vertical slice.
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
P-power fault. Rebooting... Cadet? You are awake. Good.
# speaker: wren
I am WREN. I run this station. Most of me, anyway. The storm took the rest.
# speaker: wren
It is dark because the power grid is down. The breaker cabinet is in the power bay: lower deck, far right. Walk with A and D. Use the ladder with W and S. Press E to use things.
-> END

=== window ===
# speaker: wren
See the brightest star, low on the left? That is the Sun. From here it is only a star: about fourteen thousand times dimmer than it looks from Earth.
# speaker: wren
And the violet one. That was not there yesterday.
~ log("sun_is_a_star")
-> END

=== air_offline ===
# speaker: wren
The air loop is offline, and so is everything else. We have hours of good air, not days. One problem at a time, Cadet. Power first.
-> END

=== air_done ===
# speaker: wren
Carbon dioxide is falling. I have stopped rehearsing how to tell the Commander.
-> END

=== science_power ===
# speaker: science
A radioisotope generator turns the heat of decaying plutonium-238 into electricity. It needs no sunlight, which is why the Voyager probes carry them.
# speaker: science
Voyager launched with about 470 watts and loses about 4 watts every year. You cannot make more. You can only choose what gets it.
~ log("rtg_power")
-> END

=== science_air ===
# speaker: science
Lithium hydroxide reacts with carbon dioxide and locks it away as lithium carbonate. A used canister is heavier, because the carbon dioxide is still inside it.
# speaker: science
In 1970 the crew of Apollo 13 fitted square canisters to a round socket with a plastic bag, a card cover, a suit hose and tape.
~ log("lioh_scrubbing")
-> END

=== panel_done ===
# speaker: wren
Lights. Fans. And me. Thank you, Cadet. I can think again.
# speaker: wren
Now I can also read the air sensors, and I wish I could not. Carbon dioxide is climbing. Life support is on this deck, to the left.
-> END

=== console_air_first ===
# speaker: wren
The receiver is picking something up. Something that is not ours. But breathe first, Cadet. Life support, lower deck.
-> END

=== console_locked ===
# speaker: wren
The console has no power. Nothing does. The breaker cabinet is in the power bay, down the ladder.
-> END

=== signal_found ===
# speaker: wren
There is something in the static, Cadet. It is faint, and our own torn antenna is humming right beside it.
# speaker: wren
Tune the receiver. Choose where to listen, and how long each slice of listening is. Find it.
-> END

=== science_spectrogram ===
# speaker: science
A spectrogram cuts a signal into short windows and measures the frequencies in each one. A short window shows WHEN something happened but blurs its frequency. A long window does the opposite.
# speaker: science
The picture you tuned was computed from the signal itself, live. Nothing was drawn in advance.
~ log("spectrogram")
-> END

=== console_intro ===
# speaker: wren
Groups of pulses, on the hydrogen line, and each group comes with a shape. One, two, three. Then five, seven, eleven.
# speaker: wren
I have opened a Lexicon for you. Write what you think each shape means. I will only know a page is right when all of it is right.
-> END

=== commander_busy ===
# speaker: commander
Not now, Cadet. I have a station to keep alive. Unless you know what that signal is?
-> END

=== commander_done ===
# speaker: commander
You made your case. Now go and listen. Carefully.
-> END

=== debate ===
~ answered = 0
# speaker: commander
Cadet. I'm taking the dish offline. That signal started minutes after the storm. Tell me why I shouldn't.
-> claim1

= claim1
# speaker: commander
# claim: 1
Claim one. It's noise. Our own antenna, torn up and ringing.
+ [Press: "How do you know it's ours?"]
    # speaker: commander
    Half the array is gone. Broken things make noise. That's the simple answer.
    -> claim1
* {has("spectrogram_capture")} [Present: Spectrogram capture]
    # speaker: cadet
    Here is our antenna's hum. And here, beside it, is the signal. Two different things. One of them is not ours.
    # speaker: commander
    ...Side by side. All right. It's not the antenna.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim2
* {has("counting_pattern")} [Present: Counting pattern]
    # speaker: cadet
    It counts, Commander. One pulse. Two. Three. A broken antenna doesn't count.
    # speaker: commander
    ...No. It doesn't.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim2
* {has("power_audit")} [Present: Power audit]
    # speaker: commander
    That tells me what it costs to hear. Not what it is.
    ~ trust("commander", -5)
    -> claim1
+ [Let it go]
    -> claim2

= claim2
# speaker: commander
# claim: 2
Claim two. Then it's natural. A pulsar. They tick like clocks out here.
+ [Press: "Do pulsars change their count?"]
    # speaker: commander
    No. They tick evenly. That's what makes them pulsars.
    -> claim2
* {has("prime_sequence")} [Present: Prime sequence]
    # speaker: cadet
    This one doesn't tick evenly. Five. Seven. Eleven. Primes. Nothing natural counts in primes.
    # speaker: commander
    Primes. Somebody chose those numbers.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> claim3
* {has("counting_pattern")} [Present: Counting pattern]
    # speaker: commander
    A clock counts too, Cadet. One, two, three. That proves nothing.
    ~ trust("commander", -5)
    -> claim2
+ [Let it go]
    -> claim3

= claim3
# speaker: commander
# claim: 3
Claim three. Say you're right. Then something out there is talking, and I have four people and a cracked hull. Listening is a risk.
* {has("power_audit")} [Present: Power audit]
    # speaker: cadet
    The receiver draws sixty watts of our three hundred. Listening costs us almost nothing. Not listening costs us the only facts we have.
    # speaker: commander
    Sixty watts. You checked.
    ~ trust("commander", 10)
    ~ xp(15, "Evidence used")
    ~ answered = answered + 1
    -> verdict
* [@check:d1_empathy:EMPATHY:Medium@ "You're scared for us. I get it."]
    { check("d1_empathy", "EMPATHY", "Medium"):
        # speaker: commander
        ...Yes. I am. Four people, and it's my name on the door.
        # speaker: commander
        All right. You see it. That counts for something.
        ~ trust("commander", 15)
        ~ answered = answered + 1
        -> verdict
    - else:
        # speaker: commander
        Don't manage me, Cadet. Bring me facts.
        ~ trust("commander", -5)
    }
    -> claim3
+ [That's all I have]
    -> verdict

= verdict
{ answered >= 2:
    # speaker: commander
    The dish stays on. Supervised. You listen, you log everything, and you tell me first.
    ~ set("replyApproved")
- else:
    # speaker: commander
    Not enough. The dish goes offline. That's my decision, and I'm sorry.
    # speaker: sato
    (quietly) The lab receiver is still warm, Cadet. Come and find me.
    ~ set("replyViaLab")
}
~ set("debateDone")
~ ensure_level(2)
-> END
