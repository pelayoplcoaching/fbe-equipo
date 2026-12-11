#!/usr/bin/env python3
"""(12/12/2026) Añade al proyecto de Xcode la app del Apple Watch (FBEReloj: app de watchOS de un solo objetivo,
watchOS 10 o más), incrustada en la app del iPhone (fase «Embed Watch Content», carpeta Watch). Copia la forma de
anadir-avisos.py: su grupo con sus archivos (nativa/ios/App/FBEReloj/), el objetivo con sus fases, el producto
FBEReloj.app, la dependencia y sus dos configuraciones (identificador com.fuerzabasadaenevidencia.equipo.watchkitapp).
Compila también WidgetsDatos.swift (lo de hoy, como los widgets). Identificadores fijos: se puede volver a correr sin
duplicar nada.

  python3 nativa/firma/anadir-reloj.py
"""
import hashlib
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')
BUNDLE = 'com.fuerzabasadaenevidencia.equipo.watchkitapp'
SWIFT = ['RelojApp.swift', 'RelojConexion.swift', 'RelojEntreno.swift', 'RelojVistas.swift']


def ident(semilla, prefijo='reloj'):
    return 'FBE5' + hashlib.sha1((prefijo + ':' + semilla).encode()).hexdigest()[:20].upper()


I = {k: ident(k) for k in [
    'ref-plist', 'ref-ent', 'ref-assets', 'ref-app', 'bf-datos', 'bf-assets', 'bf-app', 'grupo', 'objetivo', 'fuentes',
    'marcos', 'recursos', 'copiar', 'proxy', 'dependencia', 'lista', 'debug', 'release']}
for f in SWIFT:
    I['ref-' + f] = ident('ref-' + f)
    I['bf-' + f] = ident('bf-' + f)
AVISOS_GRUPO = ident('grupo', 'avisos')
AVISOS_OBJETIVO = ident('objetivo', 'avisos')
AVISOS_APPEX = ident('ref-appex', 'avisos')


def reemplazar_una(p, ancla, nuevo):
    assert p.count(ancla) == 1, f'no encuentro (o hay varias): {ancla[:80]!r}'
    return p.replace(ancla, nuevo)


def config(nombre, ident_cfg, depurar):
    return f'''		{ident_cfg} /* {nombre} */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
				CODE_SIGN_ENTITLEMENTS = FBEReloj/FBEReloj.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				GENERATE_INFOPLIST_FILE = NO;
				INFOPLIST_FILE = FBEReloj/Info.plist;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
				);
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = {BUNDLE};
				PRODUCT_NAME = "$(TARGET_NAME)";
				SDKROOT = watchos;
				SKIP_INSTALL = YES;
				SWIFT_ACTIVE_COMPILATION_CONDITIONS = {'DEBUG' if depurar else '""'};
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = 4;
				WATCHOS_DEPLOYMENT_TARGET = 10.0;
			}};
			name = {nombre};
		}};
'''


