"""
rooms-level1.py: writes the Level 1 room layouts (maps-src/*.json).
Each room is a text picture plus a legend of objects. Kept in one file so the
whole level can be read top to bottom like a script. Run: python3 tools/rooms-level1.py
"""
import json, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'maps-src')

def wall_row(width, marks):
    """A top-wall row of '#' with doors/windows at the given columns (avoids miscounting)."""
    r = ['#'] * width
    for col, ch in marks.items():
        r[col] = ch
    return ''.join(r)

def room(name, title, music, rows, objects):
    w = len(rows[0])
    for i, r in enumerate(rows):
        assert len(r) == w, f"{name}: row {i} is {len(r)} wide, expected {w}: {r!r}"
    used = set(''.join(rows))
    for k in objects:
        assert k in used, f"{name}: legend letter {k!r} not used in map"
    json.dump({"properties": {"title": title, "music": music}, "rows": rows, "objects": objects},
              open(os.path.join(OUT, name + '.json'), 'w'), indent=1)

# ---------------------------------------------------------------- DOCKING BAY
room('docking_bay', 'Docking Bay', 'hub_dark', [
    "########################################",
    "##WWW###WWW###WWW###WWW###WWW#####D#####",
    "#======~.........T.....................#",
    "#======~...............................#",
    "#======~.....CC...............,,,....C.#",
    "#======~......C...............,,,....C.#",
    "#==P===~>>>>>..........................#",
    "#======~.....................F.........#",
    "#======~...............................#",
    "#======~.........C.....................#",
    "#======~.........C.........,,,.......H.#",
    "#======~...................,,,.........#",
    "#======~.....................h.........#",
    "########################################",
], {
    "P": {"type": "spawn", "name": "default", "floor": "="},
    "h": {"type": "spawn", "name": "from_eng"},
    "C": {"type": "crate"},
    "T": {"type": "terminal", "name": "arrival_terminal", "label": "Read", "text": "WELCOME TO HAVEN RING!|Today's forecast: zero gravity, zero clouds, 100% chance of stars.|ALERT: Station power unstable. Please stay calm and keep your helmet on.", "log": "haven_ring"},
    "F": {"type": "decor", "name": "bolt_panel", "kind": "vent", "label": "Lift panel", "event": "lift_panel"},
    "D": {"type": "door", "name": "door_market", "to": "market_row", "spawn": "from_dock", "requiresFlag": "emergencyPower", "lockedText": "The door's panel is dark. No power.|A sign reads: MARKET ROW."},
    "H": {"type": "hatch", "name": "maint_hatch", "to": "eng_junction", "spawn": "from_dock", "label": "Climb down", "requiresFlag": "boltFreed", "lockedText": "A maintenance hatch. The handle is stuck. Maybe someone small could open it from below..."},
})

# ---------------------------------------------------------------- ENGINEERING JUNCTION (dark)
room('eng_junction', 'Engineering Core', 'hub_dark', [
    "##############################",
    "####W####D#########W######W###",
    "#............................#",
    "#.h..........................#",
    "#.H.........,,,,,............#",
    "#...........,,,,,.......L....#",
    "#.......X....................#",
    "#............................#",
    "#...L.................Q......#",
    "#............................#",
    "#..........,,,,,.............#",
    "#..........,,,,,.............#",
    "##############################",
], {
    "h": {"type": "spawn", "name": "from_dock"},
    "H": {"type": "hatch", "name": "hatch_up", "to": "docking_bay", "spawn": "from_eng", "label": "Climb up"},
    "D": {"type": "door", "name": "door_core", "to": "core_chamber", "spawn": "from_junction", "requiresFlag": "emergencyPower", "lockedText": "CORE CHAMBER. The door needs power."},
    "X": {"type": "circuit", "name": "breaker", "puzzle": "emergency_lights", "label": "Fix breaker"},
    "L": {"type": "lamp", "name": "lampA"},
    "Q": {"type": "clue", "name": "wiring", "sightTier": 2, "log": "wiring_diagram", "label": "Read", "text": "Scratched into the wall: 'Power flows from the socket, through the bends, to the light. Never through the cracked tile!'", "xp": 15, "secret": True},
})

