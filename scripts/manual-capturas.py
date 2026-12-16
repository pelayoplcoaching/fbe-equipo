# (Manual de la app, 14/12/2026) Las capturas del manual (PNG de 780 x 1688, de scripts/manual-capturas.mjs) a .webp de 300
# y 600 px de ancho con su huella, en web/imagenes/manual/, y su entrada en web/src/datos/imagenes-manual.json.
# Uso: python3 -I scripts/manual-capturas.py <carpeta con los .png> <repo>
import sys, os, glob, json, hashlib, io
from PIL import Image, ImageStat

src, repo = sys.argv[1], sys.argv[2]
dest = os.path.join(repo, 'web/imagenes/manual')
jpath = os.path.join(repo, 'web/src/datos/imagenes-manual.json')
os.makedirs(dest, exist_ok=True)
d = json.load(open(jpath)) if os.path.exists(jpath) else {}

def color(im):
    s = ImageStat.Stat(im.convert('RGB')).mean
    return '#' + ''.join(f'{round(c * 0.85 + 128 * 0.15):02x}' for c in s)

for f in sorted(glob.glob(os.path.join(src, '*.png'))):
    id_ = os.path.basename(f)[:-4]
    im = Image.open(f).convert('RGB')
    w, h = im.size
    arch = {}
    for t in (300, 600):
        b = io.BytesIO()
        im.resize((t, round(h * t / w)), Image.LANCZOS).save(b, 'WEBP', quality=80, method=6)
        datos = b.getvalue()
        hsh = hashlib.sha256(datos).hexdigest()[:8]
        for viejo in glob.glob(os.path.join(dest, f'{id_}-{t}.*.webp')):
            os.remove(viejo)
        open(os.path.join(dest, f'{id_}-{t}.{hsh}.webp'), 'wb').write(datos)
        arch[str(t)] = f'imagenes/manual/{id_}-{t}.{hsh}.webp'
    d[id_] = {'proporcion': [195, 422], 'archivos': arch, 'color': color(im.resize((32, 64)))}
    print('  ', id_)

json.dump(dict(sorted(d.items())), open(jpath, 'w'), ensure_ascii=False, indent=2)
open(jpath, 'a').write('\n')
print('capturas en la lista:', len(d))
