# Los dibujos de los tipos de máquina que no tienen ejercicio con el suyo (maq-<tipo>.png, los genera Pelayo) → WebP de 192 y 512 y su
# lista en web/src/datos/imagenes-maquinas.json. python3 scripts/maquinas/dibujos.py <carpeta con los .png>
import hashlib, io, json, pathlib, re, sys
from PIL import Image
raiz = pathlib.Path(__file__).resolve().parents[2] / 'web'
ruta, carpeta = raiz / 'src/datos/imagenes-maquinas.json', raiz / 'imagenes/maquina'
carpeta.mkdir(parents=True, exist_ok=True)
lista = json.loads(ruta.read_text()) if ruta.exists() else {}
for f in sorted(pathlib.Path(sys.argv[1]).rglob('maq-*.png')):
    n = f.stem
    assert re.fullmatch(r'maq-[a-z-]+', n), n
    im = Image.open(f).convert('RGB')
    lado = min(im.size)
    im = im.crop(((im.width - lado) // 2, (im.height - lado) // 2, (im.width + lado) // 2, (im.height + lado) // 2))
    for v in carpeta.glob('*.webp'):
        if re.fullmatch(rf'{n}-\d+\.[0-9a-f]{{8}}\.webp', v.name): v.unlink()
    archivos = {}
    for t in (192, 512):
        b = io.BytesIO(); im.resize((t, t), Image.Resampling.LANCZOS).save(b, 'WEBP', quality=82, method=6)
        nombre = f'{n}-{t}.{hashlib.sha256(b.getvalue()).hexdigest()[:8]}.webp'
        (carpeta / nombre).write_bytes(b.getvalue()); archivos[str(t)] = f'imagenes/maquina/{nombre}'
    r, g, b = im.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    lista[n] = {'proporcion': [1, 1], 'archivos': archivos, 'color': '#' + ''.join(f'{round(c * .85 + 128 * .15):02x}' for c in (r, g, b))}
ruta.write_text(json.dumps(dict(sorted(lista.items())), ensure_ascii=False, indent=2) + '\n')
print(len(lista), 'dibujos')