# ---------------------------------------------------------------- CORE CHAMBER
room('core_chamber', 'Core Chamber', 'hub_dark', [
    "######################",
    "######W####D####W#####",
    "#.........S..........#",
    "#....................#",
    "#....................#",
    "#.........K..........#",
    "#....................#",
    "#....................#",
    "#.........j..........#",
    "#..........v.........#",
    "######################",
], {
    "j": {"type": "spawn", "name": "from_junction"},
    "v": {"type": "exit", "name": "back", "to": "eng_junction", "spawn": "from_core", "floor": "."},
    "K": {"type": "core", "name": "fragment"},
    "S": {"type": "solar", "name": "solar1"},
    "D": {"type": "door", "name": "door_reflect", "to": "reflector_hall", "spawn": "from_core", "requiresFlag": "powered_solar1", "lockedText": "The door has no power, but there's a SOLAR PANEL beside it."},
})

# ---------------------------------------------------------------- REFLECTOR HALL (light beam puzzle)
room('reflector_hall', 'Reflector Hall', 'hub_dark', [
    "#################",
    "#####W##W####D###",
    "#.............R.#",
    "#...........I...#",
    "#.E.....a.......#",
    "#...............#",
    "#...............#",
    "#..s............#",
    "#...............#",
    "#...............#",
    "#.......b.....c.#",
    "#.j.............#",
    "#################",
], {
    "j": {"type": "spawn", "name": "from_core"},
    "E": {"type": "emitter", "name": "emitter1", "dir": "right"},
    "a": {"type": "mirror", "name": "m1", "orient": "a"},
    "b": {"type": "mirror", "name": "m2", "orient": "a"},
    "c": {"type": "mirror", "name": "m3", "orient": "b"},
    "R": {"type": "receiver", "name": "rec1", "group": "beam"},
    "I": {"type": "terminal", "name": "dish_panel", "label": "Inspect", "event": "dish_panel"},
    "s": {"type": "sign", "name": "mirror_notes", "label": "Read", "text": "Etched into a plaque: 'The first mirror sends light DOWN. The last mirror faces the door.'", "log": "mirror_diagram"},
    "D": {"type": "door", "name": "door_fuse", "to": "fuse_room", "spawn": "from_reflect", "requiresFlag": "beam_reflector_hall_beam", "lockedText": "Sealed. The light sensor beside it is dark."},
})

# ---------------------------------------------------------------- FUSE ROOM (Star Sight tutorial)
room('fuse_room', 'Fuse Room', 'hub_dark', [
    "####################",
    "#####W#####D####W###",
    "#.........B........#",
    "#..................#",
    "#..V.......C.......#",
    "#..f.......c.......#",
    "#..................#",
    "#..................#",
    "#.........j........#",
    "####################",
], {
    "j": {"type": "spawn", "name": "from_reflect"},
    "B": {"type": "terminal", "name": "fusebox", "label": "Fuse box", "event": "fusebox"},
    "V": {"type": "decor", "name": "vent1", "kind": "vent"},
    "f": {"type": "pickup", "name": "fuse_pickup", "item": "fuse", "sightTier": 1, "label": "Take fuse", "xp": 15, "reason": "Found the fuse"},
    "C": {"type": "crate"},
    "c": {"type": "pickup", "name": "coolant_pickup", "item": "coolant_cell", "sightTier": 2, "label": "Take", "xp": 15, "reason": "Secret found", "secret": True},
    "D": {"type": "door", "name": "door_market", "to": "market_row", "spawn": "from_fuse", "requiresFlag": "fuseInstalled", "lockedText": "MARKET ROW. The door is missing its fuse."},
})

