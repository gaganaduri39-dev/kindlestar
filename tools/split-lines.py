"""
split-lines.py: keeps every dialogue page to at most 2 sentences.
Any page with 3+ sentences is split into several pages of 1-2 sentences.
Run: python3 tools/split-lines.py   (safe to run again; it only changes long pages)
"""
import json, os, re, glob
ROOT = os.path.join(os.path.dirname(__file__), '..')
# A sentence ends with . ! or ? (optionally followed by a quote/bracket), then a space.
SPLIT = re.compile(r'(?<=[.!?])["\')]?\s+(?=[A-Z("\'])')

def sentences(t):
    # Protect "..." (a pause, not a sentence end) while splitting.
    t = t.replace('...', '\u2026')
    parts, start = [], 0
    for m in SPLIT.finditer(t):
        end = m.start() + (1 if t[m.start()] in '"\')' else 0)
        parts.append(t[start:m.end()].strip()); start = m.end()
    parts.append(t[start:].strip())
    return [p.replace('\u2026', '...') for p in parts if p]

def split_page(t):
    s = sentences(t)
    if len(s) <= 2: return [t]
    out = []
    for i in range(0, len(s), 2): out.append(' '.join(s[i:i + 2]))
    return out

def fix_text(v):
    pages = v if isinstance(v, list) else [v]
    new = []
    for p in pages: new += split_page(p)
    return new if (isinstance(v, list) or len(new) > 1) else new[0]

changed = 0
for f in glob.glob(os.path.join(ROOT, 'src/data/dialogue/*.json')):
    d = json.load(open(f)); before = json.dumps(d)
    if f.endswith('_lines.json'):
        for v in d.values(): v['text'] = fix_text(v['text'])
    else:
        for n in d['nodes'].values():
            if 'text' in n: n['text'] = fix_text(n['text'])
            for it in n.get('interject', []): it['line'] = fix_text(it['line'])
    if json.dumps(d) != before:
        json.dump(d, open(f, 'w'), indent=1, ensure_ascii=False); changed += 1
print('files changed:', changed)
