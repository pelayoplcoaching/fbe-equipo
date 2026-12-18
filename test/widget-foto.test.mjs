// (App de iPhone 1.0.7, 18/12/2026) La foto del plato en el widget «Menú de hoy» (tanda del fin de semana, «Foto del plato
// en el widget»). La web manda aparte la foto de la comida que toca (la de la casa de esa receta o la de su tipo de plato,
// la de 240 px) con guardarFotoMenu, solo cuando cambia, y en la pieza del menú va su nombre (menu.foto). El iPhone la
// guarda en el llavero (AlmacenWidgets.guardarFotoMenu, como mucho 150 KB) y el widget la enseña si coincide.
// Con una compilación sin guardarFotoMenu (1.0.6 y antes), todo como siempre.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(raiz, r), 'utf8');
let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log(`  ✓ ${m}`); } else { mal++; console.log(`  ✗ ${m}`); } };

// Un localStorage, un fetch que sirve los archivos de web/ y un Capacitor de mentira
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const pedidos = [];
globalThis.fetch = async (ruta) => {
  pedidos.push(String(ruta));
  try {
    const b = readFileSync(join(raiz, 'web', String(ruta)));
    return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  } catch { return { ok: false, arrayBuffer: async () => new ArrayBuffer(0) }; }
};
const enviados = [], fotos = [];
const plugins = {};
globalThis.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
globalThis.window = new EventTarget();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const { fechaMadrid } = await import('../web/src/logica/fechas.js');

const entrada = (id, toma, texto, hecho = false) => ({ id, toma, texto, hecho, proteina_g: 40, fuera: false });
const menuCon = (...deHoy) => ({ deHoy, tomaAhora: 'comida', nombres: { comida: 'Comida', cena: 'Cena' }, objetivo: 130 });