# ---------------------------------------------------------------- MARKET ROW
room('market_row', 'Market Row', 'market', [
    "########################################",
    wall_row(40, {2: "D", 7: "W", 8: "W", 9: "W", 24: "N", 29: "W", 30: "W", 31: "W", 36: "G"}),
    "#______________________________________#",
    "#__a___S___o___S_______d________t__s___#",
    "#______________________________________#",
    "#______________________________________#",
    "#_k__________q_______________p_________#",
    "#______________________________________#",
    "#____S______S______________S_____S_____#",
    "#______________________________________#",
    "#_____f_______z_______j_________m______#",
    "########################################",
], {
    "a": {"type": "spawn", "name": "from_dock"},
    "f": {"type": "spawn", "name": "from_fuse"},
    "j": {"type": "spawn", "name": "from_trophy"},
    "q": {"type": "spawn", "name": "from_security"},
    "D": {"type": "door", "name": "door_dock", "to": "docking_bay", "spawn": "default", "requiresFlag": "emergencyPower"},
    "S": {"type": "decor", "name": "stall", "kind": "stall"},
    "o": {"type": "npc", "name": "ondo", "sprite": "ondo"},
    "d": {"type": "npc", "name": "dell", "sprite": "dell"},
    "t": {"type": "npc", "name": "tally", "sprite": "tally"},
    "s": {"type": "pickup", "name": "sprocket", "frame": "spice_tin", "sightTier": 1, "label": "Pet", "event": "found_sprocket"},
    "k": {"type": "npc", "name": "pip", "sprite": "pip"},
    "N": {"type": "door", "name": "door_trophy", "to": "trophy_hall", "spawn": "default", "label": "Enter"},
    "p": {"type": "decor", "name": "plant1", "kind": "plant"},
    "m": {"type": "npc", "name": "mib", "sprite": "mib", "showIf": "mibAppeared"},
    "z": {"type": "pickup", "name": "scanner", "item": "price_scanner", "sightTier": 1, "label": "Take", "xp": 10, "reason": "Found Tally's scanner"},
    "G": {"type": "door", "name": "door_security", "to": "security", "spawn": "from_market", "requiresFlag": "tallyGateOpen", "lockedText": "A security gate. Tally the shopkeeper robot controls it."},
})

# ---------------------------------------------------------------- TROPHY HALL
room('trophy_hall', 'Trophy Hall', 'market', [
    "##################",
    "####W####W####W###",
    "#****************#",
    "#*1**2**3**4**5**#",
    "#****************#",
    "#*6**7***********#",
    "#****************#",
    "#*******j********#",
    "#*******v********#",
    "##################",
], {
    "j": {"type": "spawn", "name": "default", "floor": "*"},
    "v": {"type": "exit", "name": "out", "to": "market_row", "spawn": "from_trophy", "floor": "*"},
    "1": {"type": "pedestal", "name": "p1", "trophy": "first_light", "floor": "*"},
    "2": {"type": "pedestal", "name": "p2", "trophy": "peacekeeper", "floor": "*"},
    "3": {"type": "pedestal", "name": "p3", "trophy": "bright_idea", "floor": "*"},
    "4": {"type": "pedestal", "name": "p4", "trophy": "spice_of_life", "floor": "*"},
    "5": {"type": "pedestal", "name": "p5", "trophy": "pup_finder", "floor": "*"},
    "6": {"type": "pedestal", "name": "p6", "trophy": "disco_inferno", "floor": "*"},
    "7": {"type": "pedestal", "name": "p7", "trophy": "curious_cadet", "floor": "*"},
})

# ---------------------------------------------------------------- SECURITY CHECKPOINT
room('security', 'Security Checkpoint', 'hub_dark', [
    "######################",
    "######W####D####W#####",
    "#....................#",
    "#.........w..........#",
    "#....................#",
    "#~~~~~~~~~~~~~~~~~~~~#",
    "#....................#",
    "#....................#",
    "#.........j..........#",
    "#..........v.........#",
    "######################",
], {
    "j": {"type": "spawn", "name": "from_market"},
    "v": {"type": "exit", "name": "back", "to": "market_row", "spawn": "from_security"},
    "w": {"type": "npc", "name": "warden", "sprite": "warden", "label": "Approach"},
    "D": {"type": "door", "name": "door_gardens", "to": "hydro_gardens", "spawn": "from_security", "requiresFlag": "wardenCalmed", "lockedText": "HYDRO GARDENS. Locked by security."},
})

# ---------------------------------------------------------------- helpers for grid-built rooms
def blank(w, h, floor, top_marks=None):
    rows = [['#'] * w]
    rows.append(list(wall_row(w, top_marks or {})))
    for _ in range(h - 3):
        rows.append(['#'] + [floor] * (w - 2) + ['#'])
    rows.append(['#'] * w)
    return rows

