#!/usr/bin/env python3
"""(14/12/2026, nativas 1 y 2) Añade al proyecto de Xcode la cámara de la pantalla bloqueada (FBECamara: extensión de
ExtensionKit del tipo LockedCameraCapture, iOS 18 o más), incrustada en la app en la carpeta Extensions (fase «Embed
ExtensionKit Extensions»), con identificador com.fuerzabasadaenevidencia.equipo.camara. Además:
  - GrabadoraVideo.swift (nativa/ios/App/FBECamara/) lo compilan la app (cámara lenta normal) y la extensión;
  - CamaraIntent.swift (nativa/ios/App/Compartido/: la orden «Grabar la serie») lo compilan la app, la extensión de
    widgets (el control) y la de la cámara: el sistema la busca en las tres;
  - la app enlaza LockedCameraCapture como débil (sigue abriendo en iOS 15 a 17).
Copia la forma de anadir-avisos.py. Identificadores fijos: se puede volver a correr sin duplicar nada.

  python3 nativa/firma/anadir-camara.py
"""
import hashlib
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')
BUNDLE = 'com.fuerzabasadaenevidencia.equipo.camara'

APP_GRUPO = '504EC3061FED79650016851F /* App */'
APP_FUENTES = '504EC3001FED79650016851F /* Sources */'
WID_FUENTES = 'FBE5A1D1000000000000001E /* Sources */'
COMP_GRUPO = 'FBE5A1D1000000000000001B /* Compartido */'
APP_OBJETIVO = '504EC3031FED79650016851F /* App */'


def ident(semilla):
    return 'FBE5' + hashlib.sha1(('camara:' + semilla).encode()).hexdigest()[:20].upper()


I = {k: ident(k) for k in [
    'ref-grabadora', 'ref-ext', 'ref-plist', 'ref-intent', 'ref-appex',
    'bf-grabadora-app', 'bf-grabadora-ext', 'bf-ext', 'bf-intent-app', 'bf-intent-wid', 'bf-intent-ext', 'bf-appex',
    'grupo', 'objetivo', 'fuentes', 'marcos', 'recursos', 'copiar', 'proxy', 'dependencia', 'lista', 'debug', 'release']}


def reemplazar_una(p, ancla, nuevo):
    assert p.count(ancla) == 1, f'no encuentro (o hay varias): {ancla[:80]!r}'
    return p.replace(ancla, nuevo)


def en_fase(p, fase, linea):
    ancla = f'\t\t{fase} = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
    return reemplazar_una(p, ancla, ancla + linea)


def en_grupo(p, grupo, linea):
    ancla = f'\t\t{grupo} = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n'
    return reemplazar_una(p, ancla, ancla + linea)


def config(nombre, ident_cfg, depurar):
    return f'''		{ident_cfg} /* {nombre} */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				APPLICATION_EXTENSION_API_ONLY = YES;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				GENERATE_INFOPLIST_FILE = NO;
				INFOPLIST_FILE = FBECamara/Info.plist;
				IPHONEOS_DEPLOYMENT_TARGET = 18.0;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
					"@executable_path/../../Frameworks",
				);
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = {BUNDLE};
				PRODUCT_NAME = "$(TARGET_NAME)";
				SKIP_INSTALL = YES;
				SWIFT_ACTIVE_COMPILATION_CONDITIONS = {'DEBUG' if depurar else '""'};
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = "1,2";
			}};
			name = {nombre};
		}};
'''