def main():
    p = open(PROYECTO, encoding='utf-8').read()
    if I['objetivo'] in p:
        print('FBEReloj: ya estaba')
        return 0
    datos_ref = 'FBE5A1D10000000000000001 /* WidgetsDatos.swift */'
    assert datos_ref in p and AVISOS_OBJETIVO in p, 'falta la extensión de avisos (anadir-avisos.py) o WidgetsDatos.swift'
    # Archivos
    bf = ''.join(f'\t\t{I["bf-" + f]} /* {f} in Sources */ = {{isa = PBXBuildFile; fileRef = {I["ref-" + f]} /* {f} */; }};\n' for f in SWIFT)
    p = reemplazar_una(p, '/* End PBXBuildFile section */',
                       bf + f'\t\t{I["bf-datos"]} /* WidgetsDatos.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {datos_ref}; }};\n'
                       f'\t\t{I["bf-assets"]} /* Assets.xcassets in Resources */ = {{isa = PBXBuildFile; fileRef = {I["ref-assets"]} /* Assets.xcassets */; }};\n'
                       f'\t\t{I["bf-app"]} /* FBEReloj.app in Embed Watch Content */ = {{isa = PBXBuildFile; fileRef = {I["ref-app"]} /* FBEReloj.app */; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};\n'
                       '/* End PBXBuildFile section */')
    refs = ''.join(f'\t\t{I["ref-" + f]} /* {f} */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {f}; sourceTree = "<group>"; }};\n' for f in SWIFT)
    p = reemplazar_una(p, '/* End PBXFileReference section */',
                       refs + f'\t\t{I["ref-plist"]} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-ent"]} /* FBEReloj.entitlements */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = FBEReloj.entitlements; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-assets"]} /* Assets.xcassets */ = {{isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-app"]} /* FBEReloj.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = FBEReloj.app; sourceTree = BUILT_PRODUCTS_DIR; }};\n'
                       '/* End PBXFileReference section */')
    # Proxy y dependencia
    p = reemplazar_una(p, '/* End PBXContainerItemProxy section */',
                       f'\t\t{I["proxy"]} /* PBXContainerItemProxy */ = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = 504EC2FC1FED79650016851F /* Project object */;\n'
                       f'\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {I["objetivo"]};\n\t\t\tremoteInfo = FBEReloj;\n\t\t}};\n/* End PBXContainerItemProxy section */')
    p = reemplazar_una(p, '/* End PBXTargetDependency section */',
                       f'\t\t{I["dependencia"]} /* PBXTargetDependency */ = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {I["objetivo"]} /* FBEReloj */;\n'
                       f'\t\t\ttargetProxy = {I["proxy"]} /* PBXContainerItemProxy */;\n\t\t}};\n/* End PBXTargetDependency section */')
    # Incrustada en la app: su propia fase de copia (carpeta Watch del paquete de la app)
    p = reemplazar_una(p, '/* End PBXCopyFilesBuildPhase section */',
                       f'\t\t{I["copiar"]} /* Embed Watch Content */ = {{\n\t\t\tisa = PBXCopyFilesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n'
                       '\t\t\tdstPath = "$(CONTENTS_FOLDER_PATH)/Watch";\n\t\t\tdstSubfolderSpec = 16;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-app"]} /* FBEReloj.app in Embed Watch Content */,\n\t\t\t);\n\t\t\tname = "Embed Watch Content";\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXCopyFilesBuildPhase section */')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000021 /* Embed Foundation Extensions */,\n\t\t\t);',
                       '\t\t\t\tFBE5A1D10000000000000021 /* Embed Foundation Extensions */,\n'
                       f'\t\t\t\t{I["copiar"]} /* Embed Watch Content */,\n\t\t\t);')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n',
                       '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n'
                       f'\t\t\t\t{I["dependencia"]} /* PBXTargetDependency */,\n')
    # Fases
    p = reemplazar_una(p, '/* End PBXFrameworksBuildPhase section */',
                       f'\t\t{I["marcos"]} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXFrameworksBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXResourcesBuildPhase section */',
                       f'\t\t{I["recursos"]} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-assets"]} /* Assets.xcassets in Resources */,\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXResourcesBuildPhase section */')
    fuentes = ''.join(f'\t\t\t\t{I["bf-" + f]} /* {f} in Sources */,\n' for f in SWIFT)
    p = reemplazar_una(p, '/* End PBXSourcesBuildPhase section */',
                       f'\t\t{I["fuentes"]} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-datos"]} /* WidgetsDatos.swift in Sources */,\n' + fuentes +
                       '\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXSourcesBuildPhase section */')
    # Grupo (junto al de avisos) y producto
    p = reemplazar_una(p, f'\t\t\t\t{AVISOS_GRUPO} /* FBEAvisos */,\n',
                       f'\t\t\t\t{AVISOS_GRUPO} /* FBEAvisos */,\n\t\t\t\t{I["grupo"]} /* FBEReloj */,\n')
    p = reemplazar_una(p, f'\t\t\t\t{AVISOS_APPEX} /* FBEAvisos.appex */,\n',
                       f'\t\t\t\t{AVISOS_APPEX} /* FBEAvisos.appex */,\n\t\t\t\t{I["ref-app"]} /* FBEReloj.app */,\n')
    hijos = ''.join(f'\t\t\t\t{I["ref-" + f]} /* {f} */,\n' for f in SWIFT)
    p = reemplazar_una(p, '/* End PBXGroup section */',
                       f'\t\t{I["grupo"]} /* FBEReloj */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n' + hijos +
                       f'\t\t\t\t{I["ref-assets"]} /* Assets.xcassets */,\n\t\t\t\t{I["ref-plist"]} /* Info.plist */,\n\t\t\t\t{I["ref-ent"]} /* FBEReloj.entitlements */,\n'
                       '\t\t\t);\n\t\t\tpath = FBEReloj;\n\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXGroup section */')
    # Objetivo
    p = reemplazar_una(p, '/* End PBXNativeTarget section */',
                       f'\t\t{I["objetivo"]} /* FBEReloj */ = {{\n\t\t\tisa = PBXNativeTarget;\n'
                       f'\t\t\tbuildConfigurationList = {I["lista"]} /* Build configuration list for PBXNativeTarget "FBEReloj" */;\n'
                       f'\t\t\tbuildPhases = (\n\t\t\t\t{I["fuentes"]} /* Sources */,\n\t\t\t\t{I["marcos"]} /* Frameworks */,\n\t\t\t\t{I["recursos"]} /* Resources */,\n\t\t\t);\n'
                       '\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t);\n\t\t\tname = FBEReloj;\n\t\t\tproductName = FBEReloj;\n'
                       f'\t\t\tproductReference = {I["ref-app"]} /* FBEReloj.app */;\n\t\t\tproductType = "com.apple.product-type.application";\n\t\t}};\n'
                       '/* End PBXNativeTarget section */')
    p = reemplazar_una(p, f'\t\t\t\t{AVISOS_OBJETIVO} /* FBEAvisos */,\n\t\t\t);',
                       f'\t\t\t\t{AVISOS_OBJETIVO} /* FBEAvisos */,\n\t\t\t\t{I["objetivo"]} /* FBEReloj */,\n\t\t\t);')
    p = reemplazar_una(p, f'\t\t\t\t\t{AVISOS_OBJETIVO} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n',
                       f'\t\t\t\t\t{AVISOS_OBJETIVO} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n'
                       f'\t\t\t\t\t{I["objetivo"]} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n')
    # Configuraciones
    p = reemplazar_una(p, '/* End XCBuildConfiguration section */',
                       config('Debug', I['debug'], True) + config('Release', I['release'], False) + '/* End XCBuildConfiguration section */')
    p = reemplazar_una(p, '/* End XCConfigurationList section */',
                       f'\t\t{I["lista"]} /* Build configuration list for PBXNativeTarget "FBEReloj" */ = {{\n\t\t\tisa = XCConfigurationList;\n'
                       f'\t\t\tbuildConfigurations = (\n\t\t\t\t{I["debug"]} /* Debug */,\n\t\t\t\t{I["release"]} /* Release */,\n\t\t\t);\n'
                       '\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Release;\n\t\t};\n/* End XCConfigurationList section */')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    print('FBEReloj: añadida')
    return 0


if __name__ == '__main__':
    sys.exit(main())
