#!/usr/bin/env python3
"""Los lobos del cuestionario del bloque nuevo (24/12/2026): de los PNG que genera Pelayo (lobo sobre verde, sin texto) a las
imágenes de la app: sin el verde, con el borde blanco y la sombra de las pegatinas y sin letras. Las parejas de un mismo paso
(cuest-dias-a y cuest-dias-b) se recortan con la misma caja, para que al cambiar de postura el lobo no salte de sitio. Salen a
320 y 640 px (webp) en web/imagenes/cuest/ y se apuntan en web/src/datos/imagenes-cuest.json (con el trozo del cuestionario).
Las escenas (cuest-portada y cuest-fondo) van enteras, en vertical, a 480 y 960.

Uso: python3 scripts/lobos-cuestionario.py <carpeta con los PNG, con su nombre: cuest-….png o cromo-….png>

(1/1/2027) Los de la comunidad (com-….png, el lobo solo o con la manada): python3 scripts/lobos-cuestionario.py <carpeta> comunidad
Van a web/imagenes/comunidad/ y a web/src/datos/imagenes-comunidad.json, cada uno con su propia proporción (sin aire de más a los
lados ni arriba, que en la hoja se pintan todos a la misma altura).
"""
import hashlib, io, json, os, re, sys
import cv2, numpy as np
from PIL import Image, ImageChops, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pegatinas import sin_verde, RAIZ

LISTA = os.path.join(RAIZ, 'web/src/datos/imagenes-cuest.json')
CARPETA = os.path.join(RAIZ, 'web/imagenes/cuest')
ESCENAS = {'cuest-portada', 'cuest-fondo'}
LADO, MARGEN = 1280, 44


def limpio(png):
    """Sin el verde y sin las motas sueltas (el polvo de tiza), que con el borde blanco se harían manchas."""
    im = sin_verde(Image.open(png).convert('RGB').resize((1254, 1254), Image.LANCZOS))
    a = np.array(im.split()[3])
    n, etiquetas, datos, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), connectivity=8)
    quedan = np.zeros(n, np.uint8)
    for i in range(1, n):
        quedan[i] = 1 if datos[i, cv2.CC_STAT_AREA] >= 260 else 0
    cerca = cv2.dilate(quedan[etiquetas], np.ones((5, 5), np.uint8))
    im.putalpha(Image.fromarray(np.where(cerca > 0, a, 0).astype(np.uint8)))
    return im


def caja_de(ims):
    cajas = [im.split()[3].point(lambda v: 255 if v > 10 else 0).getbbox() for im in ims]
    return min(c[0] for c in cajas), min(c[1] for c in cajas), max(c[2] for c in cajas), max(c[3] for c in cajas)


def lobo(im, caja, cuadrado=True):
    d = im.crop(caja)
    esc = (LADO - 2 * MARGEN) / max(d.size)
    d = d.resize((round(d.width * esc), round(d.height * esc)), Image.LANCZOS)
    W, H = (LADO, LADO) if cuadrado else (d.width + 2 * MARGEN, d.height + 2 * MARGEN)
    capa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # (con los pies abajo, siempre a la misma altura: el lobo se apoya en el panel)
    capa.paste(d, ((W - d.width) // 2, H - MARGEN - d.height), d)
    alfa = capa.split()[3].point(lambda v: 255 if v > 40 else 0)
    silueta = alfa.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(1.4))
    sombra = Image.new('RGBA', (W, H), (20, 12, 50, 0))
    sombra.putalpha(silueta.filter(ImageFilter.GaussianBlur(11)).point(lambda v: v * 60 // 255))
    sombra = ImageChops.offset(sombra, 0, 10)
    blanco = Image.new('RGBA', (W, H), (255, 255, 255, 0))
    blanco.putalpha(silueta)
    return Image.alpha_composite(Image.alpha_composite(sombra, blanco), capa)


def guardar(im, clave, anchos, lista, proporcion):
    os.makedirs(CARPETA, exist_ok=True)
    for f in os.listdir(CARPETA):
        if re.match(rf'^{clave}-\d+\.[0-9a-f]{{8}}\.webp$', f):
            os.remove(os.path.join(CARPETA, f))
    archivos = {}
    for ancho in anchos:
        b = io.BytesIO()
        im.resize((ancho, round(ancho * im.height / im.width)), Image.LANCZOS).save(b, 'WEBP', quality=86, method=6)
        nombre = f'{clave}-{ancho}.{hashlib.sha1(b.getvalue()).hexdigest()[:8]}.webp'
        open(os.path.join(CARPETA, nombre), 'wb').write(b.getvalue())
        archivos[str(ancho)] = f'imagenes/{os.path.basename(CARPETA)}/{nombre}'
    lista[clave] = {'proporcion': proporcion, 'archivos': archivos}


def sin_reflejo(im):
    """(solo los de la comunidad, que no llevan nada verde) El brillo dorado pintado sobre el verde, otra vez dorado."""
    d = np.array(im).astype(np.int16)
    r, g, b = d[..., 0], d[..., 1], d[..., 2]
    d[..., 1] = np.where(g > np.maximum(r, b) + 3, np.round(.87 * r + .13 * b), g)
    return Image.fromarray(d.astype(np.uint8), 'RGBA')


def comunidad(origen):
    global LISTA, CARPETA
    LISTA, CARPETA = LISTA.replace('imagenes-cuest', 'imagenes-comunidad'), os.path.join(RAIZ, 'web/imagenes/comunidad')
    lista = json.load(open(LISTA, encoding='utf8')) if os.path.exists(LISTA) else {}
    nombres = sorted(f[:-4] for f in os.listdir(origen) if re.match(r'^com-[a-z-]+\.png$', f))
    for n in nombres:
        im = sin_reflejo(limpio(os.path.join(origen, f'{n}.png')))
        im = lobo(im, caja_de([im]), cuadrado=False)
        guardar(im, n, (320, 640), lista, [im.width, im.height])
    json.dump({k: lista[k] for k in sorted(lista)}, open(LISTA, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(f'{len(nombres)} imágenes de la comunidad; {len(lista)} en la lista')


def main():
    origen = sys.argv[1]
    if len(sys.argv) > 2 and sys.argv[2] == 'comunidad':
        return comunidad(origen)
    lista = json.load(open(LISTA, encoding='utf8')) if os.path.exists(LISTA) else {}
    nombres = sorted(f[:-4] for f in os.listdir(origen) if re.match(r'^(cuest|cromo)-[a-z-]+\.png$', f))
    parejas = {}
    for n in nombres:
        parejas.setdefault(re.sub(r'-[ab]$', '', n), []).append(n)
    for grupo in parejas.values():
        if grupo[0] in ESCENAS:
            im = Image.open(os.path.join(origen, f'{grupo[0]}.png')).convert('RGB')
            guardar(im, grupo[0], (480, 960), lista, [9, 16])
            lista[grupo[0]]['color'] = '#1e1548'
            continue
        ims = [limpio(os.path.join(origen, f'{n}.png')) for n in grupo]
        caja = caja_de(ims)
        for n, im in zip(grupo, ims):
            guardar(lobo(im, caja), n, (320, 640), lista, [1, 1])
    json.dump({k: lista[k] for k in sorted(lista)}, open(LISTA, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(f'{len(nombres)} imágenes; {len(lista)} en la lista')


if __name__ == '__main__':
    main()
