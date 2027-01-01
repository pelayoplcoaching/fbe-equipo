#!/usr/bin/env python3
# Las ilustraciones de FBE Esencial (<Arte id>): de los PNG que manda Pelayo (3:2, con la escena en el centro y margenes
# amplios; el nombre del archivo es el id) a WebP en 16:9, a 240, 720 y 1080 de ancho, en web/imagenes/esencial/, y su
# entrada en web/src/datos/imagenes-esencial.json (con el color medio, un 15 % hacia el gris, para pintarlo mientras carga).
#   python3 scripts/arte-esencial.py <carpeta con los PNG>      (necesita Pillow)
# (27/12/2026) Con otra lista y otra carpeta de web/imagenes, por ejemplo las del panel, que viajan con su trozo:
#   python3 scripts/arte-esencial.py <carpeta> imagenes-trozos.json coach
import hashlib, io, json, pathlib, sys
from PIL import Image

raiz = pathlib.Path(__file__).resolve().parent.parent / 'web'
ruta = raiz / 'src' / 'datos' / 'imagenes-esencial.json'
destino = raiz / 'imagenes' / 'esencial'
ANCHOS = (240, 720, 1080)

def una(png, lista):
    ident = png.stem
    with Image.open(png) as im:
        im = im.convert('RGB')
        w, h = im.size
        alto = round(w * 9 / 16)
        if alto > h:
            ancho = round(h * 16 / 9); izq = (w - ancho) // 2; im = im.crop((izq, 0, izq + ancho, h))
        else:
            arriba = (h - alto) // 2; im = im.crop((0, arriba, w, arriba + alto))
        archivos = {}
        for viejo in destino.glob(f'{ident}-*.webp'):
            if viejo.stem.rsplit('-', 1)[0] == ident: viejo.unlink()
        for a in ANCHOS:
            peq = im.resize((a, round(a * 9 / 16)), Image.Resampling.LANCZOS)
            b = io.BytesIO(); peq.save(b, 'WEBP', quality=78, method=6)
            datos = b.getvalue()
            nombre = f'{ident}-{a}.{hashlib.sha256(datos).hexdigest()[:8]}.webp'
            (destino / nombre).write_bytes(datos)
            archivos[str(a)] = f'imagenes/{destino.name}/{nombre}'
        r, g, b_ = im.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    lista[ident] = {'proporcion': [16, 9], 'archivos': archivos, 'color': '#' + ''.join(f'{round(c * .85 + 128 * .15):02x}' for c in (r, g, b_))}
    return ident

if __name__ == '__main__':
    if len(sys.argv) not in (2, 4): sys.exit('uso: arte-esencial.py <carpeta> [<lista.json> <carpeta de web/imagenes>]')
    if len(sys.argv) == 4: ruta, destino = ruta.with_name(sys.argv[2]), raiz / 'imagenes' / sys.argv[3]
    destino.mkdir(parents=True, exist_ok=True)
    lista = json.loads(ruta.read_text())
    hechas = [una(p, lista) for p in sorted(pathlib.Path(sys.argv[1]).glob('*.png'))]
    ruta.write_text(json.dumps(lista, ensure_ascii=False, indent=2) + '\n')
    print(f'{len(hechas)} ilustraciones: {", ".join(hechas)}')
