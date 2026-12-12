#!/usr/bin/env python3
# Los iconos y la pantalla de arranque de la app de Android, a partir del icono de la web pensado para Android
# (web/iconos/icono-maskable-512.png: el lobo y la luna dentro de la zona segura). Se ejecuta a mano si cambia el icono:
#   python3 nativa/iconos-android.py
# El icono adaptable de Android tiene 108 dp y enseña el círculo central de 72 dp: el dibujo va al 90 % (la luna entera
# queda dentro de lo que se ve) sobre el color de su fondo, para que al moverlo el sistema no asome un borde.
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
RES = RAIZ / 'nativa/android/app/src/main/res'
ORIGEN = Image.open(RAIZ / 'web/iconos/icono-maskable-512.png').convert('RGBA')
NOCHE = (0x1E, 0x15, 0x48, 255)          # la noche de la portada (como en el iPhone)
DENSIDADES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def media_borde(img):
    """El color del borde del dibujo (para rellenar alrededor sin que se note)."""
    w, h = img.size
    px = [img.getpixel((x, y)) for x in range(0, w, 8) for y in (0, h - 1)] + [img.getpixel((x, y)) for y in range(0, h, 8) for x in (0, w - 1)]
    return tuple(sum(p[i] for p in px) // len(px) for i in range(3)) + (255,)


FONDO = media_borde(ORIGEN)


def cuadrado(lado, escala=1.0):
    lienzo = Image.new('RGBA', (lado, lado), FONDO)
    d = round(lado * escala)
    dib = ORIGEN.resize((d, d), Image.LANCZOS)
    lienzo.alpha_composite(dib, ((lado - d) // 2, (lado - d) // 2))
    return lienzo


def redondo(lado):
    img = cuadrado(lado)
    mascara = Image.new('L', (lado * 4, lado * 4), 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, lado * 4 - 1, lado * 4 - 1), fill=255)
    img.putalpha(mascara.resize((lado, lado), Image.LANCZOS))
    return img


for nombre, f in DENSIDADES.items():
    carpeta = RES / f'mipmap-{nombre}'
    carpeta.mkdir(parents=True, exist_ok=True)
    cuadrado(round(48 * f)).save(carpeta / 'ic_launcher.png', optimize=True)
    redondo(round(48 * f)).save(carpeta / 'ic_launcher_round.png', optimize=True)
    cuadrado(round(108 * f), 0.9).save(carpeta / 'ic_launcher_foreground.png', optimize=True)

# El fondo del icono adaptable, del mismo color que el borde del dibujo
(RES / 'values/ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
    f'    <color name="ic_launcher_background">#{FONDO[0]:02X}{FONDO[1]:02X}{FONDO[2]:02X}</color>\n</resources>\n')

# Pantalla de arranque: la noche, sin nada encima (como en el iPhone). Android 12 y siguientes ponen además el icono.
for png in RES.glob('drawable*/splash.png'):
    w, h = Image.open(png).size
    Image.new('RGB', (w, h), NOCHE[:3]).save(png, optimize=True)

print('Iconos y arranque de Android hechos; fondo del icono', '#%02X%02X%02X' % FONDO[:3])