def put(rows, x, y, ch):
    assert rows[y][x] not in '#WD', f"put {ch!r} at {x},{y} hits a wall"
    rows[y][x] = ch

def done(rows):
    return [''.join(r) for r in rows]

# ---------------------------------------------------------------- HYDRO GARDENS (oxygen + flow puzzle)
g = blank(36, 16, '"', {6: 'W', 12: 'W', 17: 'D', 23: 'W', 29: 'W'})
for x in range(1, 35):
    if x not in (8, 9, 26, 27):
        g[8][x] = '%'
for x in (8, 9, 26, 27):
    g[8][x] = '.'
for (x, y, ch) in [(4, 4, 'o'), (17, 4, 'X'), (10, 11, 'F'), (12, 11, 'y'), (31, 12, 's'), (30, 4, 'H'), (22, 12, 'L'),
                   (17, 12, 'j'), (17, 14, 'v'), (30, 5, 'c'), (17, 2, 'i'), (2, 3, 'p'), (33, 3, 'p'), (2, 13, 'p'), (24, 3, 'p'), (14, 3, 'h')]:
    put(g, x, y, ch)
room('hydro_gardens', 'Hydro Gardens', 'gardens', done(g), {
    "j": {"type": "spawn", "name": "from_security", "floor": '"'},
    "v": {"type": "exit", "name": "back", "to": "security", "spawn": "default", "floor": '"'},
    "c": {"type": "spawn", "name": "from_chamber", "floor": '"'},
    "i": {"type": "spawn", "name": "from_ice", "floor": '"'},
    "o": {"type": "o2", "name": "o2a", "floor": '"'},
    "X": {"type": "flow", "name": "pump", "puzzle": "garden_flow", "label": "Fix pumps", "floor": '"'},
    "F": {"type": "npc", "name": "fennimore", "sprite": "fennimore", "floor": '"'},
    "y": {"type": "diary", "name": "diary", "dialogue": "fennimore_diary", "label": "Read", "floor": '"'},
    "s": {"type": "pickup", "name": "spice", "item": "spice_tin", "sightTier": 1, "label": "Take", "xp": 15, "reason": "Found the spice tin", "floor": '"'},
    "H": {"type": "hatch", "name": "chamber_hatch", "to": "chamber_light", "spawn": "default", "sightTier": 1, "label": "Enter chamber", "floor": '"'},
    "L": {"type": "starling", "name": "starling1", "target": "chamber_hatch", "floor": '"'},
    "p": {"type": "decor", "name": "plant", "kind": "plant", "floor": '"'},
    "h": {"type": "sign", "name": "garden_sign", "label": "Read", "text": "HYDRO GARDENS: where Haven Ring's air is made. Please do not tickle the moon-melons.", "floor": '"'},
    "D": {"type": "door", "name": "door_ice", "to": "ice_trial_1", "spawn": "default", "requiresFlag": "solved_garden_flow", "lockedText": "ICE DOCK. The air pumps must be running before it opens."},
})

# ---------------------------------------------------------------- CHAMBER: LIGHT THE WAY (optional)
c = blank(18, 12, '.', {5: 'W', 12: 'W'})
for (x, y, ch) in [(2, 2, 'E'), (8, 6, 'S'), (15, 6, 'R'), (8, 10, 'Q'), (4, 4, 'm'), (11, 8, 'n'), (14, 9, 'j'), (15, 10, 'H'), (13, 3, 'k')]:
    put(c, x, y, ch)
room('chamber_light', 'Chamber: Light the Way', 'chamber', done(c), {
    "j": {"type": "spawn", "name": "default"},
    "H": {"type": "hatch", "name": "exit_hatch", "to": "hydro_gardens", "spawn": "from_chamber", "label": "Leave"},
    "E": {"type": "emitter", "name": "c_emitter", "dir": "down"},
    "S": {"type": "splitter", "name": "c_split", "orient": "b"},
    "R": {"type": "receiver", "name": "c_r1", "group": "chamber"},
    "Q": {"type": "receiver", "name": "c_r2", "group": "chamber"},
    "m": {"type": "mirror", "name": "c_m1", "orient": "a", "push": True},
    "n": {"type": "mirror", "name": "c_m2", "orient": "b", "push": True},
    "k": {"type": "sign", "name": "c_reset", "label": "Reset", "event": "reset"},
})

