# De elegidos.txt y la copia de Open Food Facts (ODbL; la recoge scripts/gimnasios/recoger-super.py en la rama gimnasios) a
# web/src/datos/super.json. python3 elegir.py <productos.json.gz> <la fecha de la copia, 25/12/2026>
# Comprueba cada cifra: las kcal cuadran con su proteína, su grasa y sus hidratos, y la proteína se parece a la del resto de productos iguales.
import gzip, json, os, re, statistics, sys, unicodedata
aqui = os.path.dirname(os.path.abspath(__file__))
P = json.loads(gzip.open(sys.argv[1]).read()); por = {}
for x in P: por.setdefault(x['code'], x)
f = lambda x, k: float(x.get(k) or 0)
ll = lambda s: unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
# De qué familia es (para compararlo con los demás súper)
FAM = [('pavo', 'pavo'), ('jamon cocido', 'jamon cocido'), ('pollo', 'pollo'), ('lomo', 'lomo embuch'), ('jamon (serrano|curado)', 'jamon (serrano|curado)'), ('atun', 'atun'), ('salmon ahum|taquitos de salmon', 'salmon.*ahum'), ('salmon al nat', 'salmon al nat'), ('cottage', 'cottage'),
       ('batido (0|desn|$)|^queso fresco batido', 'queso fresco batido'), ('burgos|queso fresco (0|light)|queso blanco', 'burgos|queso fresco 0'), ('skyr', 'skyr'), ('garbanzo', '^garbanzos( cocid|$)'), ('lenteja', '^lentejas( cocid| pardin|$)'), ('altramu', 'altramu'), ('seitan', 'seitan'), ('tofu', 'tofu'), ('tempeh', 'tempeh'), ('mejillon', 'mejillones al nat')]
S = []; avisos = 0
for l in open(os.path.join(aqui, 'elegidos.txt'), encoding='utf-8'):
    l = l.strip()
    if not l or l[0] == '#': continue
    if l.startswith('=='):
        i, n, m = [z.strip() for z in l[2:].split('|')]; S.append(dict(id=i, nombre=n, marca=m, xs=[], juntos=[])); continue
    if l[0] == '+':
        c, cs, con = [z.strip() for z in l[1:].split('|')]; ks = [x[-1] for x in S[-1]['xs']]
        S[-1]['juntos'].append([c, [k.strip() for k in cs.split(',')], [z.strip() for z in con.split(',')]]); assert all(k.strip() in ks for k in cs.split(',')), l; continue
    c, n, g, r, q = [z.strip() for z in l.split('|')]; x = por.get(c); assert x, f'no está: {l}'
    k, p, gr, h = (f(x, z) for z in ('energy-kcal_100g', 'proteins_100g', 'fat_100g', 'carbohydrates_100g')); fi = f(x, 'fiber_100g')
    if not min(abs(k - (4 * p + 9 * gr + 4 * h)), abs(k - (4 * p + 9 * gr + 4 * h + 2 * fi))) <= max(10, k * .1): print('NO CUADRA', S[-1]['id'], n, k, p, gr, h, fi); avisos += 1
    for a, b in FAM:
        if re.search(a, ll(n)):
            xs = [f(y, 'proteins_100g') for y in P if re.search(b, ll(y.get('product_name', ''))) and f(y, 'proteins_100g') > 2]; xs.sort(); lo, hi, med = xs[len(xs) // 20], xs[-1 - len(xs) // 20], statistics.median(xs)
            if not lo <= p <= hi: print('RARO', S[-1]['id'], n, p, f'(lo normal: {lo}-{hi}, mediana {med}, {len(xs)})'); avisos += 1
            break
    S[-1]['xs'].append([n, r, float(g) if '.' in g else int(g), round(k), round(p, 1), round(gr, 1), round(h, 1), q, c])
num = lambda v: int(v) if v == int(v) else v
for s in S:
    s['xs'] = [[num(v) if isinstance(v, float) else v for v in x] for x in sorted(s['xs'], key=lambda x: -x[4] / x[3])]; ix = {x[-1]: i for i, x in enumerate(s['xs'])}
    s['juntos'] = [[c, [ix[k] for k in ks], con] for c, ks, con in s['juntos']]
    for c, ks, con in s['juntos']: print(s['id'], c, round(sum(s['xs'][i][4] * s['xs'][i][2] / 100 for i in ks)), 'g', round(sum(s['xs'][i][3] * s['xs'][i][2] / 100 for i in ks)), 'kcal', [s['xs'][i][0] for i in ks], con)
with open(os.path.join(aqui, '../../web/src/datos/super.json'), 'w', encoding='utf-8') as g:
    g.write(json.dumps(dict(visto=sys.argv[2], supers=S), ensure_ascii=False, separators=(',', ':')) + '\n')
print({s['id']: len(s['xs']) for s in S}, 'avisos', avisos)
