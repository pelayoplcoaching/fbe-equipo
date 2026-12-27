// La política de privacidad de la app en una página pública (dist/privacidad.html, para la ficha del App Store): el mismo
// texto que se acepta en la app (legal.js), con el correo público en vez del personal. Uso: npm run build && node test/privacidad-publica.test.mjs
import { readFileSync } from 'node:fs';
import { PRIVACIDAD, VERSION_LEGAL } from '../web/src/legal.js';
import { paginaPrivacidad, paginaBorrarCuenta, BORRAR_CUENTA, CORREO_PUBLICO } from '../scripts/privacidad-publica.mjs';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };
const html = paginaPrivacidad();
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
check(PRIVACIDAD.every(([t]) => html.includes(`<h2>${esc(t)}</h2>`)) && html.includes(esc(VERSION_LEGAL)), `las ${PRIVACIDAD.length} secciones de la política de la app, con su versión`);
check(!/gmail/i.test(JSON.stringify(PRIVACIDAD)) && PRIVACIDAD[0][1].includes(CORREO_PUBLICO), 'dentro de la app, también el correo público');
check(!/gmail/i.test(html) && html.includes(`mailto:${CORREO_PUBLICO}`), 'con el correo público de contacto (el personal no sale)');
check(PRIVACIDAD.every(([, texto]) => texto.split(/\n+/).map((p) => p.trim()).filter(Boolean).every((p) => html.includes(esc(p).slice(0, 60)))), 'y el resto del texto, igual que en la app');
let enDist = null; try { enDist = readFileSync(new URL('../dist/privacidad.html', import.meta.url), 'utf8'); } catch { /* sin compilar */ }
check(enDist === null || enDist === html, 'la compilación la deja en dist/privacidad.html');
// (Google Play) Borrar la cuenta sin la app
const borrar = paginaBorrarCuenta();
check(['Desde la app', 'Sin la app', 'Qué se borra', 'Qué se queda'].every((t) => borrar.includes(`<h2>${t}</h2>`)) && borrar.includes(`mailto:${CORREO_PUBLICO}`) && !/gmail/i.test(borrar)
  && borrar.includes('Perfil → Cuenta → «Borrar mi cuenta»') && borrar.includes('hasta 7 días') && borrar.includes('href="privacidad.html"') && BORRAR_CUENTA.length === 4,
  '(Google Play) la página para borrar la cuenta sin la app: los pasos, qué se borra y qué se queda, con el correo público');
let borrarDist = null; try { borrarDist = readFileSync(new URL('../dist/borrar-cuenta.html', import.meta.url), 'utf8'); } catch { /* sin compilar */ }
check(enDist === null || borrarDist === borrar, 'la compilación la deja en dist/borrar-cuenta.html');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
