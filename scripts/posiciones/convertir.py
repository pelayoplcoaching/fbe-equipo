# La otra posición de cada ejercicio (24/12/2026): los dibujos que genera Pelayo → WebP de 192 y 512 y su lista en
# web/src/datos/imagenes-posiciones.json, con el nombre «<ilustración de ahora>--inicio» o «--final» (el de la que faltaba).
#   python3 scripts/posiciones/convertir.py <carpeta con 01.png, 02.png…>     (el número, el de pedidas.txt; valen también jpg y webp)
# «26-inicio.png» o «26-final.png»: además, la posición que ya había, rehecha para esa pareja (el 26, con el encuadre del nuevo)
import hashlib, io, json, pathlib, re, sys
from PIL import Image
aqui = pathlib.Path(__file__).resolve(); raiz = aqui.parents[2] / 'web'
ruta, carpeta = raiz / 'src/datos/imagenes-posiciones.json', raiz / 'imagenes/posicion'
carpeta.mkdir(parents=True, exist_ok=True)
lista = json.loads(ruta.read_text()) if ruta.exists() else {}
pedidas = {int(n): (i.strip(), d.strip()) for n, i, d in (l.split('|') for l in (aqui.parent / 'pedidas.txt').read_text().splitlines() if l and l[0] != '#')}
for f in sorted(p for p in pathlib.Path(sys.argv[1]).iterdir() if re.fullmatch(r'\d+(-inicio|-final)?\.(png|jpe?g|webp)', p.name)):
    num, _, cual = f.stem.partition('-'); base, hay = pedidas[int(num)]
    n = f"{base}--{cual or ('inicio' if hay == 'final' else 'final')}"
    im = Image.open(f).convert('RGB'); lado = min(im.size)
    im = im.crop(((im.width - lado) // 2, (im.height - lado) // 2, (im.width + lado) // 2, (im.height + lado) // 2))
    for v in carpeta.glob('*.webp'):
        if re.fullmatch(rf'{n}-\d+\.[0-9a-f]{{8}}\.webp', v.name): v.unlink()
    archivos = {}
    for t in (192, 512):
        b = io.BytesIO(); im.resize((t, t), Image.Resampling.LANCZOS).save(b, 'WEBP', quality=82, method=6)
        nombre = f'{n}-{t}.{hashlib.sha256(b.getvalue()).hexdigest()[:8]}.webp'
        (carpeta / nombre).write_bytes(b.getvalue()); archivos[str(t)] = f'imagenes/posicion/{nombre}'
    r, g, b = im.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    lista[n] = {'proporcion': [1, 1], 'archivos': archivos, 'color': '#' + ''.join(f'{round(c * .85 + 128 * .15):02x}' for c in (r, g, b))}
ruta.write_text(json.dumps(dict(sorted(lista.items())), ensure_ascii=False, indent=2) + '\n')
print(len(lista), 'con las dos posiciones')
