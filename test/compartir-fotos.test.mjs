// (1.0.4, 15/12/2026) «Compartir → FBE Equipo» desde Fotos en la app de iPhone: la extensión FBECompartir (lo guarda en el
// grupo de apps), la app (FbeApp.compartidosHay / compartidosTomar) y la web (ui/compartido-nativo.js y Compartido.jsx, que
// lo llevan al mismo camino que lo compartido en Android).
import * as esbuild from 'esbuild';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const GRUPO = 'group.com.fuerzabasadaenevidencia.equipo';

console.log('La extensión de compartir');
{
  const plist = leer('nativa/ios/App/FBECompartir/Info.plist');
  check(/<string>com\.apple\.share-services<\/string>/.test(plist) && /\$\(PRODUCT_MODULE_NAME\)\.ShareViewController/.test(plist), 'es una extensión de compartir, con su pantalla');
  check(/NSExtensionActivationSupportsImageWithMaxCount<\/key>\s*<integer>10</.test(plist) && /NSExtensionActivationSupportsMovieWithMaxCount<\/key>\s*<integer>10</.test(plist) && !/TRUEPREDICATE/.test(plist),
    'sale al compartir fotos y vídeos (hasta 10), y solo entonces');
  check(/CFBundleDisplayName<\/key>\s*<string>FBE Equipo</.test(plist), 'en la hoja de compartir se llama «FBE Equipo»');
  const ent = leer('nativa/ios/App/FBECompartir/FBECompartir.entitlements'), app = leer('nativa/ios/App/App/App.entitlements');
  check([ent, app].every((e) => e.includes('com.apple.security.application-groups') && e.includes(`<string>${GRUPO}</string>`)), 'la extensión y la app comparten el grupo de apps (y nadie más lo ve)');
  const v = leer('nativa/ios/App/FBECompartir/ShareViewController.swift');
  check(/loadFileRepresentation\(forTypeIdentifier: UTType\.movie\.identifier\)/.test(v) && /copyItem\(at: url/.test(v), 'los vídeos se copian mientras dura la respuesta (después el archivo ya no existe)');
  check(/case "mov", "qt": tipo = "video\/quicktime"/.test(v) && /case "mp4", "m4v": tipo = "video\/mp4"/.test(v) && /default: return/.test(v), 'vídeos MOV o MP4 (los que la web sabe recortar y enviar)');
  check(/bytes <= CompartirDatos\.maxVideoBytes/.test(v) && /grandes \+= 1/.test(v), 'los de más de 200 MB no se guardan, y se dice');
  check(/kCGImageSourceThumbnailMaxPixelSize: 4096/.test(v) && /kCGImageSourceCreateThumbnailWithTransform: true/.test(v) && /UTType\.jpeg\.identifier/.test(v),
    'las fotos, en JPEG de hasta 4096 px, derechas (sin la ubicación ni los demás datos de la foto)');
  check(/loadDataRepresentation\(forTypeIdentifier: UTType\.image\.identifier\)/.test(v), 'y las que otra app da sin archivo, también');
  check(/final class Guardador: @unchecked Sendable/.test(v) && /paso\(lista, desde: i \+ 1\)/.test(v), 'uno detrás de otro (la extensión tiene poca memoria)');
  check(/Listo para enviar/.test(v) && /Abre FBE Equipo y lo tendrás preparado para enviarlo\./.test(v) && /No se ha podido guardar/.test(v) && /Solo se pueden compartir fotos, vídeos de hasta 200 MB, PDF de hasta 20 MB, enlaces y textos\./.test(v),
    'dice qué ha guardado y que se envía desde la app; si no ha podido, por qué');
  check(/completeRequest\(returningItems: nil/.test(v) && !/openURL|open\(_:|sharedApplication|UIApplication\.shared/.test(v), 'no envía nada ni intenta abrir la app (una extensión de compartir no puede)');
  const d = leer('nativa/ios/App/Compartido/CompartirDatos.swift');
  check(d.includes(`static let grupo = "${GRUPO}"`) && /static let maximo = 10/.test(d) && /maxVideoBytes: Int64 = 200 \* 1024 \* 1024/.test(d), 'el grupo, 10 como mucho y 200 MB, como en la web');
  check(/todos\.suffix\(maximo\)/.test(d) && /removeItem\(at: c\.appendingPathComponent\(p\.archivo\)\)/.test(d), 'si se comparte otra vez antes de abrir la app, se suman y se quedan los 10 últimos (los demás se borran)');
}

console.log('\nLa app');
{
  const p = leer('nativa/ios/App/App/FbeAppPlugin.swift'), c = leer('nativa/ios/App/App/Compartir.swift');
  check(['compartidosHay', 'compartidosTomar'].every((x) => p.includes(`CAPPluginMethod(name: "${x}"`) && c.includes(`@objc func ${x}(`)), 'FbeApp.compartidosHay y compartidosTomar');
  check(/moveItem\(at: de, to: a\)/.test(c) && /CompartirDatos\.vaciar\(\)/.test(c) && /"fbe-compartidos"/.test(c) && /cachesDirectory/.test(c), 'tomarlos los pasa a la carpeta de la app y vacía el grupo');
  check(/-7 \* 24 \* 3600/.test(c), 'lo de esa carpeta con más de una semana se borra solo');
  const x = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  check(/FBECompartir\.appex in Embed Foundation Extensions/.test(x) && /PRODUCT_BUNDLE_IDENTIFIER = com\.fuerzabasadaenevidencia\.equipo\.compartir;/.test(x) && /CODE_SIGN_ENTITLEMENTS = FBECompartir\/FBECompartir\.entitlements;/.test(x),
    'la extensión va dentro de la app, con su identificador y su grupo');
  check((x.match(/CompartirDatos\.swift in Sources \*\/ = \{isa = PBXBuildFile/g) || []).length === 2 && /Compartir\.swift in Sources/.test(x), 'CompartirDatos.swift lo compilan la app y la extensión');
  const f = leer('.github/workflows/ios-testflight.yml');
  check(/com\.fuerzabasadaenevidencia\.equipo\.compartir:APP_GROUPS/.test(f) && /CAPACIDADES="[^"]*APP_GROUPS/.test(f), 'TestFlight crea el identificador de la extensión y activa los grupos de apps en los dos');
}

console.log('\nLa web');
{
  const s = leer('web/src/ui/Compartido.jsx');
  check(/import\('\.\/compartido-nativo\.js'\)/.test(s) && !/from '\.\/compartido-nativo\.js'/.test(s), 'leer lo del iPhone va en su trozo: no pesa al abrir la app');
  check(/if \(!pideCompartido\(\)\) return mirarNativos\(\(\) => recibir\(true\)\)/.test(s) && (s.match(/return mirarNativos\(/g) || []).length === 2, 'el atleta y el coach miran al abrir la app y al volver a ella');
  check(/visibilitychange/.test(s) && /if \(ocupado \|\| document\.visibilityState === 'hidden'\) return;/.test(s), 'una vez cada vez que se vuelve (no dos a la vez)');
  check(/if \(conCompartirNativo\(\)\) await pluginNativo\('FbeApp'\)\.compartidosTomar\(\)/.test(s), 'descartarlo también lo quita del iPhone');
  check(/atleta\.modalidad === 'por_su_cuenta'\) \{ await borrarCompartido\(\)/.test(s), 'en FBE Esencial, igual que en Android: no se envía');

  // Lo que hace compartido-nativo.js, con una app de iPhone de mentira
  const dir = mkdtempSync(join(tmpdir(), 'fbe-compartir-'));
  const salida = join(dir, 'c.mjs');
  await esbuild.build({ entryPoints: [new URL('../web/src/ui/compartido-nativo.js', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'error' });
  const { tomarNativos } = await import(pathToFileURL(salida).href);
  const tomados = [];
  globalThis.Capacitor = {
    isNativePlatform: () => true,
    convertFileSrc: (r) => `capacitor://localhost/_capacitor_file_${r}`,
    Plugins: { FbeApp: { compartidosTomar: async () => { tomados.push(1); return { archivos: [
      { ruta: '/c/fbe-compartidos/a.mov', nombre: 'IMG_1.mov', tipo: 'video/quicktime', bytes: 10 },
      { ruta: '/c/fbe-compartidos/b.jpg', nombre: 'IMG_2.jpg', tipo: 'image/jpeg', bytes: 5 },
      { ruta: '/c/fbe-compartidos/c.mov', nombre: 'roto.mov', tipo: 'video/quicktime', bytes: 3 },
      { ruta: '/c/fbe-compartidos/d.gif', nombre: 'x.gif', tipo: 'image/gif', bytes: 3 },
    ] }; } } },
  };
  const tam = { 'a.mov': 10, 'b.jpg': 5, 'd.gif': 3 };
  globalThis.fetch = async (u) => { const n = String(u).split('/').pop(); return n in tam ? new Response(new Uint8Array(tam[n])) : new Response('', { status: 404 }); };
  const vale = (t, b) => ['video/quicktime', 'video/mp4', 'image/jpeg'].includes(t) && b > 0;
  const fs = await tomarNativos(vale);
  check(tomados.length === 1 && fs.length === 2 && fs[0].name === 'IMG_1.mov' && fs[0].type === 'video/quicktime' && fs[0].size === 10 && fs[1].type === 'image/jpeg',
    'los convierte en archivos con su nombre y su tipo; lo que no se puede leer o no vale, fuera');
  check(fs[0].rutaNativa === '/c/fbe-compartidos/a.mov' && fs[1].rutaNativa === undefined, 'el vídeo lleva su ruta en el iPhone (se recorta y se sube por detrás como los de la cámara); la foto, no');
  globalThis.Capacitor.isNativePlatform = () => false;
  check((await tomarNativos(vale)).length === 0 && tomados.length === 1, 'fuera de la app de iPhone no hace nada');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
