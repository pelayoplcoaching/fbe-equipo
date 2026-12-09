#!/usr/bin/env python3
# Las fotos de la casa del recetario (web/src/logica/fotos-casa.js): pasa los PNG que llegan (fNNN.png, 3:2) a WebP en
# 4:3 (el hueco de la foto en la app), en tres anchos, con su huella en el nombre, y apunta cada una en
# web/src/datos/imagenes-casa.json (sus archivos) y en web/src/datos/fotos-casa.json (a que receta va, por su nombre).
# Los nombres salen de scripts/fotos-casa-orden.tsv (numero, repeticiones, tomas, nombre de la receta).
#   Uso:  python3 scripts/fotos-casa.py <carpeta con fNNN.png> [otra carpeta...] [fNNN=archivo.png ...]
import hashlib, io, json, os, re, sys, unicodedata
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANCHOS = (240, 480, 800)
TOPE = {240: 14, 480: 40, 800: 90}  # KB

def clave(nombre):
    s = unicodedata.normalize('NFD', nombre or '')
    s = ''.join(c for c in s if not ('\u0300' <= c <= '\u036f')).lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

orden = {}
for linea in open(os.path.join(RAIZ, 'scripts/fotos-casa-orden.tsv'), encoding='utf8'):
    p = linea.rstrip('\n').split('\t')
    if len(p) >= 4 and re.fullmatch(r'f\d{3}', p[0]): orden[p[0]] = p[3]

entradas = {}
for a in sys.argv[1:]:
    if '=' in a:
        n, ruta = a.split('=', 1); entradas[n] = ruta
    else:
        for f in sorted(os.listdir(a)):
            m = re.fullmatch(r'(f\d{3})\.png', f)
            if m: entradas[m.group(1)] = os.path.join(a, f)

fl = os.path.join(RAIZ, 'web/src/datos/imagenes-casa.json'); lista = json.load(open(fl, encoding='utf8'))
fn = os.path.join(RAIZ, 'web/src/datos/fotos-casa.json'); nombres = json.load(open(fn, encoding='utf8'))
os.makedirs(os.path.join(RAIZ, 'web/imagenes/casa'), exist_ok=True)
hechas = 0
for n, ruta in sorted(entradas.items()):
    if n not in orden: sys.exit(f'{n}: no esta en fotos-casa-orden.tsv')
    idi = f'casa-{n}'
    im = Image.open(ruta).convert('RGB'); w, h = im.size
    if w / h > 4 / 3: nw = round(h * 4 / 3); x = (w - nw) // 2; im = im.crop((x, 0, x + nw, h))
    else: nh = round(w * 3 / 4); y = (h - nh) // 2; im = im.crop((0, y, w, y + nh))
    # (las de antes de esta foto, fuera: cambia la huella)
    for viejo in (lista.get(idi) or {}).get('archivos', {}).values():
        try: os.remove(os.path.join(RAIZ, 'web', viejo))
        except FileNotFoundError: pass
    arch = {}
    for a in ANCHOS:
        r = im.resize((a, a * 3 // 4), Image.LANCZOS)
        for q in (80, 76, 72, 66, 60):
            b = io.BytesIO(); r.save(b, 'WEBP', quality=q, method=6); d = b.getvalue()
            if len(d) <= TOPE[a] * 1024: break
        ruta_w = f'imagenes/casa/{idi}-{a}.{hashlib.sha256(d).hexdigest()[:8]}.webp'
        open(os.path.join(RAIZ, 'web', ruta_w), 'wb').write(d); arch[str(a)] = ruta_w
    c = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    lista[idi] = {'proporcion': [4, 3], 'archivos': arch, 'color': '#%02x%02x%02x' % c}
    k = clave(orden[n])
    if nombres.get(k, n) != n: sys.exit(f'{n}: «{orden[n]}» ya tiene la foto {nombres[k]}')
    nombres[k] = n; hechas += 1
lista = dict(sorted(lista.items())); nombres = dict(sorted(nombres.items(), key=lambda x: x[1]))
json.dump(lista, open(fl, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(fl, 'a').write('\n')
json.dump(nombres, open(fn, 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(fn, 'a').write('\n')
peso = sum(os.path.getsize(os.path.join(RAIZ, 'web', f)) for x in lista.values() for f in x['archivos'].values())
print(f'{hechas} fotos pasadas; en total {len(lista)} recetas con foto de la casa, {peso / 1048576:.1f} MB')
