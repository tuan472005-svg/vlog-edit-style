import json, os, html
D = json.load(open('danh_sach.json'))
SRC = lambda d: d.get('src') or f"img/{d['ma']}.jpg"
co = {d['ma'] for d in D if os.path.exists(SRC(d))}
nhom = []
for d in D:
    if d['nhom'] not in nhom: nhom.append(d['nhom'])
e = html.escape
def the(d):
    ngang = d['w'] > d['h']; vuong = d['w'] == d['h']
    k = 'ngang' if ngang else ('vuong' if vuong else 'doc')
    anh = f'<img src="{SRC(d)}" alt="{e(d["ten"])}" loading="lazy">' if d['ma'] in co else '<div class="cho">Đang tạo ảnh…</div>'
    return f'<figure class="{k}">{anh}<figcaption><b>{e(d["ten"])}</b>{("<span>"+e(d["ghi"])+"</span>") if d["ghi"] else ""}</figcaption></figure>'
nav = ''.join(f'<a href="#n{i}">{e(n)}</a>' for i, n in enumerate(nhom))
secs = ''.join(f'<section id="n{i}"><h2>{e(n)} <small>{sum(1 for d in D if d["nhom"]==n and d["ma"] in co)}/{sum(1 for d in D if d["nhom"]==n)}</small></h2><div class="luoi">{"".join(the(d) for d in D if d["nhom"]==n)}</div></section>' for i, n in enumerate(nhom))
hero = next((d for d in reversed(D) if d['ma'] in co and d['ma'].startswith('van_')), None)
heroimg = f'<img src="{SRC(hero)}" alt="">' if hero else ''
T = open('khung.html').read()
open('index.html','w').write(T.replace('%NAV%', nav).replace('%SECS%', secs).replace('%HERO%', heroimg).replace('%SO%', f'{len(co)}/{len(D)}'))
print(len(co), '/', len(D))