console.log('\n1 · La web manda la foto del plato que toca (y su nombre en la pieza)');
{
  plugins.FbeWidgets = {
    guardar: async ({ json }) => { enviados.push(JSON.parse(json)); },
    guardarFotoMenu: async (o) => { fotos.push(o); return { ok: true }; },
  };
  const WA = await import('../web/src/ui/widgets-app.js');
  WA.ponerPieza('menu', menuCon(entrada(1, 'comida', 'Arroz con pollo y verduras en una sola sartén'), entrada(2, 'cena', 'Tortilla de patatas con ensalada')));
  WA.widgetsDe('u-foto');
  await espera(2200);
  const m = enviados.at(-1)?.menu;
  const f = fotos.at(-1);
  check(m?.plato?.startsWith('Arroz con pollo') && m.foto === 'casa-f137', `la pieza lleva el nombre de la foto de la casa de esa receta (${m?.foto})`);
  check(f?.clave === 'casa-f137' && pedidos.some((p) => /casa-f137-240\.[0-9a-f]+\.webp$/.test(p)), 'y se manda la de 240 px de esa foto');
  const bytes = f ? Buffer.from(f.foto, 'base64') : Buffer.alloc(0);
  check(bytes.length > 1000 && bytes.length <= 150000 && bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP', `en base64, entera (${bytes.length} bytes de WebP)`);

  // La misma comida otra vez: la foto no se vuelve a mandar
  const n = fotos.length;
  WA.ponerPieza('menu', menuCon(entrada(1, 'comida', 'Arroz con pollo y verduras en una sola sartén'), entrada(2, 'cena', 'Tortilla de patatas con ensalada'), entrada(3, 'cena', 'Yogur')));
  await espera(2000);
  check(fotos.length === n && enviados.at(-1)?.menu?.foto === 'casa-f137', 'con la misma foto, no se vuelve a mandar (la pieza la sigue nombrando)');

  // Comida hecha: pasa a la cena; una receta sin foto de la casa lleva la de su tipo de plato
  WA.ponerPieza('menu', menuCon(entrada(1, 'comida', 'Arroz con pollo y verduras en una sola sartén', true), entrada(4, 'cena', 'Pasta con atún de la abuela')));
  await espera(2000);
  const m2 = enviados.at(-1)?.menu;
  check(m2?.plato?.startsWith('Pasta') && m2.foto === 'receta-pasta' && fotos.at(-1)?.clave === 'receta-pasta', `sin foto de la casa, la de su tipo de plato (${m2?.foto})`);

  // Un plato sin foto ninguna: sin foto (y no se manda nada)
  const n2 = fotos.length;
  WA.ponerPieza('menu', menuCon(entrada(5, 'comida', 'Lo que haya en la nevera')));
  await espera(2000);
  const m3 = enviados.at(-1)?.menu;
  check(m3?.plato === 'Lo que haya en la nevera' && m3.foto === undefined && fotos.length === n2, 'un plato sin foto: la pieza sin foto y nada que mandar');
  check(!/"peso|\bkg\b/.test(JSON.stringify(enviados)), 'nada de peso');

  // Al cerrar sesión se olvida qué foto se mandó (la siguiente cuenta la manda de nuevo)
  WA.olvidarWidgets();
  plugins.FbeWidgets.borrar = async () => {};
  WA.ponerPieza('menu', menuCon(entrada(1, 'comida', 'Arroz con pollo y verduras en una sola sartén')));
  WA.widgetsDe('u-otra');
  await espera(2200);
  check(fotos.at(-1)?.clave === 'casa-f137' && enviados.at(-1)?.menu?.foto === 'casa-f137', 'otra cuenta: la foto se manda otra vez');
  WA.olvidarWidgets();
}

console.log('\n2 · Con una compilación sin guardarFotoMenu, como siempre');
{
  enviados.length = 0;
  const pedidosAntes = pedidos.length;
  plugins.FbeWidgets = { guardar: async ({ json }) => { enviados.push(JSON.parse(json)); }, borrar: async () => {} };
  const WA = await import('../web/src/ui/widgets-app.js');
  WA.ponerPieza('menu', menuCon(entrada(1, 'comida', 'Arroz con pollo y verduras en una sola sartén')));
  WA.widgetsDe('u-vieja');
  await espera(2200);
  const m = enviados.at(-1)?.menu;
  check(m?.plato?.startsWith('Arroz con pollo') && m.foto === undefined && pedidos.length === pedidosAntes, 'la pieza sale sin foto y no se pide ningún archivo');
  WA.olvidarWidgets();
}

console.log('\n3 · El iPhone: guardarla, enseñarla y borrarla');
{
  const pl = leer('nativa/ios/App/App/FbeWidgetsPlugin.swift');
  const wd = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
  const aw = leer('nativa/ios/App/FBEWidgets/AtletaWidgets.swift');
  const es = leer('nativa/ios/App/FBEWidgets/Estilo.swift');
  check(pl.includes('CAPPluginMethod(name: "guardarFotoMenu", returnType: CAPPluginReturnPromise)') && pl.includes('@objc func guardarFotoMenu(_ call: CAPPluginCall)') && pl.includes('AlmacenWidgets.guardarFotoMenu(clave: clave, datos: datos)'), 'el plugin recibe la foto (clave y base64)');
  check(wd.includes('var foto: String? = nil') && wd.includes('private static let cuentaFotoMenu = "foto-menu"') && wd.includes('datos.count <= 150_000') && wd.includes('f.clave == c'), 'se guarda en el llavero (como mucho 150 KB) y solo vale con su nombre');
  check(/borrar\(cuentaRemitente\)\n\s+borrar\(cuentaFotoMenu\)/.test(wd), 'al cerrar sesión, también se borra');
  check(aw.includes('AlmacenWidgets.fotoMenu(m.foto)') && aw.includes('FotoPlato(imagen: f, tam: 50') && aw.includes('FotoPlato(imagen: f, tam: 44'), 'el widget mediano la pone junto al plato y el pequeño, abajo, enfrente del botón');
  check(aw.includes('widgetAccentedRenderingMode(.desaturated)') && aw.includes('.saturation(comido ? 0.35 : 1)'), 'con los iconos tintados, en gris; ya comido, más apagada');
  const rect = aw.slice(aw.indexOf('Pantalla bloqueada, rectangular: la comida que toca'), aw.indexOf('static func soloComida'));
  check(rect.length > 100 && !rect.includes('FotoPlato'), 'en la pantalla bloqueada, sin foto (no cabe)');
  check(es.includes('var fotoPrueba: Data?') && leer('nativa/capturas/Capturas.swift').includes('("5-menu-foto"') && leer('nativa/capturas/hacer.sh').includes('casa-f137-240'), 'las capturas pintan el menú con una foto de muestra');
  const wa = leer('web/src/ui/widgets-app.js');
  check(wa.includes("typeof P.guardarFotoMenu === 'function'") && wa.includes('img.archivoPara(id, 80)') && wa.includes('MAX_FOTO = 150000'), 'la web solo la manda si la app sabe recibirla, la pequeña y con el mismo límite');
}

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
