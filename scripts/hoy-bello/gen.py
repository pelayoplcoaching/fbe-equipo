# Hoy bello: como exp2.py de Sesion bella. Pone los iconos, cambia § por la especificidad propia y escribe como [class~=..]
# las clases que salen en un solo trozo perezoso que no es el de HoyBella (si no, la regla no viajaria con su trozo)
import sys, re, glob, os
sys.path.insert(0, os.path.dirname(__file__))
from iconos import I
src, dst, D = sys.argv[1:]
js = {f: open(f).read() for f in glob.glob(D + '/chunks/*.js') + [D + '/app.js', D + '/arranque.js', D + '/index.html'] if os.path.exists(f)}
mio = [f for f in js if os.path.basename(f).startswith('HoyBella-')]
memo = {}
def duenos(c):
    if c not in memo:
        r = re.compile(r'(?<![A-Za-z0-9_-])%s(?![A-Za-z0-9_-])' % re.escape(c))
        memo[c] = [f for f, t in js.items() if r.search(t)]
    return memo[c]
s = open(src).read().replace('«', '"').replace('»', '"').replace('·', '-')
for k, v in I.items(): s = s.replace('@%s@' % k, v)
cambiadas = set()
def sel(m):
    t = m.group(0)
    def una(mm):
        c = mm.group(1)
        if c == 'hbella': return mm.group(0)
        d = duenos(c)
        if len(d) == 1 and (not mio or d[0] != mio[0]) and os.path.basename(d[0]) not in ('app.js', 'arranque.js', 'index.html') and not os.path.basename(d[0]).startswith('chunk-'): cambiadas.add(c); return '[class~="%s"]' % c
        return mm.group(0)
    return re.sub(r'\.(-?[A-Za-z_][A-Za-z0-9_-]*)', una, t)
s = re.sub(r'^[ \t]*\.hbella[^{]*\{', sel, s, flags=re.M)
s = s.replace('§', ':not(#h#h#h#h#h#h#h#h#h#h)')
assert all(ord(c) < 128 for c in s), [c for c in s if ord(c) >= 128][:5]
open(dst, 'w').write(s)
print('como atributo:', ' '.join(sorted(cambiadas)) or '(ninguna)')
