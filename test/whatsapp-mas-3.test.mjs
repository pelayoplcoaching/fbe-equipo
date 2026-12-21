// (21/12/2026) El chat más como WhatsApp, tanda 3 (iPhone 1.0.11; doc del proyecto «claude/propuesta-whatsapp-pegatinas.md»):
// traducir un mensaje en el propio iPhone (W16), hacer una pegatina de una foto (W13: «Pegatina» en el visor y la pestaña
// «Mías» del panel) y llevarse las pegatinas del lobo a WhatsApp en paquetes de 20 (W15). Lo nativo, por su código (lo
// compila ios.yml); los paquetes y «Mis pegatinas», de verdad.
// Uso: node test/whatsapp-mas-3.test.mjs
import * as esbuild from 'esbuild';
import { readFileSync, statSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const cuenta = (s, x) => s.split(x).length - 1;

console.log('Lo nativo (Pegatinas.swift)');
const sw = leer('nativa/ios/App/App/Pegatinas.swift');
const plugin = leer('nativa/ios/App/App/FbeAppPlugin.swift');
const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
const plist = leer('nativa/ios/App/App/Info.plist');
check(cuenta(pbx, 'Pegatinas.swift') >= 4 && pbx.includes('FBE5A1D10000000000001011') && pbx.includes('FBE5A1D10000000000001012'), 'Pegatinas.swift está en el proyecto (archivo, grupo y lo que se compila)');
const metodos = ['pegatinasPuede', 'traducirTexto', 'recortarSujeto', 'pegatinasWhatsApp'];
check(metodos.every((m) => plugin.includes(`CAPPluginMethod(name: "${m}"`) && plugin.includes(`@objc func ${m}(`)), 'los cuatro métodos, en la lista del plugin y con su función');
const nombres = [...plugin.matchAll(/CAPPluginMethod\(name: "([A-Za-z0-9]+)"/g)].map((m) => m[1]);
check(nombres.length === new Set(nombres).size, `ningún método repetido (${nombres.length})`);
check(/LSApplicationQueriesSchemes<\/key>\s*<array>[\s\S]*?<string>whatsapp<\/string>/.test(plist), 'puede preguntar si está WhatsApp (LSApplicationQueriesSchemes)');
check(/#available\(iOS 17\.4, \*\)/.test(sw) && sw.includes('#if canImport(Translation)') && sw.includes('translationPresentation'), 'traducir: la hoja del sistema, solo desde iOS 17.4 (la app sigue desde iOS 15)');
check(/guard #available\(iOS 17\.0, \*\) else/.test(sw) && sw.includes('VNGenerateForegroundInstanceMaskRequest') && sw.includes('croppedToInstancesExtent: true') && /formato\.opaque = false/.test(sw) && sw.includes('pngData'), 'recortar: Vision (iOS 17), recortado a lo de delante y PNG con fondo transparente');
check(/512 \/ max\(1, lado\)/.test(sw) && /datos\.count < 25_000_000/.test(sw), 'de 512 px como mucho, y no abre fotos enormes');
check(sw.includes('"net.whatsapp.third-party.sticker-pack"') && sw.includes('whatsapp://stickerPack') && /\(3\.\.\.30\)\.contains/.test(sw) && sw.includes('.localOnly: true') && sw.includes('.expirationDate'), 'WhatsApp: el paquete por el portapapeles (solo en este móvil y por un minuto), de 3 a 30, y se abre WhatsApp');
const waFn = plugin.slice(plugin.indexOf('func pegatinasWhatsApp'), plugin.indexOf('@objc func', plugin.indexOf('func pegatinasWhatsApp') + 10));
check(waFn.length > 50 && !waFn.includes('?? NSNull()'), 'la respuesta de WhatsApp no mezcla tipos (Swift no compilaría «error ?? NSNull()»)');
check(/weak var host/.test(sw), 'la hoja de traducir no se queda en memoria al cerrarla');

console.log('\nLos paquetes para WhatsApp');
const dir = mkdtempSync(join(tmpdir(), 'wa3-'));
const salida = join(dir, 'wa.mjs');
await esbuild.build({ entryPoints: [new URL('../web/src/ui/chat/pegatinas-whatsapp.js', import.meta.url).pathname], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'error' });
const W = await import(pathToFileURL(salida).href);
const LISTA = JSON.parse(leer('web/src/datos/imagenes-pegatinas.json'));
const { PEGATINAS_FBE } = await import('../web/src/logica/pegatinas.js');
const paq = W.paquetesWhatsApp(LISTA);
const conImg = Object.keys(LISTA).filter((k) => /^p\d{3}$/.test(k)).length;
check(paq.length >= 1 && paq.every((p) => p.pegatinas.length >= 3 && p.pegatinas.length <= 30), `paquetes de 3 a 30 (${paq.length} paquetes con ${conImg} pegatinas)`);
check(paq.every((p) => p.id === `fbe-pegatinas-${p.n}` && p.nombre.startsWith('FBE · ') && p.nombre.length <= 60), 'cada uno con su identificador fijo y un nombre corto («FBE · …»)');
check(paq.every((p) => p.pegatinas.every((x) => Math.ceil(Number(x.k.slice(1)) / 20) === p.n)), 'van de 20 en 20, como llegaron (p001-p020, p021-p040…)');
const parcial = Object.fromEntries(Object.entries(LISTA).filter(([k]) => ['p001', 'p002', 'p021', 'p022', 'p023'].includes(k)));
const pp = W.paquetesWhatsApp(parcial);
check(Object.keys(parcial).length < 5 || (pp.length === 1 && pp[0].n === 2), 'un paquete con menos de 3 imágenes no sale (WhatsApp no lo acepta)');
check(PEGATINAS_FBE.every((p) => p.e && [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(p.e)].filter((x) => x.segment.trim()).length >= 1), 'todas las pegatinas llevan al menos un emoji (WhatsApp lo pide)');
let grandes = [];
for (const [k, v] of Object.entries(LISTA)) {
  const f = v.archivos?.['512'];
  if (!f) { grandes.push(`${k} sin 512`); continue; }
  const b = statSync(new URL(`../web/${f}`, import.meta.url)).size;
  if (b > 100 * 1024) grandes.push(`${k} ${Math.round(b / 1024)} KB`);
  if (String(v.proporcion) !== '1,1') grandes.push(`${k} no es cuadrada`);
}
check(!grandes.length, `las de 512 × 512 pesan menos de 100 KB (lo que admite WhatsApp)${grandes.length ? `: ${grandes.slice(0, 5).join(', ')}` : ''}`);
globalThis.Capacitor = { isNativePlatform: () => false, Plugins: {} };
const sin = await W.llevarAWhatsApp(paq[0] || { pegatinas: [] });
check(sin.ok === false && /iPhone/.test(sin.error), 'fuera de la app del iPhone no hace nada y lo dice');
const wsrc = leer('web/src/ui/chat/pegatinas-whatsapp.js');
check(wsrc.includes("publisher: 'Fuerza Basada en Evidencia'") && wsrc.includes('c.width = 96') && wsrc.includes("['512']"), 'publica «Fuerza Basada en Evidencia», con un icono de 96 px y las de 512');

console.log('\nMis pegatinas (hechas de una foto)');
const M = await import('../web/src/ui/chat/mis-pegatinas.js');
check(M.MAX_MIAS === 30, 'hasta 30 por cuenta');
check((await M.leerMias('u1')).length === 0, 'sin IndexedDB (o sin guardar ninguna), la lista sale vacía');
let e = ''; try { await M.guardarMia('', 'x'); } catch (z) { e = z.message; }
check(e !== '', 'sin cuenta no se guarda');
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const f = M.archivoDeMia({ png, creada: 1766300000000 });
check(f.type === 'image/png' && f.size === 70 && f.name === 'pegatina-1766300000000.png', 'se manda como un PNG (con su fondo transparente)');
const msrc = leer('web/src/ui/chat/mis-pegatinas.js');
check(msrc.includes("addEventListener('fbe-voz-olvidar', borrarTodasMias)") && msrc.includes("index('uid')"), 'son de cada cuenta y se borran al cerrar la sesión');

console.log('\nEn el chat');
const chat = leer('web/src/ui/Chat.jsx');
const visor = leer('web/src/ui/chat/Visor.jsx');
const panel = leer('web/src/ui/chat/Pegatinas.jsx');
check(/function enviarMia\(m\)[\s\S]{0,600}preparada: true/.test(chat), 'una tuya sale como foto sin recomprimir (si no, perdería el fondo transparente)');
check(chat.includes('alEnviarMia={enviarMia} conMias={!!nativoPuede.recortar}'), 'el panel recibe las tuyas y si el iPhone sabe hacerlas');
check(/conRecorte && esFoto\(m\.archivo\) &&/.test(visor) && visor.includes('recortarSujeto') && visor.includes('guardarMia(api.uid(), r.png)'), '«Pegatina» en el visor: solo en fotos y si el iPhone sabe recortar; la guarda en tus pegatinas');
check(panel.includes("['mias', 'Mías',") && panel.includes('Se guardan solo en este móvil') && panel.includes('¿Borrar esta pegatina?'), 'la pestaña «Mías»: tocar la manda; mantener pulsada, para borrarla (con confirmación)');
check(/alTraducir && !mio && !eliminado && !esMarcador\(c\) && !esPegatina\(c\) && !c\.evento/.test(chat) && /traducirTexto\?\.\(\{ texto: textoPlano/.test(chat), '«Traducir»: en los mensajes de texto de la otra persona, con el texto sin formato');
check(panel.includes('conWhatsApp && !q.trim() && paquetesWhatsApp().length > 0'), '«Añadir las pegatinas de FBE a WhatsApp», solo si hay WhatsApp y paquetes');

console.log(`\n${ok} correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
