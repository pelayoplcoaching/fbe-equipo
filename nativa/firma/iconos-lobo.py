#!/usr/bin/env python3
"""(App Store, 15/12/2026) Los iconos de la app con el lobo de «La travesía».

Uso: python3 nativa/firma/iconos-lobo.py lavanda=ruta.png rio=ruta.png ...
  · Cada imagen se recorta al centro en cuadrado, se pasa a 1024 × 1024 sin transparencia y queda en el catálogo de imágenes
    como AppIcon-Lobo-<id>.appiconset (un solo icono universal).
  · Después apunta en el proyecto (solo en el objetivo App, Debug y Release) ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES con
    todos los AppIcon-Lobo-* que haya en el catálogo, para que Xcode los meta en el Info.plist (CFBundleAlternateIcons) y la app
    los ofrezca (Iconos.swift; si un lobo no tiene icono, no se ofrece).
  · Se puede repetir: sustituye la imagen de ese lobo y vuelve a escribir la lista.
Sin argumentos, solo vuelve a escribir la lista (por ejemplo, tras borrar uno a mano).
"""
import json
import os
import re
import sys

from PIL import Image

RAIZ = os.environ.get('FBE_IOS_RAIZ') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'ios', 'App'))
CATALOGO = os.path.join(RAIZ, 'App', 'Assets.xcassets')
PROYECTO = os.path.join(RAIZ, 'App.xcodeproj', 'project.pbxproj')
# Los de LOBOS en web/src/logica/travesia-ruta.js, menos «tiza», que es el icono de siempre
LOBOS = ['lavanda', 'rio', 'oro', 'nieve', 'noche', 'brasa']


def poner_icono(lobo, ruta):
    if lobo not in LOBOS:
        sys.exit(f'«{lobo}» no es un lobo con icono ({", ".join(LOBOS)})')
    im = Image.open(ruta)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        fondo = Image.new('RGB', im.size, im.getpixel((2, 2))[:3])
        fondo.paste(im, mask=im.split()[-1])
        im = fondo
    else:
        im = im.convert('RGB')
    lado = min(im.size)
    x, y = (im.width - lado) // 2, (im.height - lado) // 2
    im = im.crop((x, y, x + lado, y + lado)).resize((1024, 1024), Image.LANCZOS)
    carpeta = os.path.join(CATALOGO, f'AppIcon-Lobo-{lobo}.appiconset')
    os.makedirs(carpeta, exist_ok=True)
    im.save(os.path.join(carpeta, 'icono.png'), optimize=True)
    with open(os.path.join(carpeta, 'Contents.json'), 'w', encoding='utf-8') as f:
        json.dump({'images': [{'filename': 'icono.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}],
                   'info': {'author': 'xcode', 'version': 1}}, f, indent=2)
        f.write('\n')
    print(f'AppIcon-Lobo-{lobo}: {ruta} -> 1024 × 1024')


def escribir_lista():
    hay = sorted(n[:-len('.appiconset')] for n in os.listdir(CATALOGO)
                 if n.startswith('AppIcon-Lobo-') and n.endswith('.appiconset')
                 and os.path.exists(os.path.join(CATALOGO, n, 'icono.png')))
    with open(PROYECTO, encoding='utf-8') as f:
        s = f.read()
    linea = f'\t\t\t\tASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "{" ".join(hay)}";\n'
    cambiados = 0

    def en_bloque(m):
        nonlocal cambiados
        b = m.group(0)
        if 'INFOPLIST_FILE = App/Info.plist;' not in b:
            return b
        b = re.sub(r'\t*ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = [^\n]*\n', '', b)
        if hay:
            b = b.replace('ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\n', 'ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;\n' + linea, 1)
        cambiados += 1
        return b

    s = re.sub(r'buildSettings = \{.*?\n\t\t\t\};', en_bloque, s, flags=re.S)
    if cambiados != 2:
        sys.exit(f'Esperaba 2 configuraciones del objetivo App (Debug y Release) y hay {cambiados}')
    with open(PROYECTO, 'w', encoding='utf-8') as f:
        f.write(s)
    print('Iconos en la app:', ', '.join(hay) if hay else 'ninguno')


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        if '=' not in arg:
            sys.exit('Cada imagen va como lobo=ruta.png')
        lobo, ruta = arg.split('=', 1)
        poner_icono(lobo.strip(), ruta.strip())
    escribir_lista()
