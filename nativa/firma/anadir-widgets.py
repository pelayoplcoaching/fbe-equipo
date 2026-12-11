#!/usr/bin/env python3
# (Widgets, 11/12/2026) Añade al proyecto de Xcode la extensión de widgets (FBEWidgets), la carpeta Compartido (en la app y
# en la extensión) y el plugin FbeWidgetsPlugin.swift (en la app). Se ejecutó una vez; queda por si hubiera que rehacerlo
# sobre un proyecto limpio. No hace nada si la extensión ya está.
#   python3 nativa/firma/anadir-widgets.py nativa/ios/App/App.xcodeproj/project.pbxproj
import sys, re

ruta = sys.argv[1]
s = open(ruta, encoding='utf-8').read()
if 'FBEWidgets.appex' in s:
    print('La extensión ya está en el proyecto: no se toca')
    sys.exit(0)

n = [0]
def nid():
    n[0] += 1
    return 'FBE5A1D1%016X' % n[0]

APP_TARGET = '504EC3031FED79650016851F'
APP_SOURCES = '504EC3001FED79650016851F'
APP_GROUP = '504EC3061FED79650016851F'
MAIN_GROUP = '504EC2FB1FED79650016851F'
PRODUCTS = '504EC3051FED79650016851F'
PROJECT = '504EC2FC1FED79650016851F'

compartidos = ['WidgetsDatos.swift', 'Descanso.swift']
extension = ['FBEWidgets.swift', 'Estilo.swift', 'Proveedor.swift', 'HoyWidget.swift', 'AtletaWidgets.swift', 'CoachWidgets.swift', 'DescansoVivo.swift']
extension_otros = [('Info.plist', 'text.plist.xml'), ('FBEWidgets.entitlements', 'text.plist.entitlements')]

ref = {}          # nombre -> id de PBXFileReference
build_file = []   # líneas de PBXBuildFile
file_ref = []     # líneas de PBXFileReference
src_app, src_ext = [], []

def fr(nombre, tipo='sourcecode.swift'):
    i = nid()
    ref[nombre] = i
    file_ref.append(f'\t\t{i} /* {nombre} */ = {{isa = PBXFileReference; lastKnownFileType = {tipo}; path = {nombre}; sourceTree = "<group>"; }};')
    return i

def bf(nombre, fase):
    i = nid()
    build_file.append(f'\t\t{i} /* {nombre} in {fase} */ = {{isa = PBXBuildFile; fileRef = {ref[nombre]} /* {nombre} */; }};')
    return i

for c in compartidos:
    fr(c)
    src_app.append((bf(c, 'Sources'), c))
    src_ext.append((bf(c, 'Sources'), c))
for c in extension:
    fr(c)
    src_ext.append((bf(c, 'Sources'), c))
for c, t in extension_otros:
    fr(c, t)
fr('FbeWidgetsPlugin.swift')
src_app.append((bf('FbeWidgetsPlugin.swift', 'Sources'), 'FbeWidgetsPlugin.swift'))

appex = nid()
file_ref.append(f'\t\t{appex} /* FBEWidgets.appex */ = {{isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = FBEWidgets.appex; sourceTree = BUILT_PRODUCTS_DIR; }};')
embed_bf = nid()
build_file.append(f'\t\t{embed_bf} /* FBEWidgets.appex in Embed Foundation Extensions */ = {{isa = PBXBuildFile; fileRef = {appex} /* FBEWidgets.appex */; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};')

g_comp, g_ext = nid(), nid()
ext_target, ext_sources, ext_frameworks, ext_resources = nid(), nid(), nid(), nid()
embed_phase, proxy, dep = nid(), nid(), nid()
cfg_list, cfg_debug, cfg_release = nid(), nid(), nid()

def insertar_en_seccion(s, seccion, lineas):
    fin = f'/* End {seccion} section */'
    if fin in s:
        return s.replace(fin, '\n'.join(lineas) + '\n' + fin, 1)
    # sección nueva, antes de la siguiente en orden alfabético
    bloque = f'/* Begin {seccion} section */\n' + '\n'.join(lineas) + f'\n/* End {seccion} section */\n\n'
    secciones = re.findall(r'/\* Begin (\w+) section \*/', s)
    siguiente = next((x for x in secciones if x > seccion), None)
    marca = f'/* Begin {siguiente} section */'
    return s.replace(marca, bloque + marca, 1)

s = insertar_en_seccion(s, 'PBXBuildFile', build_file)
s = insertar_en_seccion(s, 'PBXFileReference', file_ref)

