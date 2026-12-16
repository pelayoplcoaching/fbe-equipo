#!/usr/bin/env python3
"""(14/12/2026, nativas 6) Añade al proyecto de Xcode las complicaciones del Apple Watch (FBERelojWidgets: extensión de
WidgetKit de watchOS 10, incrustada en la app del reloj en su carpeta PlugIns), con identificador
com.fuerzabasadaenevidencia.equipo.watchkitapp.widgets. Compila RelojWidgets.swift y WidgetsDatos.swift (lo de hoy, del
llavero compartido con la app del reloj). Copia la forma de anadir-avisos.py y anadir-reloj.py. Identificadores fijos: se
puede volver a correr sin duplicar nada.

  python3 nativa/firma/anadir-reloj-widgets.py
"""
import hashlib
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')
BUNDLE = 'com.fuerzabasadaenevidencia.equipo.watchkitapp.widgets'


def ident(semilla, prefijo='relojwidgets'):
    return 'FBE5' + hashlib.sha1((prefijo + ':' + semilla).encode()).hexdigest()[:20].upper()


I = {k: ident(k) for k in [
    'ref-swift', 'ref-plist', 'ref-ent', 'ref-appex', 'bf-swift', 'bf-datos', 'bf-appex', 'grupo', 'objetivo', 'fuentes',
    'marcos', 'recursos', 'copiar', 'proxy', 'dependencia', 'lista', 'debug', 'release']}
RELOJ_OBJETIVO = ident('objetivo', 'reloj')
RELOJ_GRUPO = ident('grupo', 'reloj')
RELOJ_APP = ident('ref-app', 'reloj')


def reemplazar_una(p, ancla, nuevo):
    assert p.count(ancla) == 1, f'no encuentro (o hay varias): {ancla[:80]!r}'
    return p.replace(ancla, nuevo)


