#!/usr/bin/env python3
"""Las pegatinas del chat (migración 154): de los PNG que genera Pelayo (lobo sobre verde #00B140, sin texto) a las
imágenes de la app, iguales en las 200: sin el verde, recortadas, con borde blanco, una sombra suave y lo que pone cada
una (datos/pegatinas-catalogo.js) abajo, en la letra de la app. Salen a 512 y 256 px (webp) en web/imagenes/pegatinas/ y
se apuntan en web/src/datos/imagenes-pegatinas.json, que es lo que hace que salgan en el panel.

Uso:
  python3 scripts/pegatinas.py <carpeta con los PNG> --desde 1        # numera por orden de nombre: p001, p002…
  python3 scripts/pegatinas.py <archivo.png> --clave p035              # una sola
  python3 scripts/pegatinas.py --prueba                                # una de prueba (no toca la lista)
Necesita Pillow y la letra Archivo Black (fc-list | grep -i archivo).
"""
import argparse, hashlib, io, json, os, re, sys, textwrap
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOGO = os.path.join(RAIZ, 'web/src/datos/pegatinas-catalogo.js')
LISTA = os.path.join(RAIZ, 'web/src/datos/imagenes-pegatinas.json')
CARPETA = os.path.join(RAIZ, 'web/imagenes/pegatinas')
LETRAS = ['/usr/share/fonts/truetype/google-fonts/ofl/archivoblack/ArchivoBlack-Regular.ttf']
VERDE = (0, 177, 64)
NOCHE = (30, 21, 72)   # el morado noche de la casa (#1E1548), el borde de las letras
LADO = 1024            # se trabaja a 1024 y se reduce al final


def catalogo():
    t = open(CATALOGO, encoding='utf8').read()
    j = t[t.index('/* CATALOGO */') + len('/* CATALOGO */'):t.index('/* FIN */')]
    return {k: rot for k, rot, _g, _e in json.loads(j)['pegatinas']}


