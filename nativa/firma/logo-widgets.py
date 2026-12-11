#!/usr/bin/env python3
"""(Widgets) El logo de la app, en pequeño, para los widgets: escribe nativa/ios/App/FBEWidgets/Logo.swift con el icono
(el lobo delante de la luna, de AppIcon) y el lobo blanco solo (web/iconos/lobo-mono-512.png, para la pantalla
bloqueada y la pantalla de inicio tintada), metidos como texto (base64) para no tocar el catálogo de imágenes de la
extensión. Además añade Logo.swift al proyecto de Xcode (grupo y compilación de FBEWidgets) si aún no está.

Se vuelve a correr si cambia el icono: python3 nativa/firma/logo-widgets.py
"""
import base64
import io
import os
import sys

from PIL import Image

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ICONO = os.path.join(RAIZ, 'nativa/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
MONO = os.path.join(RAIZ, 'web/iconos/lobo-mono-512.png')
SALIDA = os.path.join(RAIZ, 'nativa/ios/App/FBEWidgets/Logo.swift')
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')

# 22 puntos a 3x: cabe de sobra el tamaño al que se pinta (16-18 puntos)
LADO_ICONO = 66
LADO_MONO = 54


def b64(im, formato, **op):
    b = io.BytesIO()
    im.save(b, formato, **op)
    return base64.b64encode(b.getvalue()).decode('ascii')


def trozos(s, n=100):
    # Un literal de varias líneas (una cadena larga de «+» haría muy lento el compilador); los saltos de línea se
    # saltan al leerlo (.ignoreUnknownCharacters)
    return '        """\n' + '\n'.join(f'        {s[i:i + n]}' for i in range(0, len(s), n)) + '\n        """'



def main():
    icono = Image.open(ICONO).convert('RGB').resize((LADO_ICONO, LADO_ICONO), Image.LANCZOS)
    mono = Image.open(MONO).convert('RGBA')
    mono = mono.crop(mono.getbbox())
    lado = max(mono.size)
    cuadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    cuadro.paste(mono, ((lado - mono.width) // 2, (lado - mono.height) // 2), mono)
    mono = cuadro.resize((LADO_MONO, LADO_MONO), Image.LANCZOS)
    a = b64(icono, 'PNG', optimize=True)
    m = b64(mono, 'PNG', optimize=True)
    swift = f'''// Lo escribe nativa/firma/logo-widgets.py a partir del icono de la app: no se edita a mano.
import SwiftUI
import UIKit

/// (Widgets) El logo de la app en pequeño: el icono (el lobo delante de la luna) y el lobo blanco solo
enum LogoDatos {{
    /// El icono, {LADO_ICONO} × {LADO_ICONO} (PNG)
    static let icono: String =
{trozos(a)}
    /// El lobo blanco, sin fondo, {LADO_MONO} × {LADO_MONO} (PNG)
    static let lobo: String =
{trozos(m)}

    static let imagenIcono: UIImage? = Data(base64Encoded: icono, options: .ignoreUnknownCharacters).flatMap {{ UIImage(data: $0, scale: 3) }}
    static let imagenLobo: UIImage? = Data(base64Encoded: lobo, options: .ignoreUnknownCharacters).flatMap {{ UIImage(data: $0, scale: 3) }}
}}
'''
    with open(SALIDA, 'w', encoding='utf-8') as f:
        f.write(swift)
    print(f'Logo.swift: icono {len(a)} y lobo {len(m)} caracteres')

    p = open(PROYECTO, encoding='utf-8').read()
    if 'Logo.swift' in p:
        print('Logo.swift ya estaba en el proyecto')
        return
    ref, bf = 'FBE5A1D10000000000000027', 'FBE5A1D10000000000000028'
    assert ref not in p and bf not in p, 'los identificadores ya se usan'
    p = p.replace('/* End PBXBuildFile section */',
                  f'\t\t{bf} /* Logo.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {ref} /* Logo.swift */; }};\n/* End PBXBuildFile section */', 1)
    p = p.replace('/* End PBXFileReference section */',
                  f'\t\t{ref} /* Logo.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = Logo.swift; sourceTree = "<group>"; }};\n/* End PBXFileReference section */', 1)
    ancla = '\t\t\t\tFBE5A1D10000000000000013 /* DescansoVivo.swift */,\n'
    assert p.count(ancla) == 1
    p = p.replace(ancla, ancla + f'\t\t\t\t{ref} /* Logo.swift */,\n')
    ancla = '\t\t\t\tFBE5A1D10000000000000014 /* DescansoVivo.swift in Sources */,\n'
    assert p.count(ancla) == 1
    p = p.replace(ancla, ancla + f'\t\t\t\t{bf} /* Logo.swift in Sources */,\n')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    print('Logo.swift añadido al proyecto (FBEWidgets)')


if __name__ == '__main__':
    sys.exit(main())