def config(nombre, ident_cfg, depurar):
    return f'''		{ident_cfg} /* {nombre} */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				APPLICATION_EXTENSION_API_ONLY = YES;
				CODE_SIGN_ENTITLEMENTS = FBERelojWidgets/FBERelojWidgets.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				GENERATE_INFOPLIST_FILE = NO;
				INFOPLIST_FILE = FBERelojWidgets/Info.plist;
				LD_RUNPATH_SEARCH_PATHS = (
					"$(inherited)",
					"@executable_path/Frameworks",
					"@executable_path/../../Frameworks",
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
        print('FBERelojWidgets: ya estaba')
        return 0
    datos_ref = 'FBE5A1D10000000000000001 /* WidgetsDatos.swift */'
    assert datos_ref in p and RELOJ_OBJETIVO in p, 'falta la app del reloj (anadir-reloj.py) o WidgetsDatos.swift'
    # Archivos
    p = reemplazar_una(p, '/* End PBXBuildFile section */',
                       f'\t\t{I["bf-swift"]} /* RelojWidgets.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {I["ref-swift"]} /* RelojWidgets.swift */; }};\n'
                       f'\t\t{I["bf-datos"]} /* WidgetsDatos.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {datos_ref}; }};\n'
                       f'\t\t{I["bf-appex"]} /* FBERelojWidgets.appex in Embed Foundation Extensions */ = {{isa = PBXBuildFile; fileRef = {I["ref-appex"]} /* FBERelojWidgets.appex */; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};\n'
                       '/* End PBXBuildFile section */')
    p = reemplazar_una(p, '/* End PBXFileReference section */',
                       f'\t\t{I["ref-swift"]} /* RelojWidgets.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = RelojWidgets.swift; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-plist"]} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-ent"]} /* FBERelojWidgets.entitlements */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = FBERelojWidgets.entitlements; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-appex"]} /* FBERelojWidgets.appex */ = {{isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = FBERelojWidgets.appex; sourceTree = BUILT_PRODUCTS_DIR; }};\n'
                       '/* End PBXFileReference section */')
    # Proxy y dependencia (de la app del reloj)
    p = reemplazar_una(p, '/* End PBXContainerItemProxy section */',
                       f'\t\t{I["proxy"]} /* PBXContainerItemProxy */ = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = 504EC2FC1FED79650016851F /* Project object */;\n'
                       f'\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {I["objetivo"]};\n\t\t\tremoteInfo = FBERelojWidgets;\n\t\t}};\n/* End PBXContainerItemProxy section */')
    p = reemplazar_una(p, '/* End PBXTargetDependency section */',
                       f'\t\t{I["dependencia"]} /* PBXTargetDependency */ = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {I["objetivo"]} /* FBERelojWidgets */;\n'
                       f'\t\t\ttargetProxy = {I["proxy"]} /* PBXContainerItemProxy */;\n\t\t}};\n/* End PBXTargetDependency section */')
    # Incrustada en la app del reloj (PlugIns)
    p = reemplazar_una(p, '/* End PBXCopyFilesBuildPhase section */',
                       f'\t\t{I["copiar"]} /* Embed Foundation Extensions */ = {{\n\t\t\tisa = PBXCopyFilesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n'
                       '\t\t\tdstPath = "";\n\t\t\tdstSubfolderSpec = 13;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-appex"]} /* FBERelojWidgets.appex in Embed Foundation Extensions */,\n\t\t\t);\n\t\t\tname = "Embed Foundation Extensions";\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXCopyFilesBuildPhase section */')
    ancla = (f'\t\t{RELOJ_OBJETIVO} /* FBEReloj */ = {{\n\t\t\tisa = PBXNativeTarget;\n'
             f'\t\t\tbuildConfigurationList = {ident("lista", "reloj")} /* Build configuration list for PBXNativeTarget "FBEReloj" */;\n'
             f'\t\t\tbuildPhases = (\n\t\t\t\t{ident("fuentes", "reloj")} /* Sources */,\n\t\t\t\t{ident("marcos", "reloj")} /* Frameworks */,\n\t\t\t\t{ident("recursos", "reloj")} /* Resources */,\n\t\t\t);\n'
             '\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t);\n')
    p = reemplazar_una(p, ancla, ancla.replace(
        f'\t\t\t\t{ident("recursos", "reloj")} /* Resources */,\n\t\t\t);\n',
        f'\t\t\t\t{ident("recursos", "reloj")} /* Resources */,\n\t\t\t\t{I["copiar"]} /* Embed Foundation Extensions */,\n\t\t\t);\n').replace(
        '\t\t\tdependencies = (\n\t\t\t);\n', f'\t\t\tdependencies = (\n\t\t\t\t{I["dependencia"]} /* PBXTargetDependency */,\n\t\t\t);\n'))
    # Fases
    p = reemplazar_una(p, '/* End PBXFrameworksBuildPhase section */',
                       f'\t\t{I["marcos"]} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXFrameworksBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXResourcesBuildPhase section */',
                       f'\t\t{I["recursos"]} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXResourcesBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXSourcesBuildPhase section */',
                       f'\t\t{I["fuentes"]} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-datos"]} /* WidgetsDatos.swift in Sources */,\n\t\t\t\t{I["bf-swift"]} /* RelojWidgets.swift in Sources */,\n'
                       '\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXSourcesBuildPhase section */')
    # Grupo (junto al del reloj) y producto
    p = reemplazar_una(p, f'\t\t\t\t{RELOJ_GRUPO} /* FBEReloj */,\n',
                       f'\t\t\t\t{RELOJ_GRUPO} /* FBEReloj */,\n\t\t\t\t{I["grupo"]} /* FBERelojWidgets */,\n')
    p = reemplazar_una(p, f'\t\t\t\t{RELOJ_APP} /* FBEReloj.app */,\n',
                       f'\t\t\t\t{RELOJ_APP} /* FBEReloj.app */,\n\t\t\t\t{I["ref-appex"]} /* FBERelojWidgets.appex */,\n')
    p = reemplazar_una(p, '/* End PBXGroup section */',
                       f'\t\t{I["grupo"]} /* FBERelojWidgets */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n\t\t\t\t{I["ref-swift"]} /* RelojWidgets.swift */,\n'
                       f'\t\t\t\t{I["ref-plist"]} /* Info.plist */,\n\t\t\t\t{I["ref-ent"]} /* FBERelojWidgets.entitlements */,\n\t\t\t);\n\t\t\tpath = FBERelojWidgets;\n'
                       '\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXGroup section */')
    # Objetivo
    p = reemplazar_una(p, '/* End PBXNativeTarget section */',
                       f'\t\t{I["objetivo"]} /* FBERelojWidgets */ = {{\n\t\t\tisa = PBXNativeTarget;\n'
                       f'\t\t\tbuildConfigurationList = {I["lista"]} /* Build configuration list for PBXNativeTarget "FBERelojWidgets" */;\n'
                       f'\t\t\tbuildPhases = (\n\t\t\t\t{I["fuentes"]} /* Sources */,\n\t\t\t\t{I["marcos"]} /* Frameworks */,\n\t\t\t\t{I["recursos"]} /* Resources */,\n\t\t\t);\n'
                       '\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t);\n\t\t\tname = FBERelojWidgets;\n\t\t\tproductName = FBERelojWidgets;\n'
                       f'\t\t\tproductReference = {I["ref-appex"]} /* FBERelojWidgets.appex */;\n\t\t\tproductType = "com.apple.product-type.app-extension";\n\t\t}};\n'
                       '/* End PBXNativeTarget section */')
    p = reemplazar_una(p, f'\t\t\t\t{RELOJ_OBJETIVO} /* FBEReloj */,\n\t\t\t);',
                       f'\t\t\t\t{RELOJ_OBJETIVO} /* FBEReloj */,\n\t\t\t\t{I["objetivo"]} /* FBERelojWidgets */,\n\t\t\t);')
    p = reemplazar_una(p, '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n',
                       '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n'
                       f'\t\t\t\t\t{I["objetivo"]} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n')
    # Configuraciones
    p = reemplazar_una(p, '/* End XCBuildConfiguration section */',
                       config('Debug', I['debug'], True) + config('Release', I['release'], False) + '/* End XCBuildConfiguration section */')
    p = reemplazar_una(p, '/* End XCConfigurationList section */',
                       f'\t\t{I["lista"]} /* Build configuration list for PBXNativeTarget "FBERelojWidgets" */ = {{\n\t\t\tisa = XCConfigurationList;\n'
                       f'\t\t\tbuildConfigurations = (\n\t\t\t\t{I["debug"]} /* Debug */,\n\t\t\t\t{I["release"]} /* Release */,\n\t\t\t);\n'
                       '\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Release;\n\t\t};\n/* End XCConfigurationList section */')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    print('FBERelojWidgets: añadida')
    return 0


if __name__ == '__main__':
    sys.exit(main())
