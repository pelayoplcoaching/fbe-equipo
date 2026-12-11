#!/usr/bin/env python3
"""(11/12/2026) Añade archivos Swift nuevos al proyecto de Xcode (grupo y compilación de un objetivo), sin abrir Xcode.

  python3 nativa/firma/anadir-archivos.py App FbeAppPlugin.swift Atajos.swift
  python3 nativa/firma/anadir-archivos.py FBEWidgets Logo.swift

El objetivo es «App» (la app: archivos en nativa/ios/App/App/), «FBEWidgets» (la extensión de widgets: en
nativa/ios/App/FBEWidgets/) o «Compartido» (nativa/ios/App/Compartido/: los compilan las dos). Los identificadores nuevos salen del nombre del archivo (siempre los mismos: se puede volver a
correr sin duplicar nada). Si el archivo ya está en el proyecto, no hace nada.
"""
import hashlib
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')
# El grupo y la fase de compilación de cada objetivo
OBJETIVOS = {
    'App': ('504EC3061FED79650016851F /* App */', '504EC3001FED79650016851F /* Sources */'),
    'FBEWidgets': ('FBE5A1D1000000000000001C /* FBEWidgets */', 'FBE5A1D1000000000000001E /* Sources */'),
    # (los de nativa/ios/App/Compartido/: los compilan la app y la extensión)
    'Compartido': ('FBE5A1D1000000000000001B /* Compartido */', '504EC3001FED79650016851F /* Sources */', 'FBE5A1D1000000000000001E /* Sources */'),
}


def ident(semilla):
    return 'FBE5' + hashlib.sha1(semilla.encode()).hexdigest()[:20].upper()


def main():
    if len(sys.argv) < 3 or sys.argv[1] not in OBJETIVOS:
        print(__doc__)
        return 2
    objetivo, archivos = sys.argv[1], sys.argv[2:]
    grupo, *fases = OBJETIVOS[objetivo]
    p = open(PROYECTO, encoding='utf-8').read()
    for nombre in archivos:
        if f'/* {nombre} */ = {{isa = PBXFileReference' in p:
            print(f'{nombre}: ya estaba')
            continue
        ref = ident(f'ref:{objetivo}:{nombre}')
        bfs = [ident(f'bf:{objetivo}:{nombre}' + (f':{i}' if i else '')) for i in range(len(fases))]
        assert ref not in p and all(b not in p for b in bfs)
        for bf in bfs:
            p = p.replace('/* End PBXBuildFile section */',
                          f'\t\t{bf} /* {nombre} in Sources */ = {{isa = PBXBuildFile; fileRef = {ref} /* {nombre} */; }};\n/* End PBXBuildFile section */', 1)
        p = p.replace('/* End PBXFileReference section */',
                      f'\t\t{ref} /* {nombre} */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {nombre}; sourceTree = "<group>"; }};\n/* End PBXFileReference section */', 1)
        ancla = f'\t\t{grupo} = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n'
        assert p.count(ancla) == 1, f'no encuentro el grupo de {objetivo}'
        p = p.replace(ancla, ancla + f'\t\t\t\t{ref} /* {nombre} */,\n')
        for fase, bf in zip(fases, bfs):
            ancla = f'\t\t{fase} = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
            assert p.count(ancla) == 1, f'no encuentro la compilación de {objetivo}'
            p = p.replace(ancla, ancla + f'\t\t\t\t{bf} /* {nombre} in Sources */,\n')
        print(f'{nombre}: añadido a {objetivo}')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    return 0


if __name__ == '__main__':
    sys.exit(main())
