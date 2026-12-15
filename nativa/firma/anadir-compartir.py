#!/usr/bin/env python3
"""(1.0.4, 15/12/2026) Añade al proyecto de Xcode la extensión de compartir (FBECompartir: Share Extension), que guarda
lo que se comparte desde Fotos con FBE Equipo para enviarlo desde la app. Copia la forma de la de avisos
(anadir-avisos.py): su grupo con sus archivos (nativa/ios/App/FBECompartir/), el objetivo con sus fases, el producto
FBECompartir.appex incrustado en la app, la dependencia y sus dos configuraciones (identificador
com.fuerzabasadaenevidencia.equipo.compartir). Compartido/CompartirDatos.swift (la carpeta del grupo de apps y la lista de
lo que espera) lo compilan la extensión y la app. Identificadores fijos: se puede volver a correr sin duplicar nada.

  python3 nativa/firma/anadir-compartir.py
"""
import hashlib
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PROYECTO = os.path.join(RAIZ, 'nativa/ios/App/App.xcodeproj/project.pbxproj')
BUNDLE = 'com.fuerzabasadaenevidencia.equipo.compartir'


def ident(semilla):
    return 'FBE5' + hashlib.sha1(('compartir:' + semilla).encode()).hexdigest()[:20].upper()


I = {k: ident(k) for k in [
    'ref-swift', 'ref-plist', 'ref-ent', 'ref-appex', 'ref-datos', 'bf-swift', 'bf-datos', 'bf-datos-app', 'bf-appex', 'grupo', 'objetivo', 'fuentes',
    'marcos', 'recursos', 'proxy', 'dependencia', 'lista', 'debug', 'release']}


def reemplazar_una(p, ancla, nuevo):
    assert p.count(ancla) == 1, f'no encuentro (o hay varias): {ancla[:80]!r}'
    return p.replace(ancla, nuevo)


