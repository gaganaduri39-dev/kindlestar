"""
rooms-level2.py: Level 2 "CRYSTAL NEBULA" room layouts (maps-src/*.json).
Run: python3 tools/rooms-level2.py
"""
import importlib.util, os
spec = importlib.util.spec_from_file_location('l1', os.path.join(os.path.dirname(__file__), 'rooms-level1.py'))
# Reuse helpers without re-running Level 1 output: exec only the helper definitions.
src = open(os.path.join(os.path.dirname(__file__), 'rooms-level1.py')).read()
helpers = src.split('# ---------------------------------------------------------------- DOCKING BAY')[0]
grid_helpers = src.split('# ---------------------------------------------------------------- helpers for grid-built rooms')[1].split('# ---------------------------------------------------------------- HYDRO GARDENS')[0]
exec(helpers + grid_helpers)

# ---------------------------------------------------------------- 1. LANDING SHELF (Pulse gift)
r = blank(30, 14, '.', {4: 'W', 10: 'W', 16: 'W', 22: 'W'})
for y in range(2, 13):
    r[y][25] = '#'
for y in (6, 7, 8):
    r[y][25] = '.'   # a 3-tile-tall gap, sealed by crystal walls
for (x, y, ch) in [(3, 6, 'j'), (12, 6, 'c'), (25, 6, 'X'), (25, 7, 'X'), (25, 8, 'X'), (28, 7, 'v'), (27, 7, 'b'), (6, 3, 's'), (20, 10, 'p'), (8, 10, 'p')]:
    put(r, x, y, ch)
room('nebula_landing', 'Landing Shelf', 'gardens', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "b": {"type": "spawn", "name": "from_echo"},
    "c": {"type": "npc", "name": "chimeling", "sprite": "chimeling", "label": "Approach"},
    "X": {"type": "crystalwall", "name": "wall1", "text": "A wall of humming pink crystal. It vibrates when the Chimelings sing."},
    "v": {"type": "exit", "name": "to_echo", "to": "echo_bridges", "spawn": "default"},
    "s": {"type": "sign", "name": "shuttle_sign", "label": "Read", "text": "SHUTTLE PAD 2 · CRYSTAL NEBULA. Gravity: LOW. Hold on to your helmet!"},
    "p": {"type": "decor", "name": "crystals", "kind": "crystal"},
})

# ---------------------------------------------------------------- 2. ECHO BRIDGES (sound switches)
r = blank(32, 14, '.', {6: 'W', 16: 'D', 26: 'W'})
for (x, y, ch) in [(2, 7, 'j'), (6, 5, 'H'), (16, 9, 'L'), (25, 5, 'M'), (10, 10, 'k'), (1, 7, 'v'), (28, 10, 'X'), (29, 11, 'z')]:
    put(r, x, y, ch)
room('echo_bridges', 'Echo Bridges', 'gardens', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "v": {"type": "exit", "name": "back", "to": "nebula_landing", "spawn": "from_echo"},
    "H": {"type": "soundswitch", "name": "sw_high", "order": 3, "pitch": 1100, "group": "chime"},
    "L": {"type": "soundswitch", "name": "sw_low", "order": 1, "pitch": 330, "group": "chime"},
    "M": {"type": "soundswitch", "name": "sw_mid", "order": 2, "pitch": 660, "group": "chime"},
    "k": {"type": "sign", "name": "carving", "label": "Read", "text": "A Chimeling carving glows softly: 'Low wakes the bridge, middle walks it, high welcomes you home.'", "log": "echo_order"},
    "X": {"type": "crystalwall", "name": "secret_wall"},
    "z": {"type": "pickup", "name": "echo_snack", "item": "snack_bar", "label": "Take", "xp": 15, "reason": "Secret found", "secret": True},
    "D": {"type": "door", "name": "door_steam", "to": "steam_vents", "spawn": "default", "requiresFlag": "chime_echo_bridges_chime", "lockedText": "A crystal door. It hums three notes, waiting for an answer."},
})

# ---------------------------------------------------------------- 3. STEAM VENTS (freeze water, STEAM, SHATTER)
r = blank(30, 16, '.', {8: 'W', 15: 'D', 22: 'W'})
for x in range(1, 29):
    r[8][x] = '%'
    r[9][x] = '%'
for y in range(2, 6):
    r[y][24] = '#'
r[5][25] = '#'; r[5][26] = '#'; r[5][27] = '#'; r[5][28] = '#'
r[4][24] = '.'
for (x, y, ch) in [(15, 13, 'j'), (15, 14, 'v'), (12, 3, 'V'), (18, 3, 'T'), (24, 4, 'I'), (27, 3, 'z'), (6, 12, 'k')]:
    put(r, x, y, ch)
room('steam_vents', 'Steam Vents', 'chamber', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "v": {"type": "exit", "name": "back", "to": "echo_bridges", "spawn": "default"},
    "V": {"type": "steamvent", "name": "vent"},
    "T": {"type": "turbine", "name": "turbine"},
    "I": {"type": "icewall", "name": "icewall"},
    "z": {"type": "pickup", "name": "steam_cell", "item": "coolant_cell", "label": "Take", "xp": 15, "reason": "Secret found", "secret": True},
    "k": {"type": "sign", "name": "steam_sign", "label": "Read", "text": "WARNING: Heat vents ahead. The turbine opens the door when it spins. (Hot air rises... and cold air on hot air makes STEAM!)"},
    "D": {"type": "door", "name": "door_prism", "to": "prism_garden", "spawn": "default", "requiresFlag": "spun_steam_vents_turbine", "lockedText": "The door is linked to the turbine. It isn't spinning."},
})

