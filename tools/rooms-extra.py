"""
rooms-extra.py: the Rec Deck (tennis quest hub room) and Level 3 "THE MAW'S EDGE".
Run: python3 tools/rooms-extra.py
"""
import os
src = open(os.path.join(os.path.dirname(__file__), 'rooms-level1.py')).read()
helpers = src.split('# ---------------------------------------------------------------- DOCKING BAY')[0]
grid_helpers = src.split('# ---------------------------------------------------------------- helpers for grid-built rooms')[1].split('# ---------------------------------------------------------------- HYDRO GARDENS')[0]
exec(helpers + grid_helpers)

# ---------------------------------------------------------------- REC DECK (Haven Ring) — tennis quest
r = blank(32, 14, '_', {5: 'W', 12: 'W', 19: 'W', 26: 'W'})
for x in range(14, 30):
    r[2][x] = '"'; r[3][x] = '"'
for (x, y, ch) in [(4, 10, 'j'), (21, 5, 'x'), (21, 7, 'c'), (28, 11, 'b'), (2, 3, 'S'), (8, 3, 'k'), (12, 10, 'p'), (30, 6, 'q'), (10, 7, 'i'), (6, 7, 'm')]:
    put(r, x, y, ch)
room('rec_deck', 'Rec Deck', 'market', done(r), {
    "j": {"type": "spawn", "name": "default", "floor": "_"},
    "c": {"type": "spawn", "name": "court", "floor": "_"},
    "x": {"type": "npc", "name": "vexo", "sprite": "vexo", "floor": "_"},
    "b": {"type": "pickup", "name": "band", "item": "sweatband", "sightTier": 1, "label": "Take", "xp": 15, "reason": "Found the lucky sweatband", "floor": "_"},
    "S": {"type": "terminal", "name": "shuttle_maw", "label": "Shuttle", "event": "launch_maw", "floor": "_"},
    "k": {"type": "sign", "name": "court_sign", "label": "Read", "text": "ZERO-G TENNIS ARENA. Champion: VEXO (undefeated, 300 years). Challengers welcome! (Please, someone, anyone.)", "floor": "_"},
    "p": {"type": "decor", "name": "plant", "kind": "plant", "floor": "_"},
    "q": {"type": "sign", "name": "juna_note", "label": "Read", "text": "A navigator's note pinned to the wall: 'To slingshot around a planet, aim to pass close beside it. Each planet bends your path by a quarter turn, toward itself.' (signed, Old Juna)", "log": "slingshot_rule", "floor": "_"},
    "i": {"type": "npc", "name": "pip", "sprite": "pip", "floor": "_"},
    "m": {"type": "npc", "name": "ondo", "sprite": "ondo", "floor": "_"},
})

# ---------------------------------------------------------------- LEVEL 3: BENT HANGAR (GRAVITY, METEOR)
r = blank(30, 16, '.', {6: 'W', 15: 'D', 24: 'W'})
for y in range(2, 15):
    for x in (12, 13):
        r[y][x] = ' '
for y in (5, 6, 7):
    r[y][12] = '.'; r[y][13] = '.'
for (x, y, ch) in [(4, 12, 'j'), (6, 6, 'K'), (20, 10, 'C'), (14, 10, 'P'), (3, 3, 'V'), (26, 3, 'T'), (8, 13, 'k'), (22, 13, 'o')]:
    put(r, x, y, ch)
room('maw_hangar', 'The Maw\'s Edge: Bent Hangar', 'ice', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "K": {"type": "fragment", "name": "grav_fragment", "element": "GRAVITY"},
    "C": {"type": "crate", "name": "gcrate"},
    "P": {"type": "plate", "name": "plate1"},
    "V": {"type": "steamvent", "name": "mvent"},
    "T": {"type": "receiver", "name": "meteor_target", "group": "meteor"},
    "k": {"type": "sign", "name": "hangar_sign", "label": "Read", "text": "WARNING: Gravity is unstable near The Maw. Loose cargo may float. Do not lick the black hole."},
    "o": {"type": "o2", "name": "o2h"},
    "D": {"type": "door", "name": "door_nav", "to": "maw_nav", "spawn": "default", "requiresFlag": "hangarOpen", "lockedText": "The door needs two signals: the pressure plate, and the far switch."},
})

# ---------------------------------------------------------------- LEVEL 3: NAVIGATION DECK (StarMap)
r = blank(24, 12, '*', {12: 'D'})
for (x, y, ch) in [(12, 9, 'j'), (12, 4, 'N'), (5, 5, 'q'), (19, 5, 'a')]:
    put(r, x, y, ch)
room('maw_nav', 'The Maw\'s Edge: Navigation Deck', 'chamber', done(r), {
    "j": {"type": "spawn", "name": "default", "floor": "*"},
    "N": {"type": "flow", "name": "nav_console", "puzzle": "escape_orbit", "label": "Plot course", "floor": "*"},
    "q": {"type": "npc", "name": "quill", "sprite": "quill", "floor": "*"},
    "a": {"type": "sign", "name": "nav_sign", "label": "Read", "text": "ESCAPE ORBIT CONSOLE. Plot a slingshot path past the planets to the safe zone. (Old navigators had a rule about this...)", "floor": "*"},
    "D": {"type": "door", "name": "door_heart", "to": "maw_heart", "spawn": "default", "requiresFlag": "solved_escape_orbit", "lockedText": "Plot the escape orbit first, so the shuttle can get home afterwards."},
})

# ---------------------------------------------------------------- LEVEL 3: THE HEART ROOM (all elements + Murmur)
r = blank(30, 16, '.', {15: 'W'})
for x in range(2, 9):
    r[11][x] = '%'
for (x, y, ch) in [(15, 13, 'j'), (15, 4, 'M'), (4, 3, 'L'), (11, 3, 'X'), (19, 3, 'V'), (26, 3, 'T'), (5, 9, 'C'), (5, 13, 'P'), (2, 14, 'k')]:
    put(r, x, y, ch)
room('maw_heart', 'The Heart of the Maw', 'ice', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "M": {"type": "npc", "name": "murmur", "sprite": "murmur", "label": "Approach"},
    "L": {"type": "solar", "name": "sock_lumen"},
    "X": {"type": "crystalwall", "name": "sock_pulse"},
    "V": {"type": "steamvent", "name": "sock_steam"},
    "T": {"type": "turbine", "name": "heart_turbine"},
    "C": {"type": "crate", "name": "hcrate"},
    "P": {"type": "plate", "name": "sock_gravity"},
    "k": {"type": "sign", "name": "heart_sign", "label": "Read", "text": "Four dark sockets ring the chamber: one for LIGHT, one for SOUND, one for STEAM, one for GRAVITY. In the middle, something small is hiding."},
})
print("extra rooms written")
