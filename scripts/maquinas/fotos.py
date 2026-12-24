# (24/12/2026) Las fotos de cada modelo que manda Pelayo → web/maquinas/fotos/<clave>.webp (960 de ancho como mucho) y mini/<clave>.webp
# (para la lista, entera, con el margen de su color de fondo), con de quién son en creditos.json. Después, unir.mjs.
# Uso: python3 scripts/maquinas/fotos.py "Technogym" technogym-mg85=foto.png technogym-mg50=otra.png
import json, pathlib, sys
from PIL import Image, ImageOps
raiz = pathlib.Path(__file__).resolve().parents[2] / 'web/maquinas/fotos'; (raiz / 'mini').mkdir(parents=True, exist_ok=True)
autor, pares = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
cred = raiz / 'creditos.json'; C = json.loads(cred.read_text()) if cred.exists() else {}
for clave, archivo in pares:
    im = ImageOps.exif_transpose(Image.open(archivo)).convert('RGBA')
    fondo = Image.new('RGBA', im.size, 'white'); fondo.alpha_composite(im); im = fondo.convert('RGB')
    if im.width < 600: print(f'OJO: {clave} solo mide {im.width} de ancho')
    g = im.copy(); g.thumbnail((960, 960), Image.Resampling.LANCZOS); g.save(raiz / f'{clave}.webp', 'WEBP', quality=82, method=6)
    ImageOps.pad(im, (168, 132), Image.Resampling.LANCZOS, color=im.getpixel((2, 2))).save(raiz / 'mini' / f'{clave}.webp', 'WEBP', quality=78, method=6)
    C[clave] = autor; print(clave, im.size, (raiz / f'{clave}.webp').stat().st_size, (raiz / 'mini' / f'{clave}.webp').stat().st_size)
cred.write_text(json.dumps(dict(sorted(C.items())), ensure_ascii=False, indent=2) + '\n')