def sin_verde(im):
    """El fondo verde, fuera: la distancia al verde da la transparencia, y en el borde se le quita el verde que queda."""
    im = im.convert('RGBA')
    r, g, b, a = im.split()
    # cuánto «más verde que lo demás» es cada punto (0 en el lobo, alto en el fondo)
    exceso = ImageChops.subtract(g, ImageChops.lighter(r, b))
    # el verde de esta imagen (no siempre sale el mismo): la mediana del borde
    w, h = im.size
    borde = sorted([exceso.getpixel((x, y)) for x in range(0, w, 16) for y in (2, h - 3)] + [exceso.getpixel((x, y)) for y in range(0, h, 16) for x in (2, w - 3)])
    fondo = max(60, borde[len(borde) // 2])
    hi, lo = fondo * 0.82, fondo * 0.38
    # de «lo» (lobo) a «hi» (fondo): de opaco a transparente
    alfa = exceso.point(lambda v: 255 if v <= lo else 0 if v >= hi else int(255 * (hi - v) / (hi - lo)))
    alfa = ImageChops.multiply(alfa, a)
    # sin el halo verde: en los puntos del borde, el verde no pasa del mayor de los otros dos
    g2 = ImageChops.darker(g, ImageChops.lighter(r, b).point(lambda v: min(255, v + 12)))
    return Image.merge('RGBA', (r, g2, b, alfa))


def recortar(im):
    caja = im.split()[3].point(lambda v: 255 if v > 10 else 0).getbbox()
    return im.crop(caja) if caja else im


def letra(tam):
    for f in LETRAS:
        if os.path.exists(f):
            return ImageFont.truetype(f, tam)
    sys.exit('Falta la letra Archivo Black (fonts-archivo / Google Fonts)')


def maquetar(texto):
    """Cómo van las letras: en una línea o en dos (lo que deje la letra más grande, como mucho 150 px y 210 de alto)."""
    d = ImageDraw.Draw(Image.new('RGBA', (8, 8)))
    ancho_max, alto_max = LADO - 110, 230
    palabras = texto.split()
    opciones = [[texto]]
    if len(palabras) > 1:
        # el corte que deja las dos líneas más parecidas
        cortes = [(' '.join(palabras[:i]), ' '.join(palabras[i:])) for i in range(1, len(palabras))]
        opciones.append(list(min(cortes, key=lambda c: abs(len(c[0]) - len(c[1])))))
    mejor = None
    for lineas in opciones:
        for tam in range(150, 40, -4):
            f = letra(tam)
            borde = max(8, tam // 9)
            cajas = [d.textbbox((0, 0), l, font=f, stroke_width=borde) for l in lineas]
            alto = sum(c[3] - c[1] for c in cajas) + (len(lineas) - 1) * tam // 8
            if max(c[2] - c[0] for c in cajas) <= ancho_max and alto <= alto_max:
                # (una línea gana a dos si su letra no es mucho más pequeña)
                puntos = tam * (1.12 if len(lineas) == 1 else 1)
                if not mejor or puntos > mejor[0]:
                    mejor = (puntos, lineas, f, tam, borde, cajas, alto)
                break
    return mejor[1:]


def rotulo_en(lienzo, maqueta):
    """Lo que pone, abajo y centrado: blanco con borde morado noche."""
    lineas, f, tam, borde, cajas, alto = maqueta
    d = ImageDraw.Draw(lienzo)
    y = LADO - 36 - alto
    for l, c in zip(lineas, cajas):
        w = c[2] - c[0]
        d.text(((LADO - w) / 2 - c[0], y - c[1]), l, font=f, fill=(255, 255, 255, 255), stroke_width=borde, stroke_fill=NOCHE + (255,))
        y += (c[3] - c[1]) + tam // 8


def pegatina(png, texto):
    dibujo = recortar(sin_verde(Image.open(png)))
    maqueta = maquetar(texto)
    alto_rot = maqueta[-1] + 36
    # el dibujo, en lo de arriba (las letras pisan un poco el dibujo, como en una pegatina)
    caja_w, caja_h = LADO - 120, LADO - 40 - alto_rot + 70
    esc = min(caja_w / dibujo.width, caja_h / dibujo.height)
    dibujo = dibujo.resize((max(1, round(dibujo.width * esc)), max(1, round(dibujo.height * esc))), Image.LANCZOS)
    capa = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0))
    capa.paste(dibujo, ((LADO - dibujo.width) // 2, 30 + (caja_h - dibujo.height) // 2), dibujo)
    # el borde blanco (la silueta, engordada) y una sombra suave debajo
    alfa = capa.split()[3].point(lambda v: 255 if v > 40 else 0)
    silueta = alfa.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(1.2))
    sombra = Image.new('RGBA', (LADO, LADO), (20, 12, 50, 0))
    sombra.putalpha(silueta.filter(ImageFilter.GaussianBlur(10)).point(lambda v: v * 55 // 255))
    sombra = ImageChops.offset(sombra, 0, 10)
    blanco = Image.new('RGBA', (LADO, LADO), (255, 255, 255, 0))
    blanco.putalpha(silueta)
    lienzo = Image.alpha_composite(Image.alpha_composite(sombra, blanco), capa)
    rotulo_en(lienzo, maqueta)
    return lienzo


def guardar(lienzo, clave, lista):
    os.makedirs(CARPETA, exist_ok=True)
    for f in os.listdir(CARPETA):
        if re.match(rf'^{clave}-\d+\.[0-9a-f]{{8}}\.webp$', f):
            os.remove(os.path.join(CARPETA, f))
    archivos = {}
    for ancho in (256, 512):
        im = lienzo.resize((ancho, ancho), Image.LANCZOS)
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=84 if ancho == 512 else 86, method=6)
        datos = b.getvalue()
        h = hashlib.sha1(datos).hexdigest()[:8]
        nombre = f'{clave}-{ancho}.{h}.webp'
        open(os.path.join(CARPETA, nombre), 'wb').write(datos)
        archivos[str(ancho)] = f'imagenes/pegatinas/{nombre}'
    lista[clave] = {'proporcion': [1, 1], 'archivos': archivos}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('origen', nargs='?')
    ap.add_argument('--desde', type=int, default=None)
    ap.add_argument('--clave')
    ap.add_argument('--prueba', action='store_true')
    a = ap.parse_args()
    cat = catalogo()
    if a.prueba:
        im = Image.new('RGB', (1024, 1024), VERDE)
        d = ImageDraw.Draw(im)
        d.ellipse((260, 150, 760, 650), fill=(84, 56, 216))
        d.ellipse((380, 300, 450, 370), fill=(242, 194, 48)); d.ellipse((570, 300, 640, 370), fill=(242, 194, 48))
        d.rectangle((420, 620, 600, 900), fill=(160, 140, 255))
        p = '/tmp/pegatina-prueba.png'; im.save(p)
        out = pegatina(p, cat['p001'])
        out.save('/tmp/pegatina-prueba-salida.png')
        print('Prueba: /tmp/pegatina-prueba-salida.png')
        return
    lista = json.load(open(LISTA, encoding='utf8')) if os.path.exists(LISTA) else {}
    if a.clave:
        pares = [(a.origen, a.clave)]
    else:
        pngs = sorted(f for f in os.listdir(a.origen) if f.lower().endswith('.png'))
        pares = [(os.path.join(a.origen, f), f'p{a.desde + i:03d}') for i, f in enumerate(pngs)]
    for png, clave in pares:
        if clave not in cat:
            sys.exit(f'{clave} no está en el catálogo')
        guardar(pegatina(png, cat[clave]), clave, lista)
        print(clave, cat[clave], '←', os.path.basename(png))
    orden = sorted(lista)
    json.dump({k: lista[k] for k in orden}, open(LISTA, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(f'{len(pares)} pegatinas; {len(lista)} en la lista')


if __name__ == '__main__':
    main()