# ---------------------------------------------------------------- ICE DOCK: TRIAL OF REFLECTION (3 stages)
def ice_room(name, title, w, h, door_x, items, legend, next_room):
    r = blank(w, h, ':', {door_x: 'D'} if door_x else {})
    for (x, y, ch) in items:
        put(r, x, y, ch)
    leg = {
        "j": {"type": "spawn", "name": "default", "floor": ':'},
        "v": {"type": "exit", "name": "back", "to": "hydro_gardens", "spawn": "from_ice", "floor": ':'},
        "O": {"type": "npc", "name": "orra", "sprite": "orra", "floor": ':'},
        "r": {"type": "sign", "name": "reset", "label": "Reset ice", "event": "reset", "floor": ':'},
        "x": {"type": "decor", "name": "rock", "kind": "crystal", "floor": ':'},
        **legend,
    }
    if door_x:
        leg["D"] = {"type": "door", "name": "door_next", "to": next_room, "spawn": "default", "requiresFlag": f"beam_{name}_beam", "lockedText": "A wall of ice. It will melt when the light reaches every crystal."}
    room(name, title, 'ice', done(r), leg)

ice_room('ice_trial_1', 'Ice Dock: First Reflection', 16, 10, 8,
         [(2, 3, 'E'), (12, 8, 'R'), (4, 6, 'M'), (13, 6, 'x'), (12, 2, 'x'), (8, 5, 'O'), (2, 8, 'j'), (1, 8, 'v'), (14, 8, 'r')],
         {"E": {"type": "emitter", "name": "i1_emit", "dir": "right", "floor": ':'},
          "R": {"type": "receiver", "name": "i1_rec", "group": "beam", "floor": ':'},
          "M": {"type": "mirror", "name": "i1_m", "orient": "b", "slide": True, "floor": ':'}}, 'ice_trial_2')

ice_room('ice_trial_2', 'Ice Dock: Second Reflection', 18, 11, 9,
         [(2, 5, 'E'), (8, 5, 'S'), (8, 2, 'R'), (14, 9, 'Q'), (5, 7, 'M'), (15, 7, 'x'), (14, 4, 'x'), (4, 9, 'O'), (2, 8, 'j'), (1, 9, 'v'), (16, 9, 'r')],
         {"E": {"type": "emitter", "name": "i2_emit", "dir": "right", "floor": ':'},
          "S": {"type": "splitter", "name": "i2_split", "orient": "b", "floor": ':'},
          "R": {"type": "receiver", "name": "i2_r1", "group": "beam", "floor": ':'},
          "Q": {"type": "receiver", "name": "i2_r2", "group": "beam", "floor": ':'},
          "M": {"type": "mirror", "name": "i2_m", "orient": "b", "slide": True, "floor": ':'}}, 'ice_trial_3')

ice_room('ice_trial_3', 'Ice Dock: Final Reflection', 19, 12, None,
         [(2, 3, 'E'), (7, 3, 'S'), (13, 3, 'T'), (7, 10, 'R'), (13, 10, 'Q'), (17, 10, 'U'), (10, 6, 'M'), (17, 2, 'x'), (4, 8, 'O'), (2, 10, 'j'), (1, 10, 'v'), (10, 10, 'r')],
         {"E": {"type": "emitter", "name": "i3_emit", "dir": "right", "floor": ':'},
          "S": {"type": "splitter", "name": "i3_s1", "orient": "a", "floor": ':'},
          "T": {"type": "splitter", "name": "i3_s2", "orient": "a", "floor": ':'},
          "R": {"type": "receiver", "name": "i3_r1", "group": "beam", "floor": ':'},
          "Q": {"type": "receiver", "name": "i3_r2", "group": "beam", "floor": ':'},
          "U": {"type": "receiver", "name": "i3_r3", "group": "beam", "floor": ':'},
          "M": {"type": "mirror", "name": "i3_m", "orient": "b", "slide": True, "floor": ':'}}, None)
print("all rooms written")
