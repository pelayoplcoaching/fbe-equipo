// (chat rápido, 21/12/2026) Abrir un chat largo sin pintar las 400 burbujas de la primera página: se pintan los últimos
// mensajes (o desde los sin leer) y lo de antes al subir o al ir a un mensaje. Aquí, la cuenta (logica/chat.js) y que el
// chat la usa bien (Chat.jsx); el desplazamiento de verdad, en test/e2e-chat-iphone.mjs. Uso: node test/chat-rapido.test.mjs
import { readFileSync } from 'node:fs';
import { VENTANA_CHAT, PASO_CHAT, inicioVentana, ampliarVentana, claveMsg, indiceClave } from '../web/src/logica/chat.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const chat = readFileSync(new URL('../web/src/ui/Chat.jsx', import.meta.url), 'utf8');
const msgs = (n) => Array.from({ length: n }, (_, i) => ({ id: `m${i}`, cliente_id: i % 3 ? null : `c${i}` }));

console.log('La cuenta (logica/chat.js)');
check(VENTANA_CHAT === 60 && PASO_CHAT === 100, 'al abrir, los últimos 60; al subir, de 100 en 100');
check(claveMsg({ id: 'a', cliente_id: 'b' }) === 'b' && claveMsg({ id: 'a' }) === 'a', 'la clave de un mensaje: su cliente_id o, si no tiene, su id');
check(inicioVentana(msgs(30)) === null && inicioVentana(msgs(80)) === null && inicioVentana([]) === null, 'un chat corto (80 o menos) se pinta entero: no compensa');
const v400 = msgs(400);
const k = inicioVentana(v400);
check(k === claveMsg(v400[340]) && v400.length - indiceClave(v400, k) === 60, 'con 400: se pinta desde el 340 (los 60 últimos)');
check(inicioVentana(v400, 390) === k, 'si los sin leer están dentro de lo último, no cambia');
check(inicioVentana(v400, 200) === claveMsg(v400[192]), 'si empiezan antes, desde unos pocos antes de su separador');
check(inicioVentana(v400, 25) === null, 'si empiezan casi al principio, todo');
let r = ampliarVentana(v400, k);
check(r.cambia && r.desde === claveMsg(v400[240]), 'al subir: 100 más (desde el 240)');
r = ampliarVentana(v400, claveMsg(v400[110]));
check(r.cambia && r.desde === null, 'si quedarían 20 o menos por pintar, todo');
r = ampliarVentana(v400, k, true);
check(r.cambia && r.desde === null, 'al ir a un mensaje sin pintar: todo de una vez');
check(!ampliarVentana(v400, null).cambia && ampliarVentana(v400, 'no-esta').desde === null && !ampliarVentana(v400, claveMsg(v400[0])).cambia, 'si ya está todo (o la clave ya no está), no cambia nada');
const conNuevo = [...v400, { id: 'nuevo' }];
check(indiceClave(conNuevo, k) === 340, 'un mensaje nuevo al final no mueve lo que se pinta (se pinta uno más, no se quita el primero)');
const deBase = [...msgs(400).map((m) => ({ ...m, id: `x${m.id}` })).slice(0, 200), ...v400];
check(indiceClave(deBase, k) === 540, 'al llegar lo anterior de la base por arriba, la clave sigue en el mismo mensaje');

console.log('El chat (Chat.jsx)');
check(/const vistaPintada = useMemo\(\(\) => \(iDesde > 0 \? vista\.slice\(iDesde\) : vista\), \[vista, iDesde\]\)/.test(chat), 'lo pintado, memorizado (al escribir no se vuelve a cortar: la lista sigue sin repintarse en cada tecla)');
check(/for \(const c of vistaPintada\)/.test(chat) && /\}, \[vistaPintada\]\);/.test(chat), 'los días y las burbujas salen de lo pintado');
check(/desde\.current = saltarA \? null : inicioVentana\(vista\)/.test(chat), 'al abrir para ir a un mensaje (desde un aviso o la búsqueda de la lista), todo');
check(/if \(!sepVentana\.current && conv\.datos\)/.test(chat) && /inicioVentana\(vista, s\)/.test(chat), 'con la copia del móvil, al llegar la base: desde los sin leer si empiezan antes');
check(/const primeroVista = vistaPintada\.length \? claveMsg\(vistaPintada\[0\]\) : null;/.test(chat), 'el anclaje mira el primero pintado: al pintar más por arriba, lo que se lee no se mueve');
check(/ventana: ampliando\.current/.test(chat) && /if \(!a \|\| \(primeraCarga\.current && !a\.ventana\)\) return;/.test(chat), 'también con la copia del móvil, antes de que conteste la base');
check(/const cargarAnteriores = \(\) => \{\n\s*if \(ampliar\(\)\) return;/.test(chat), '«Ver mensajes anteriores»: primero lo que ya está en el móvil, luego la base');
check(/if \(desde\.current\) \{ ampliar\(\); return; \}/.test(chat) && /\[hayMas, conv\.cargando, !!datos, iDesde\]/.test(chat), 'al llegar arriba se pinta más (y se vuelve a mirar tras cada vez)');
check(/if \(desde\.current && vistaRef\.current\.some\(\(c\) => c\.id === id\)\) \{ ampliar\(true\); setTimeout\(\(\) => irA\(id, \{ resaltar, volver \}\), 40\); return false; \}/.test(chat), 'ir a un mensaje cargado pero sin pintar (cita, búsqueda, fecha, destacado): se pinta todo y se va');
check(/\(hayMas \|\| iDesde > 0\) && datos && \(/.test(chat), 'el botón de arriba sale también si queda algo sin pintar');

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
