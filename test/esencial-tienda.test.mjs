// (16/12/2026, propuesta de la 1.0.5, punto 4) Comprar desde la tienda (compras promocionadas): el plan que se toca en la
// página de la app en el App Store llega a la app (PurchaseIntent, evento «compraTienda»), se guarda dos días en el iPhone
// y la pantalla de los planes sale con él elegido; al comprar, se olvida.
//   node test/esencial-tienda.test.mjs
import { readFileSync } from 'node:fs';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

// un localStorage y una ventana de mentira
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => (guardado.has(k) ? guardado.get(k) : null), setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
const eventos = [];
globalThis.window = globalThis.window || { dispatchEvent: (e) => { eventos.push(e); return true; }, addEventListener() {}, removeEventListener() {} };
if (typeof globalThis.CustomEvent === 'undefined') globalThis.CustomEvent = class { constructor(type, o = {}) { this.type = type; this.detail = o.detail; } };

const T = await import('../web/src/ui/esencial-compra.js');

console.log('El plan de la tienda, en el iPhone');
check(T.planDeTienda() === null, 'sin nada, ninguno');
check(T.guardarTienda('otra.cosa') === false && T.planDeTienda() === null, 'un plan que no es nuestro no se guarda');
const ahora = Date.parse('2027-01-03T10:00:00Z');
check(T.guardarTienda('fbe.esencial.nutricion.anual', ahora) === true, 'el de la tienda se guarda');
const p = T.planDeTienda(ahora + 3600e3);
check(p?.id === 'fbe.esencial.nutricion.anual' && p.nivel === 'nutricion' && p.periodo === 'anual', 'y sale con su nivel y su periodo');
check(T.planDeTienda(ahora + 2 * 864e5 + 1) === null, 'pasados dos días, ya no');
T.olvidarTienda();
check(T.planDeTienda(ahora) === null && !guardado.has(T.CLAVE_TIENDA), 'al comprar, se olvida');

console.log('\nEl iPhone (compilación 36)');
const sw = lee('nativa/ios/App/App/Compras.swift'), plugin = lee('nativa/ios/App/App/FbeAppPlugin.swift');
check(/@available\(iOS 16\.4, \*\)|#available\(iOS 16\.4, \*\)/.test(sw) && /for await intento in PurchaseIntent\.intents/.test(sw)
  && /notifyListeners\("compraTienda", data: \["id": intento\.product\.id\], retainUntilConsumed: true\)/.test(sw), 'escucha las compras que empiezan en el App Store (iOS 16.4) y las pasa a la web sin perder la primera');
check(/override public func load\(\) \{\n\s+\/\/[^\n]*\n\s+escucharTienda\(\)/.test(plugin), 'desde que arranca la app');
check(!/intento\.product\.purchase|\.purchase\(/.test(sw.slice(sw.indexOf('func escucharTienda'), sw.indexOf('func escucharCompras'))), 'y no compra sola (hace falta su cuenta)');

console.log('\nLa web');
const app = lee('web/src/ui/App.jsx'), comp = lee('web/src/ui/EsencialCompra.jsx'), puente = lee('web/src/ui/esencial-compra.js');
check(/addListener\('compraTienda'/.test(puente) && /escucharTienda\(\);\n\s+const elegir = \(\) => \{ const t = planDeTienda\(\); if \(t\) \{ setNivel\(t\.nivel\); setPeriodo\(t\.periodo\); \} \};/.test(comp)
  && /addEventListener\('fbe-compra-tienda', elegir\)/.test(comp) && !/escucharTienda/.test(app), 'la pantalla de los planes escucha el aviso (el iPhone lo guarda hasta entonces) y, si llega con ella abierta, cambia el elegido; sin tocar el arranque');
check(/useState\(\(\) => \(cambio \? null : planDeTienda\(\)\)\)/.test(comp) && /cambio\?\.nivel \|\| deTienda\?\.nivel \|\| 'entrenamiento'/.test(comp) && /cambio\?\.periodo \|\| deTienda\?\.periodo \|\| 'mensual'/.test(comp),
  'los planes salen con el de la tienda elegido (no al cambiar de plan)');
check(/vibrar\('hecho'\);\n\s+olvidarTienda\(\);/.test(comp), 'y, comprado, se olvida');

console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
