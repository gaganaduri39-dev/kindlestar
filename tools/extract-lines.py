"""
extract-lines.py (one-time migration): moves every inline `w.dialogue.say(...)` line
out of the level scripts into src/data/dialogue/lines.json, and replaces each call
with `w.line('<id>')`. After this, ALL dialogue text lives in JSON files.
"""
import json, re, os, sys
ROOT = os.path.join(os.path.dirname(__file__), '..')
out_path = os.path.join(ROOT, 'src/data/dialogue/lines.json')
lines = json.load(open(out_path)) if os.path.exists(out_path) else {}

def parse_string(s, i):
    q = s[i]; i += 1; buf = ''
    while s[i] != q:
        if s[i] == '\\': buf += {'n': '\n'}.get(s[i+1], s[i+1]); i += 2; continue
        buf += s[i]; i += 1
    return buf, i + 1

def parse_args(s, i):
    """Parse JS args after '(' until matching ')'. Supports strings and arrays of strings."""
    args = []; cur = None
    while True:
        while s[i] in ' \n\t': i += 1
        c = s[i]
        if c == ')': return args, i + 1
        if c == ',': i += 1; continue
        if c in "'\"`":
            v, i = parse_string(s, i); args.append(v); continue
        if c == '[':
            arr = []; i += 1
            while True:
                while s[i] in ' \n\t,': i += 1
                if s[i] == ']': i += 1; break
                v, i = parse_string(s, i); arr.append(v)
            args.append(arr); continue
        raise ValueError('cannot parse at: ' + s[i:i+40])

for fname in ['level1', 'level2', 'level3']:
    p = os.path.join(ROOT, f'src/levels/{fname}.js'); s = open(p).read()
    out = ''; i = 0; n = 0
    room = 'misc'
    while True:
        j = s.find('w.dialogue.say(', i)
        if j < 0: out += s[i:]; break
        # nearest room key above: a line like "  docking_bay: {"
        m = list(re.finditer(r'^  (\w+): \{', s[:j], re.M))
        room = m[-1].group(1) if m else (re.findall(r'LEVEL1_ROOMS\.(\w+) =', s[:j]) or ['misc'])[-1]
        try:
            args, k = parse_args(s, j + len('w.dialogue.say('))
        except Exception as e:
            print('skip', fname, e); out += s[i:j + 1]; i = j + 1; continue
        text = args[0] if isinstance(args[0], list) else [args[0]]
        speaker = args[1] if len(args) > 1 else None
        emotion = args[2] if len(args) > 2 else 'neutral'
        n += 1
        lid = f'{room}_{n:02d}'
        while lid in lines: n += 1; lid = f'{room}_{n:02d}'
        lines[lid] = {'speaker': speaker, 'emotion': emotion, 'text': text}
        out += s[i:j] + f"w.line('{lid}')"
        i = k
    open(p, 'w').write(out)
    print(fname, 'converted', n)
json.dump(lines, open(out_path, 'w'), indent=1, ensure_ascii=False)
print('total lines', len(lines))
