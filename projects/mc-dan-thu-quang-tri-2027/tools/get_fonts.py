# Tải font Google (có tiếng Việt) về mock/fonts + mock/fonts.css để Chromium render offline
import re, urllib.request, os, sys
os.chdir(sys.argv[1] if len(sys.argv) > 1 else '.')
ua = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'}
url = 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,500;0,700;0,800;0,900;1,600&family=Baloo+2:wght@800&family=Montserrat:wght@800;900&display=block'
css = urllib.request.urlopen(urllib.request.Request(url, headers=ua)).read().decode()
os.makedirs('fonts', exist_ok=True); out = []; n = 0
for sub, ff in re.findall(r'/\*\s*([\w-]+)\s*\*/\s*(@font-face\s*{[^}]*})', css):
    if sub not in ('vietnamese', 'latin', 'latin-ext'): continue
    u = re.search(r'url\((https://[^)]+)\)', ff).group(1); fn = f'fonts/f{n}.woff2'; n += 1
    open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=ua)).read())
    out.append(ff.replace(u, fn))
open('fonts.css', 'w').write('\n'.join(out)); print(n, 'font files')