def config(nombre, ident_cfg, depurar):
    return f'''		{ident_cfg} /* {nombre} */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				APPLICATION_EXTENSION_API_ONLY = YES;
				CODE_SIGN_ENTITLEMENTS = FBECompartir/FBECompartir.entitlements;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				GENERATE_INFOPLIST_FILE = NO;
				INFOPLIST_FILE = FBECompartir/Info.plist;
				IPHONEOS_DEPLOYMENT_TARGET = 15.0;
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
        print('FBECompartir: ya estaba')
        return 0
    datos_ref = f'{I["ref-datos"]} /* CompartirDatos.swift */'
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000001 /* WidgetsDatos.swift */,\n',
                       '\t\t\t\tFBE5A1D10000000000000001 /* WidgetsDatos.swift */,\n'
                       f'\t\t\t\t{datos_ref},\n')
    p = reemplazar_una(p, '\t\t\t\t504EC3081FED79650016851F /* AppDelegate.swift in Sources */,\n',
                       '\t\t\t\t504EC3081FED79650016851F /* AppDelegate.swift in Sources */,\n'
                       f'\t\t\t\t{I["bf-datos-app"]} /* CompartirDatos.swift in Sources */,\n')
    # Archivos
    p = reemplazar_una(p, '/* End PBXBuildFile section */',
                       f'\t\t{I["bf-swift"]} /* ShareViewController.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {I["ref-swift"]} /* ShareViewController.swift */; }};\n'
                       f'\t\t{I["bf-datos"]} /* CompartirDatos.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {datos_ref}; }};\n'
                       f'\t\t{I["bf-datos-app"]} /* CompartirDatos.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {datos_ref}; }};\n'
                       f'\t\t{I["bf-appex"]} /* FBECompartir.appex in Embed Foundation Extensions */ = {{isa = PBXBuildFile; fileRef = {I["ref-appex"]} /* FBECompartir.appex */; settings = {{ATTRIBUTES = (RemoveHeadersOnCopy, ); }}; }};\n'
                       '/* End PBXBuildFile section */')
    p = reemplazar_una(p, '/* End PBXFileReference section */',
                       f'\t\t{I["ref-swift"]} /* ShareViewController.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ShareViewController.swift; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-plist"]} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-ent"]} /* FBECompartir.entitlements */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.entitlements; path = FBECompartir.entitlements; sourceTree = "<group>"; }};\n'
                       f'\t\t{I["ref-appex"]} /* FBECompartir.appex */ = {{isa = PBXFileReference; explicitFileType = "wrapper.app-extension"; includeInIndex = 0; path = FBECompartir.appex; sourceTree = BUILT_PRODUCTS_DIR; }};\n'
                       f'\t\t{I["ref-datos"]} /* CompartirDatos.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = CompartirDatos.swift; sourceTree = "<group>"; }};\n'
                       '/* End PBXFileReference section */')
    # Proxy y dependencia
    p = reemplazar_una(p, '/* End PBXContainerItemProxy section */',
                       f'\t\t{I["proxy"]} /* PBXContainerItemProxy */ = {{\n\t\t\tisa = PBXContainerItemProxy;\n\t\t\tcontainerPortal = 504EC2FC1FED79650016851F /* Project object */;\n'
                       f'\t\t\tproxyType = 1;\n\t\t\tremoteGlobalIDString = {I["objetivo"]};\n\t\t\tremoteInfo = FBECompartir;\n\t\t}};\n/* End PBXContainerItemProxy section */')
    p = reemplazar_una(p, '/* End PBXTargetDependency section */',
                       f'\t\t{I["dependencia"]} /* PBXTargetDependency */ = {{\n\t\t\tisa = PBXTargetDependency;\n\t\t\ttarget = {I["objetivo"]} /* FBECompartir */;\n'
                       f'\t\t\ttargetProxy = {I["proxy"]} /* PBXContainerItemProxy */;\n\t\t}};\n/* End PBXTargetDependency section */')
    # Incrustada en la app
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D1000000000000001A /* FBEWidgets.appex in Embed Foundation Extensions */,\n',
                       '\t\t\t\tFBE5A1D1000000000000001A /* FBEWidgets.appex in Embed Foundation Extensions */,\n'
                       f'\t\t\t\t{I["bf-appex"]} /* FBECompartir.appex in Embed Foundation Extensions */,\n')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n',
                       '\t\t\t\tFBE5A1D10000000000000023 /* PBXTargetDependency */,\n'
                       f'\t\t\t\t{I["dependencia"]} /* PBXTargetDependency */,\n')
    # Fases
    p = reemplazar_una(p, '/* End PBXFrameworksBuildPhase section */',
                       f'\t\t{I["marcos"]} /* Frameworks */ = {{\n\t\t\tisa = PBXFrameworksBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXFrameworksBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXResourcesBuildPhase section */',
                       f'\t\t{I["recursos"]} /* Resources */ = {{\n\t\t\tisa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n\t\t\t);\n'
                       '\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXResourcesBuildPhase section */')
    p = reemplazar_una(p, '/* End PBXSourcesBuildPhase section */',
                       f'\t\t{I["fuentes"]} /* Sources */ = {{\n\t\t\tisa = PBXSourcesBuildPhase;\n\t\t\tbuildActionMask = 2147483647;\n\t\t\tfiles = (\n'
                       f'\t\t\t\t{I["bf-datos"]} /* CompartirDatos.swift in Sources */,\n\t\t\t\t{I["bf-swift"]} /* ShareViewController.swift in Sources */,\n'
                       '\t\t\t);\n\t\t\trunOnlyForDeploymentPostprocessing = 0;\n\t\t};\n/* End PBXSourcesBuildPhase section */')
    # Grupo (junto al de widgets) y producto
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D1000000000000001C /* FBEWidgets */,\n',
                       f'\t\t\t\tFBE5A1D1000000000000001C /* FBEWidgets */,\n\t\t\t\t{I["grupo"]} /* FBECompartir */,\n')
    p = reemplazar_una(p, '\t\t\t\tFBE5A1D10000000000000019 /* FBEWidgets.appex */,\n',
                       f'\t\t\t\tFBE5A1D10000000000000019 /* FBEWidgets.appex */,\n\t\t\t\t{I["ref-appex"]} /* FBECompartir.appex */,\n')
    p = reemplazar_una(p, '/* End PBXGroup section */',
                       f'\t\t{I["grupo"]} /* FBECompartir */ = {{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = (\n\t\t\t\t{I["ref-swift"]} /* ShareViewController.swift */,\n'
                       f'\t\t\t\t{I["ref-plist"]} /* Info.plist */,\n\t\t\t\t{I["ref-ent"]} /* FBECompartir.entitlements */,\n\t\t\t);\n\t\t\tpath = FBECompartir;\n'
                       '\t\t\tsourceTree = "<group>";\n\t\t};\n/* End PBXGroup section */')
    # Objetivo
    p = reemplazar_una(p, '/* End PBXNativeTarget section */',
                       f'\t\t{I["objetivo"]} /* FBECompartir */ = {{\n\t\t\tisa = PBXNativeTarget;\n'
                       f'\t\t\tbuildConfigurationList = {I["lista"]} /* Build configuration list for PBXNativeTarget "FBECompartir" */;\n'
                       f'\t\t\tbuildPhases = (\n\t\t\t\t{I["fuentes"]} /* Sources */,\n\t\t\t\t{I["marcos"]} /* Frameworks */,\n\t\t\t\t{I["recursos"]} /* Resources */,\n\t\t\t);\n'
                       '\t\t\tbuildRules = (\n\t\t\t);\n\t\t\tdependencies = (\n\t\t\t);\n\t\t\tname = FBECompartir;\n\t\t\tproductName = FBECompartir;\n'
                       f'\t\t\tproductReference = {I["ref-appex"]} /* FBECompartir.appex */;\n\t\t\tproductType = "com.apple.product-type.app-extension";\n\t\t}};\n'
                       '/* End PBXNativeTarget section */')
    p = reemplazar_una(p, '\t\t\t\tFBE596AF2DB5BF98C4AFF839 /* FBERelojWidgets */,\n\t\t\t);',
                       f'\t\t\t\tFBE596AF2DB5BF98C4AFF839 /* FBERelojWidgets */,\n\t\t\t\t{I["objetivo"]} /* FBECompartir */,\n\t\t\t);')
    p = reemplazar_una(p, '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n',
                       '\t\t\t\t\tFBE5A1D1000000000000001D = {\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t};\n'
                       f'\t\t\t\t\t{I["objetivo"]} = {{\n\t\t\t\t\t\tCreatedOnToolsVersion = 16.0;\n\t\t\t\t\t}};\n')
    # Configuraciones
    p = reemplazar_una(p, '/* End XCBuildConfiguration section */',
                       config('Debug', I['debug'], True) + config('Release', I['release'], False) + '/* End XCBuildConfiguration section */')
    p = reemplazar_una(p, '/* End XCConfigurationList section */',
                       f'\t\t{I["lista"]} /* Build configuration list for PBXNativeTarget "FBECompartir" */ = {{\n\t\t\tisa = XCConfigurationList;\n'
                       f'\t\t\tbuildConfigurations = (\n\t\t\t\t{I["debug"]} /* Debug */,\n\t\t\t\t{I["release"]} /* Release */,\n\t\t\t);\n'
                       '\t\t\tdefaultConfigurationIsVisible = 0;\n\t\t\tdefaultConfigurationName = Release;\n\t\t};\n/* End XCConfigurationList section */')
    open(PROYECTO, 'w', encoding='utf-8').write(p)
    print('FBECompartir: añadida')
    return 0


if __name__ == '__main__':
    sys.exit(main())