# ---------------------------------------------------------------- 4. PRISM GARDEN (PRISM color lock)
r = blank(24, 14, '.', {12: 'D', 4: 'W', 20: 'W'})
for (x, y, ch) in [(12, 11, 'j'), (12, 12, 'v'), (12, 8, 'P'), (5, 3, 'R'), (5, 8, 'm'), (12, 2, 'G'), (19, 8, 'B'), (3, 11, 'k')]:
    put(r, x, y, ch)
room('prism_garden', 'Prism Garden', 'chamber', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "v": {"type": "exit", "name": "back", "to": "steam_vents", "spawn": "default"},
    "P": {"type": "prism", "name": "prism", "dir": "down"},
    "m": {"type": "mirror", "name": "pm", "orient": "a"},
    "R": {"type": "receiver", "name": "rec_red", "group": "prism", "color": "red"},
    "G": {"type": "receiver", "name": "rec_green", "group": "prism", "color": "green"},
    "B": {"type": "receiver", "name": "rec_blue", "group": "prism", "color": "blue"},
    "k": {"type": "sign", "name": "prism_sign", "label": "Read", "text": "PRISM GARDEN: Light passing through crystal splits into RED (left), GREEN (straight) and BLUE (right). Each crystal flower drinks only its own color."},
    "D": {"type": "door", "name": "door_vault", "to": "crystal_vault", "spawn": "default", "requiresFlag": "beam_prism_garden_prism", "lockedText": "Three colored crystals must glow to open this door."},
})

# ---------------------------------------------------------------- 5. CRYSTAL VAULT (The Lantern knowledge puzzle)
r = blank(22, 12, '.', {11: 'D', 5: 'W', 17: 'W'})
for x in range(14, 21):
    r[5][x] = '#'
r[5][17] = '.'
for (x, y, ch) in [(5, 9, 'j'), (5, 10, 'v'), (11, 7, 'S'), (17, 5, 'G'), (17, 3, 'c'), (4, 4, 'e')]:
    put(r, x, y, ch)
room('crystal_vault', 'Crystal Vault', 'ice', done(r), {
    "j": {"type": "spawn", "name": "default"},
    "v": {"type": "exit", "name": "back", "to": "prism_garden", "spawn": "default"},
    "S": {"type": "terminal", "name": "starlock", "label": "Star lock", "event": "starlock"},
    "G": {"type": "gate", "name": "vault_gate", "openFlag": "vaultOpen", "text": "The vault gate. A star lock beside the door controls it."},
    "c": {"type": "pickup", "name": "song_crystal", "frame": "crystal", "label": "Take", "log": "song_crystal", "xp": 20, "reason": "Found the Song Crystal", "event": "got_song"},
    "e": {"type": "npc", "name": "elder", "sprite": "chimeling", "label": "Talk"},
    "D": {"type": "door", "name": "door_archive", "to": "quill_archive", "spawn": "default", "requiresFlag": "songChoice", "lockedText": "The way to the Riddle Archive. The Chimeling elder watches it closely."},
})

# ---------------------------------------------------------------- 6. QUILL'S RIDDLE ARCHIVE (champion)
r = blank(26, 14, '*', {6: 'W', 13: 'W', 20: 'W'})
for (x, y, ch) in [(13, 11, 'j'), (13, 12, 'v'), (13, 5, 'Q'), (5, 4, 'r'), (13, 3, 'g'), (21, 4, 'i'), (3, 9, 'a'), (9, 9, 'b'), (17, 9, 'c'), (23, 9, 'n'), (21, 11, 'o')]:
    put(r, x, y, ch)
room('quill_archive', "Quill's Riddle Archive", 'chamber', done(r), {
    "j": {"type": "spawn", "name": "default", "floor": "*"},
    "v": {"type": "exit", "name": "back", "to": "crystal_vault", "spawn": "default", "floor": "*"},
    "Q": {"type": "npc", "name": "quill", "sprite": "quill", "floor": "*"},
    "r": {"type": "terminal", "name": "riddle_desk", "label": "Test 1: Riddle", "event": "test_riddle", "floor": "*"},
    "g": {"type": "terminal", "name": "glyph_door", "label": "Test 2: Glyphs", "event": "test_glyph", "floor": "*"},
    "i": {"type": "flow", "name": "ink_bench", "puzzle": "starlight_ink", "label": "Test 3: Ink", "floor": "*"},
    "a": {"type": "sign", "name": "glyph1", "label": "Read", "text": "An old sign: a CIRCLE WITH A DOT means 'S'. Two lines side by side mean 'T'.", "floor": "*"},
    "b": {"type": "sign", "name": "glyph2", "label": "Read", "text": "Another sign: a WAVE means 'A'. A TRIANGLE means 'R'.", "log": "glyphs", "floor": "*"},
    "c": {"type": "diary", "name": "notebook", "label": "Read", "dialogue": "quill_notebook", "floor": "*"},
    "n": {"type": "diary", "name": "lullaby_book", "label": "Read", "dialogue": "lullaby_book", "floor": "*"},
    "o": {"type": "o2", "name": "o2q", "floor": "*"},
})
print("level 2 rooms written")
