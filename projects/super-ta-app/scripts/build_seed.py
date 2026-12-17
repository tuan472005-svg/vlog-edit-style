#!/usr/bin/env python3
"""Build db seed files (production) and the browser test seed (test/seed.js).

Production: build/db/lists/chunks/c000..c008.json ({"c": {id: card}}, <=100 cards each)
            build/db/lists/talks/<id>.json
Test:       test/seed.js, same data under data/users/u-test/ with a few cards put into review states.
"""
import json, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cards = json.load(open(os.path.join(ROOT, 'build/cards.json')))
pro = json.load(open(os.path.join(ROOT, 'build/procards.json')))
talks = json.load(open(os.path.join(ROOT, 'build/talks.json')))

chunks = {}
for i in range(0, len(cards), 100):
    chunks['c%03d' % (i // 100)] = cards[i:i + 100]
last = sorted(chunks)[-1]
assert len(chunks[last]) + len(pro) <= 100, 'last chunk would overflow'
chunks[last] = chunks[last] + pro

out = os.path.join(ROOT, 'build/db')
shutil.rmtree(out, ignore_errors=True)
os.makedirs(os.path.join(out, 'lists/chunks'))
os.makedirs(os.path.join(out, 'lists/talks'))
size = 0
for k, arr in chunks.items():
    doc = {'c': {c['id']: c for c in arr}}
    s = json.dumps(doc, ensure_ascii=False, separators=(',', ':'))
    assert len(s.encode()) < 250_000, (k, len(s))
    size += len(s.encode())
    open(os.path.join(out, 'lists/chunks', k + '.json'), 'w').write(s)
for tid, t in talks.items():
    s = json.dumps(t, ensure_ascii=False, separators=(',', ':'))
    size += len(s.encode())
    open(os.path.join(out, 'lists/talks', tid + '.json'), 'w').write(s)
print('prod:', len(chunks), 'chunks,', sum(len(a) for a in chunks.values()), 'cards,', len(talks), 'talks,', size // 1024, 'KB')

# ---- test seed: a few cards in review states (today = 2026-12-17)
T, Y = '2026-12-17', '2026-12-16'
tweak = {
    'k0001': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0002': {'st': 2, 'due': Y, 'h': [['2026-12-01', 0, 1], ['2026-12-09', 1, 1]]},
    'k0003': {'st': 1, 'due': T, 'rd': 1, 'lp': 1, 'h': [['2026-12-14', 1, 0]]},
    'k0004': {'st': 3, 'due': T, 'h': [['2026-11-16', 1, 1], ['2026-11-26', 2, 1]]},
    'k0667': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0640': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0605': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0300': {'st': 5, 'h': [['2026-08-01', 4, 1]]},
}
lines = ['(function(){']
for k, arr in chunks.items():
    doc = {'c': {}}
    for c in arr:
        c = dict(c)
        c.update(tweak.get(c['id'], {}))
        doc['c'][c['id']] = c
    lines.append("window.__seed('data/users/u-test/lists/chunks/%s', %s);" % (k, json.dumps(doc, ensure_ascii=False)))
for tid, t in talks.items():
    lines.append("window.__seed('data/users/u-test/lists/talks/%s', %s);" % (tid, json.dumps(t, ensure_ascii=False)))
lines.append('})();')
open(os.path.join(ROOT, 'test/seed.js'), 'w').write('\n'.join(lines))
print('test seed:', os.path.getsize(os.path.join(ROOT, 'test/seed.js')) // 1024, 'KB')
