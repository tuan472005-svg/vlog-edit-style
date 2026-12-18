#!/usr/bin/env python3
"""Seed files for the lean "16 mục" app (app16/): knowledge cards only.

Production: build/db16/lists/chunks/c000..c008.json ({"c": {id: card}}, <=100 cards each)
Test:       test/seed16.js, same cards under data/users/u-test/ with a few cards put into
            review states relative to today's date (so the test runs on any day).
"""
import datetime as dt, json, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cards = [c for c in json.load(open(os.path.join(ROOT, 'build/cards.json'))) if c.get('m', 'kho') == 'kho']

chunks = {'c%03d' % (i // 100): cards[i:i + 100] for i in range(0, len(cards), 100)}
out = os.path.join(ROOT, 'build/db16')
shutil.rmtree(out, ignore_errors=True)
os.makedirs(os.path.join(out, 'lists/chunks'))
size = 0
for k, arr in chunks.items():
    s = json.dumps({'c': {c['id']: c for c in arr}}, ensure_ascii=False, separators=(',', ':'))
    assert len(s.encode()) < 250_000, (k, len(s))
    size += len(s.encode())
    open(os.path.join(out, 'lists/chunks', k + '.json'), 'w').write(s)
print('prod16:', len(chunks), 'chunks,', len(cards), 'cards,', size // 1024, 'KB')

d = lambda n: (dt.date.today() + dt.timedelta(days=n)).isoformat()
T, Y = d(0), d(-1)
tweak = {
    'k0001': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0002': {'st': 2, 'due': Y, 'h': [[d(-16), 0, 1], [d(-8), 1, 1]]},
    'k0003': {'st': 1, 'due': T, 'rd': 1, 'lp': 1, 'h': [[d(-3), 1, 0]]},
    'k0004': {'st': 3, 'due': T, 'h': [[d(-31), 1, 1], [d(-21), 2, 1]]},
    'k0667': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0640': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0605': {'st': 1, 'due': T, 'h': [[Y, 0, 1]]},
    'k0300': {'st': 5, 'h': [[d(-120), 4, 1]]},
}
lines = ['(function(){']
for k, arr in chunks.items():
    doc = {'c': {}}
    for c in arr:
        c = dict(c); c.update(tweak.get(c['id'], {})); doc['c'][c['id']] = c
    lines.append("window.__seed('data/users/u-test/lists/chunks/%s', %s);" % (k, json.dumps(doc, ensure_ascii=False)))
lines.append('})();')
open(os.path.join(ROOT, 'test/seed16.js'), 'w').write('\n'.join(lines))
print('test seed16:', os.path.getsize(os.path.join(ROOT, 'test/seed16.js')) // 1024, 'KB, today', T)
