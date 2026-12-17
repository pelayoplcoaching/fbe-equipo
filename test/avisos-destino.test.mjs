// (13/12/2026) Tocar un aviso del móvil lleva a su sitio exacto, no a donde se dejó la app (pedido de Pelayo, 14:46).
//   node test/avisos-destino.test.mjs
import { readFileSync } from 'node:fs';
import { destinoDeAviso } from '../web/src/datos/avisos-app.js';

let ok = 0, mal = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { mal++; console.log('  ✗ ' + m); } };
const src = (f) => readFileSync(new URL('../web/src/' + f, import.meta.url), 'utf8');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('\nA dónde lleva cada aviso');
check(igual(destinoDeAviso('#hoy', 'suplementos', 'Te toca: Creatina'), { h: '#hoy', sel: '[data-widget~="suplementos"]' }), 'los suplementos, a su tarjeta de Hoy');
check(igual(destinoDeAviso('#hoy', 'protocolos'), { h: '#hoy', sel: '[data-widget~="protocolos"]' }), 'los protocolos, a la suya');
check(igual(destinoDeAviso('#hoy', 'habitos'), { h: '#hoy', sel: '.tu-dia li[data-id="habitos"]' }), 'tus hábitos, a su fila de «Tu día»');
check(igual(destinoDeAviso('#hoy', 'nutricion', 'Te toca: Avena con yogur'), { h: '#comidas', sel: 'li[data-widget^="toma-"]:has(.kd-ahora)' }), '«Te toca: …», a la comida de ahora en Comidas');
check(destinoDeAviso('#hoy', 'nutricion', 'Tu menú de mañana').h === '#hoy', 'otros avisos de nutrición, a donde digan');
check(igual(destinoDeAviso('#hoy', 'sesion_hoy'), { h: '#sesion', sel: null }), 'la sesión de hoy, a la sesión');
check(destinoDeAviso('#revisar', 'sesion_hecha').h === '#revisar/sesiones' && destinoDeAviso('#revisar', 'checkin_recibido').h === '#revisar/checkins', 'al coach: la sesión hecha y el check-in, a la bandeja con su filtro');
check(destinoDeAviso('#mensajes/0b5a3c2e-1111-2222-3333-444455556666', 'mensaje').h === '#mensajes/0b5a3c2e-1111-2222-3333-444455556666' && destinoDeAviso('#equipo', 'comunidad').h === '#equipo', 'lo demás, a la pantalla que diga el aviso');
check(destinoDeAviso(null, 'suplementos').h === '#hoy', 'sin enlace, a Hoy');

console.log('\nLo que hace la app');
const a = src('datos/avisos-app.js'), n = src('ui/nativo.js'), w = src('ui/widgets-app.js'), m = src('ui/atleta/MenuHoy.jsx');
check(/destinoDeAviso\(h, datos\.tipo, titulo\)/.test(a) && /const datos = a\?\.notification\?\.data \|\| \{\}/.test(a) && /const titulo = a\?\.notification\?\.title \|\| datos\.titulo/.test(a) && /new HashChangeEvent\('hashchange'\)/.test(a) && /m\.irASelector\(d\.sel\)/.test(a), 'al tocarlo: a su pantalla (también si ya se estaba en ella) y, en cuanto esté, a su tarjeta');
check(/import\('\.\.\/datos\/avisos-app\.js'\)\.then\(\(m\) => \{ if \(vivo\) m\.escucharAvisos\(\); \}\)/.test(n), 'se escucha siempre al entrar en la app (antes, solo con la marca de avisos de este iPhone)');
check(/export function irASelector\(sel\)/.test(w) && m.includes('data-widget={`toma-${x}`}') && m.includes('kd-ahora'), 'Comidas tiene cada comida marcada y la de ahora con su marca');

console.log(`\n${ok} correctas, ${mal} fallidas`);
if (mal) process.exit(1);