s = insertar_en_seccion(s, 'PBXContainerItemProxy', [
    f'\t\t{proxy} /* PBXContainerItemProxy */ = {{',
    '\t\t\tisa = PBXContainerItemProxy;',
    f'\t\t\tcontainerPortal = {PROJECT} /* Project object */;',
    '\t\t\tproxyType = 1;',
    f'\t\t\tremoteGlobalIDString = {ext_target};',
    '\t\t\tremoteInfo = FBEWidgets;',
    '\t\t};',
])
s = insertar_en_seccion(s, 'PBXCopyFilesBuildPhase', [
    f'\t\t{embed_phase} /* Embed Foundation Extensions */ = {{',
    '\t\t\tisa = PBXCopyFilesBuildPhase;',
    '\t\t\tbuildActionMask = 2147483647;',
    '\t\t\tdstPath = "";',
    '\t\t\tdstSubfolderSpec = 13;',
    '\t\t\tfiles = (',
    f'\t\t\t\t{embed_bf} /* FBEWidgets.appex in Embed Foundation Extensions */,',
    '\t\t\t);',
    '\t\t\tname = "Embed Foundation Extensions";',
    '\t\t\trunOnlyForDeploymentPostprocessing = 0;',
    '\t\t};',
])
s = insertar_en_seccion(s, 'PBXFrameworksBuildPhase', [
    f'\t\t{ext_frameworks} /* Frameworks */ = {{',
    '\t\t\tisa = PBXFrameworksBuildPhase;',
    '\t\t\tbuildActionMask = 2147483647;',
    '\t\t\tfiles = (',
    '\t\t\t);',
    '\t\t\trunOnlyForDeploymentPostprocessing = 0;',
    '\t\t};',
])

# grupos
s = insertar_en_seccion(s, 'PBXGroup', [
    f'\t\t{g_comp} /* Compartido */ = {{',
    '\t\t\tisa = PBXGroup;',
    '\t\t\tchildren = (',
    *[f'\t\t\t\t{ref[c]} /* {c} */,' for c in compartidos],
    '\t\t\t);',
    '\t\t\tpath = Compartido;',
    '\t\t\tsourceTree = "<group>";',
    '\t\t};',
    f'\t\t{g_ext} /* FBEWidgets */ = {{',
    '\t\t\tisa = PBXGroup;',
    '\t\t\tchildren = (',
    *[f'\t\t\t\t{ref[c]} /* {c} */,' for c in extension + [x for x, _ in extension_otros]],
    '\t\t\t);',
    '\t\t\tpath = FBEWidgets;',
    '\t\t\tsourceTree = "<group>";',
    '\t\t};',
])
def anadir_hijo(s, grupo, linea, despues_de=None):
    m = re.search(re.escape(grupo) + r'[^\n]*= \{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = \(\n', s)
    assert m, grupo
    return s[:m.end()] + linea + '\n' + s[m.end():]
s = anadir_hijo(s, MAIN_GROUP, f'\t\t\t\t{g_comp} /* Compartido */,')
s = anadir_hijo(s, MAIN_GROUP, f'\t\t\t\t{g_ext} /* FBEWidgets */,')
s = anadir_hijo(s, PRODUCTS, f'\t\t\t\t{appex} /* FBEWidgets.appex */,')
s = anadir_hijo(s, APP_GROUP, f'\t\t\t\t{ref["FbeWidgetsPlugin.swift"]} /* FbeWidgetsPlugin.swift */,')

# el objetivo de la extensión
s = insertar_en_seccion(s, 'PBXNativeTarget', [
    f'\t\t{ext_target} /* FBEWidgets */ = {{',
    '\t\t\tisa = PBXNativeTarget;',
    f'\t\t\tbuildConfigurationList = {cfg_list} /* Build configuration list for PBXNativeTarget "FBEWidgets" */;',
    '\t\t\tbuildPhases = (',
    f'\t\t\t\t{ext_sources} /* Sources */,',
    f'\t\t\t\t{ext_frameworks} /* Frameworks */,',
    f'\t\t\t\t{ext_resources} /* Resources */,',
    '\t\t\t);',
    '\t\t\tbuildRules = (',
    '\t\t\t);',
    '\t\t\tdependencies = (',
    '\t\t\t);',
    '\t\t\tname = FBEWidgets;',
    '\t\t\tproductName = FBEWidgets;',
    f'\t\t\tproductReference = {appex} /* FBEWidgets.appex */;',
    '\t\t\tproductType = "com.apple.product-type.app-extension";',
    '\t\t};',
])
# la app: la incrusta y depende de ella
s = s.replace(f'''\t\t\t\t504EC3021FED79650016851F /* Resources */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t);
\t\t\tname = App;''', f'''\t\t\t\t504EC3021FED79650016851F /* Resources */,
\t\t\t\t{embed_phase} /* Embed Foundation Extensions */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t\t{dep} /* PBXTargetDependency */,
\t\t\t);
\t\t\tname = App;''', 1)
assert embed_phase in s.split('/* Begin PBXNativeTarget section */')[1], 'no se pudo añadir la fase a la app'

