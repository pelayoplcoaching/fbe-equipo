# Las fotos de comer fuera por cadenas (24/12/2026): las 33 que genera Pelayo («Fotos de las cadenas - prompts.md») → WebP y su lista en
# web/src/datos/imagenes-cadenas.json. Qué foto lleva cada plato está en web/src/datos/cadenas-fotos.json.
#   python3 scripts/cadenas-fotos.py <carpeta con 01-cadena-hamburguesa.png…>
# Se ven a 56 px: cada una va recortada al plato (centro y lado, en partes de la foto) para que se reconozca.
import hashlib, io, json, pathlib, re, sys
from PIL import Image
raiz = pathlib.Path(__file__).resolve().parents[1] / 'web'
ruta, carpeta = raiz / 'src/datos/imagenes-cadenas.json', raiz / 'imagenes/cadenas'
carpeta.mkdir(parents=True, exist_ok=True)
CORTE = {
    'hamburguesa': (.481, .477, .68), 'hamburguesa-queso': (.49, .435, .68), 'hamburguesa-doble-queso': (.483, .475, .65), 'hamburguesa-doble': (.494, .475, .69),
    'hamburguesa-beicon': (.48, .477, .74), 'hamburguesa-completa': (.477, .493, .76), 'hamburguesa-vegetal': (.535, .455, .79), 'hamburguesa-pollo': (.492, .464, .74),
    'sandwich-vegetal-queso': (.477, .456, .74), 'nuggets': (.475, .48, .82), 'alitas': (.477, .473, .8), 'alitas-barbacoa': (.475, .48, .7), 'tiras-pollo': (.471, .495, .8),
    'pollo-frito': (.502, .492, .82), 'ensalada-cesar': (.49, .505, .84), 'ensalada-queso-cabra': (.494, .503, .8), 'ensalada-pollo-crujiente': (.503, .495, .82),
    'bocadillo-pollo': (.492, .503, .78), 'bocadillo-teriyaki': (.477, .492, .76), 'bocadillo-pavo': (.504, .47, .76), 'bocadillo-pollo-barbacoa': (.494, .494, .76), 'bocadillo-vegano': (.478, .465, .74),
    'pizza-4-quesos': (.5, .5, .68), 'pizza-hawaiana': (.498, .504, .67), 'pizza-barbacoa': (.487, .49, .66), 'pizza-huerta': (.486, .504, .62),
    'ensalada-verde': (.486, .515, .78), 'patatas-fritas': (.5, .5, .86), 'aros-cebolla': (.49, .492, .8), 'mazorca': (.483, .462, .62), 'arroz-tarrina': (.494, .515, .64), 'champinones-plancha': (.483, .512, .78),
}
def guardar(n, im, tamanos, calidad=82):
    archivos = {}
    for v in carpeta.glob(f'{n}-*.webp'):
        if re.fullmatch(rf'{n}-\d+\.[0-9a-f]{{8}}\.webp', v.name): v.unlink()
    for t in tamanos:
        b = io.BytesIO(); im.resize((t, round(t * im.height / im.width)), Image.Resampling.LANCZOS).save(b, 'WEBP', quality=calidad, method=6)
        nombre = f'{n}-{t}.{hashlib.sha256(b.getvalue()).hexdigest()[:8]}.webp'
        (carpeta / nombre).write_bytes(b.getvalue()); archivos[str(t)] = f'imagenes/cadenas/{nombre}'
    r, g, b = im.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    return {'archivos': archivos, 'color': f'#{r:02x}{g:02x}{b:02x}'}
fotos = {re.sub(r'^\d+-', '', p.stem): p for p in pathlib.Path(sys.argv[1]).iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp')}
lista = json.loads(ruta.read_text()) if ruta.exists() else {}
for n, (cx, cy, l) in CORTE.items():
    f = fotos.get(f'cadena-{n}')
    if not f: continue
    im = Image.open(f).convert('RGB'); w = im.width; lado = round(l * w)
    x, y = (min(max(round(c * w) - lado // 2, 0), w - lado) for c in (cx, cy))
    lista[f'cadena-{n}'] = {'proporcion': [1, 1], **guardar(f'cadena-{n}', im.crop((x, y, x + lado, y + lado)), (96, 192))}
if 'cadenas-cabecera' in fotos:  # apaisada, 11:5: la bandeja entera, con el vaso
    im = Image.open(fotos['cadenas-cabecera']).convert('RGB'); w, h = im.size; al = round(w * 5 / 11); y = round(h * .461 - al / 2)
    lista['cadenas-cabecera'] = {'proporcion': [11, 5], **guardar('cadenas-cabecera', im.crop((0, y, w, y + al)), (480, 960), 80)}
ruta.write_text(json.dumps(dict(sorted(lista.items())), ensure_ascii=False, indent=2) + '\n')
print(len(lista), 'fotos;', round(sum(f.stat().st_size for f in carpeta.glob('*.webp')) / 1024), 'KB')