def main():
    p = open(PROYECTO, encoding='utf-8').read()
    if I['objetivo'] in p:
        print('FBECamara: ya estaba')
        return 0
    # Archivos
    bf = lambda k, nombre, ref, fase: f'\t\t{I[k]} /* {nombre} in {fase} */ = {{isa = PBXBuildFile; fileRef = {I[ref]} /* {nombre} */; }};\n'
    p = reemplazar_una(p, '/* End PBXBuildFile section */',
                       bf('bf-grabadora-app', 'GrabadoraVideo.swift', 'ref-grabadora', 'Sources')
                       + bf('bf-grabadora-ext', 'GrabadoraVideo.swift', 'ref-grabadora', 'Sources')
                       + bf('bf-ext', 'FBECamaraExtension.swift', 'ref-ext', 'Sources')
                       + bf('bf-intent-app', 'CamaraIntent.swift', 'ref-intent', 'Sources')
                       + bf('bf-intent-wid', 'CamaraIntent.swift', 'ref-intent', 'Sources')
                       + bf('bf-intent-ext', 'CamaraIntent.swift', 'ref-intent', 'Sources')
                       + f'\t\t{I["bf-appex"]} /* FBECamara.appex in Embed ExtensionKit Extensions */ = {{isa = PBXBuildFile; fileRef = {I["ref-appex"]} /* FBECamara.appex */; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};\n'
                       '/* End PBXBuildFile section */')
    ref = lambda k, nombre, tipo: f'\t\t{I[k]} /* {nombre} */ = {{isa = PBXFileReference; lastKnownFileType = {tipo}; path = {nombre}; sourceTree = "<group>"; }};\n'
    p = reemplazar_una(p, '/* End PBXFileReference section */',
                       ref('ref-grabadora', 'GrabadoraVideo.swift', 'sourcecode.swift')
                       + ref('ref-ext', 'FBECamaraExtension.swift', 'sourcecode.swift')
                       + ref('ref-plist', 'Info.plist', 'text.plist.xml')
                       + ref('ref-intent', 'CamaraIntent.swift', 'sourcecode.swift')
                       + f'\t\t{I["ref-appex"]} /* FBECamara.appex */ = {{isa = PBXFileReference; explicitFileType = "wrapper.extensionkit-extension"; includeInIndex = 0; path = FBECamara.appex; sourceTree = BUILT_PRODUCTS_DIR; }};\n'
                       '/* End PBXFileReference section */')
    # Lo que compila la app y la extensión de widgets
    p = en_fase(p, APP_FUENTES, f'\t\t\t\t{I["bf-grabadora-app"]} /* GrabadoraVideo.swift in Sources */,\n'
                f'\t\t\t\t{I["bf-intent-app"]} /* CamaraIntent.swift in Sources */,\n')
    p = en_fase(p, WID_FUENTES, f'\t\t\t\t{I["bf-intent-wid"]} /* CamaraIntent.swift in Sources */,\n')
    p = en_grupo(p, COMP_GRUPO, f'\t\t\t\t{I["ref-intent"]} /* CamaraIntent.swift */,\n')
    # Proxy y dependencia
    p = reemplazar_una(p, '/* End PBXContainerItemProxy section */',
                       f'\t\t{I["proxy"]} /* PBXContainerItemProxy */ = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = 504EC2FC1FED79650016851F /* Project object */;\n'
                       f'\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {I["objetivo"]};\n\t\t\tremoteInfo = FBECamara;\n\t\t}};\n/* End PBXContainerItemProxy section */')
    p = reemplazar_una(p, '/* End PBXTargetDependency section */',
                       f'\t\t{I["dependencia"]} /* PBXTargetDependency */ = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {I["objetivo"]} /* FBECamara */;\n'
                       f'\t\t\ttargetProxy = {I["proxy"]} /* PBXContainerItemProxy */;\n\t\t}};\n/* End PBXTargetDependency section */')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n',
                       '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n'
                       f'\t\t\t\t{I["dependencia"]} /* PBXTargetDependency */,\n')
    # Incrustada en la app, en Extensions (ExtensionKit)
    p = reemplazar_una(p, '/* End PBXCopyFilesBuildPhase section */',
                       f'\t\t{I["copiar"]} /* Embed ExtensionKit Extensions */ = {{\n\t\t\tisa = PBXCopyFilesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n'
                       '\t\t\tdstPath = "$(EXTENSIONS_FOLDER_PATH)";\n\t\t\tdstSubfolderSpec = 16;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-appex"]} /* FBECamara.appex in Embed ExtensionKit Extensions */,\n\t\t\t);\n\t\t\tname = "Embed ExtensionKit Extensions";\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXCopyFilesBuildPhase section */')
    p = reemplazar_una(p, '\t\t\t\tFBE51A3269E3343A4BBF7C5A /* Embed Watch Content */,\n',
                       '\t\t\t\tFBE51A3269E3343A4BBF7C5A /* Embed Watch Content */,\n'
                       f'\t\t\t\t{I["copiar"]} /* Embed ExtensionKit Extensions */,\n')
    # Fases del objetivo nuevo
    p = reemplazar_una(p, '/* End PBXFrameworksBuildPhase section */',
                       f'\t\t{I["marcos"]} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXFrameworksBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXResourcesBuildPhase section */',
                       f'\t\t{I["recursos"]} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXResourcesBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXSourcesBuildPhase section */',
                       f'\t\t{I["fuentes"]} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-ext"]} /* FBECamaraExtension.swift in Sources */,\n'
                       f'\t\t\t\t{I["bf-grabadora-ext"]} /* GrabadoraVideo.swift in Sources */,\n'
                       f'\t\t\t\t{I["bf-intent-ext"]} /* CamaraIntent.swift in Sources */,\n'
                       '\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXSourcesBuildPhase section */')
    # Grupo (junto al de widgets) y producto
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D1000000000000001C /* FBEWidgets */,\n',
                       f'\t\t\t\tFBE5A1D1000000000000001C /* FBEWidgets */,\n\t\t\t\t{I["grupo"]} /* FBECamara */,\n')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000019 /* FBEWidgets.appex */,\n',
                       f'\t\t\t\tFBE5A1D10000000000000019 /* FBEWidgets.appex */,\n\t\t\t\t{I["ref-appex"]} /* FBECamara.appex */,\n')
    p = reemplazar_una(p, '/* End PBXGroup section */',
                       f'\t\t{I["grupo"]} /* FBECamara */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n'
                       f'\t\t\t\t{I["ref-ext"]} /* FBECamaraExtension.swift */,\n\t\t\t\t{I["ref-grabadora"]} /* GrabadoraVideo.swift */,\n'
                       f'\t\t\t\t{I["ref-plist"]} /* Info.plist */,\n\t\t\t);\n\t\t\tpath = FBECamara;\n'
                       '\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXGroup section */')
    # Objetivo
    p = reemplazar_una(p, '/* End PBXNativeTarget section */',
                       f'\t\t{I["objetivo"]} /* FBECamara */ = {{\n\t\t\tisa = PBXNativeTarget;\n'
                       f'\t\t\tbuildConfigurationList = {I["lista"]} /* Build configuration list for PBXNativeTarget "FBECamara" */;\n'
                       f'\t\t\tbuildPhases = (\n\t\t\t\t{I["fuentes"]} /* Sources */,\n\t\t\t\t{I["marcos"]} /* Frameworks */,\n\t\t\t\t{I["recursos"]} /* Resources */,\n\t\t\t);\n'
                       '\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t);\n\t\t\tname = FBECamara;\n\t\t\tproductName = FBECamara;\n'
                       f'\t\t\tproductReference = {I["ref-appex"]} /* FBECamara.appex */;\n\t\t\tproductType = "com.apple.product-type.extensionkit-extension";\n\t\t}};\n'
                       '/* End PBXNativeTarget section */')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D1000000000000001D /* FBEWidgets */,\n\t\t\t\t',
                       f'\t\t\t\tFBE5A1D1000000000000001D /* FBEWidgets */,\n\t\t\t\t{I["objetivo"]} /* FBECamara */,\n\t\t\t\t')
    p = reemplazar_una(p, '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n',
                       '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n'
                       f'\t\t\t\t\t{I["objetivo"]} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n')
    # Configuraciones
    p = reemplazar_una(p, '/* End XCBuildConfiguration section */',
                       config('Debug', I['debug'], True) + config('Release', I['release'], False) + '/* End XCBuildConfiguration section */')
    p = reemplazar_una(p, '/* End XCConfigurationList section */',
                       f'\t\t{I["lista"]} /* Build configuration list for PBXNativeTarget "FBECamara" */ = {{\n\t\t\tisa = XCConfigurationList;\n'
                       f'\t\t\tbuildConfigurations = (\n\t\t\t\t{I["debug"]} /* Debug */,\n\t\t\t\t{I["release"]} /* Release */,\n\t\t\t);\n'
                       '\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Release;\n\t\t};\n/* End XCConfigurationList section */')
    # La app: LockedCameraCapture débil (no existe antes de iOS 18)
    viejo = '\t\t\t\t\t"-weak_framework",\n\t\t\t\t\tFoundationModels,\n\t\t\t\t);'
    assert p.count(viejo) >= 2, 'no encuentro el enlazado débil de la app'
    p = p.replace(viejo, '\t\t\t\t\t"-weak_framework",\n\t\t\t\t\tFoundationModels,\n\t\t\t\t\t"-weak_framework",\n\t\t\t\t\tLockedCameraCapture,\n\t\t\t\t);')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    print('FBECamara: añadida')
    return 0


if __name__ == '__main__':
    sys.exit(main())