s = s.replace(f'''\t\t\ttargets = (
\t\t\t\t{APP_TARGET} /* App */,
\t\t\t);''', f'''\t\t\ttargets = (
\t\t\t\t{APP_TARGET} /* App */,
\t\t\t\t{ext_target} /* FBEWidgets */,
\t\t\t);''', 1)
s = s.replace(f'''\t\t\t\t\t{APP_TARGET} = {{''', f'''\t\t\t\t\t{ext_target} = {{
\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;
\t\t\t\t\t}};
\t\t\t\t\t{APP_TARGET} = {{''', 1)

s = insertar_en_seccion(s, 'PBXResourcesBuildPhase', [
    f'\t\t{ext_resources} /* Resources */ = {{',
    '\t\t\tisa = PBXResourcesBuildPhase;',
    '\t\t\tbuildActionMask = 2147483647;',
    '\t\t\tfiles = (',
    '\t\t\t);',
    '\t\t\trunOnlyForDeploymentPostprocessing = 0;',
    '\t\t};',
])
s = insertar_en_seccion(s, 'PBXSourcesBuildPhase', [
    f'\t\t{ext_sources} /* Sources */ = {{',
    '\t\t\tisa = PBXSourcesBuildPhase;',
    '\t\t\tbuildActionMask = 2147483647;',
    '\t\t\tfiles = (',
    *[f'\t\t\t\t{i} /* {c} in Sources */,' for i, c in src_ext],
    '\t\t\t);',
    '\t\t\trunOnlyForDeploymentPostprocessing = 0;',
    '\t\t};',
])
# las fuentes nuevas de la app
m = re.search(re.escape(APP_SOURCES) + r' /\* Sources \*/ = \{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = \(\n', s)
assert m
s = s[:m.end()] + ''.join(f'\t\t\t\t{i} /* {c} in Sources */,\n' for i, c in src_app) + s[m.end():]

s = insertar_en_seccion(s, 'PBXTargetDependency', [
    f'\t\t{dep} /* PBXTargetDependency */ = {{',
    '\t\t\tisa = PBXTargetDependency;',
    f'\t\t\ttarget = {ext_target} /* FBEWidgets */;',
    f'\t\t\ttargetProxy = {proxy} /* PBXContainerItemProxy */;',
    '\t\t};',
])

def ajustes(nombre, depura):
    return [
        f'\t\t{cfg_debug if depura else cfg_release} /* {nombre} */ = {{',
        '\t\t\tisa = XCBuildConfiguration;',
        '\t\t\tbuildSettings = {',
        '\t\t\t\tAPPLICATION_EXTENSION_API_ONLY = YES;',
        '\t\t\t\tCODE_SIGN_ENTITLEMENTS = FBEWidgets/FBEWidgets.entitlements;',
        '\t\t\t\tCODE_SIGN_STYLE = Automatic;',
        '\t\t\t\tCURRENT_PROJECT_VERSION = 1;',
        '\t\t\t\tGENERATE_INFOPLIST_FILE = NO;',
        '\t\t\t\tINFOPLIST_FILE = FBEWidgets/Info.plist;',
        '\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 17.0;',
        '\t\t\t\tLD_RUNPATH_SEARCH_PATHS = (',
        '\t\t\t\t\t"$(inherited)",',
        '\t\t\t\t\t"@executable_path/Frameworks",',
        '\t\t\t\t\t"@executable_path/../../Frameworks",',
        '\t\t\t\t);',
        '\t\t\t\tMARKETING_VERSION = 1.0;',
        '\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = com.fuerzabasadaenevidencia.equipo.widgets;',
        '\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";',
        '\t\t\t\tSKIP_INSTALL = YES;',
        f'\t\t\t\tSWIFT_ACTIVE_COMPILATION_CONDITIONS = {"DEBUG" if depura else chr(34) + chr(34)};',
        '\t\t\t\tSWIFT_VERSION = 5.0;',
        '\t\t\t\tTARGETED_DEVICE_FAMILY = "1,2";',
        '\t\t\t};',
        f'\t\t\tname = {nombre};',
        '\t\t};',
    ]
s = insertar_en_seccion(s, 'XCBuildConfiguration', ajustes('Debug', True) + ajustes('Release', False))
s = insertar_en_seccion(s, 'XCConfigurationList', [
    f'\t\t{cfg_list} /* Build configuration list for PBXNativeTarget "FBEWidgets" */ = {{',
    '\t\t\tisa = XCConfigurationList;',
    '\t\t\tbuildConfigurations = (',
    f'\t\t\t\t{cfg_debug} /* Debug */,',
    f'\t\t\t\t{cfg_release} /* Release */,',
    '\t\t\t);',
    '\t\t\tdefaultConfigurationIsVisible = 0;',
    '\t\t\tdefaultConfigurationName = Release;',
    '\t\t};',
])

open(ruta, 'w', encoding='utf-8').write(s)
print(f'Extensión añadida ({n[0]} objetos nuevos)')
