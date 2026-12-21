// (iPhone 1.0.9, 20/12/2026) «Tu equipo hoy» y los ánimos en el reloj: la pieza de los widgets (logica/widgets.js, piezaEquipo),
// lo que la lee en la app (ui/atleta/PiezaEquipo.jsx, leerEquipo, con la demo) y el enlace del widget a Equipo.
// Uso: node test/iphone-109.test.mjs
import * as W from '../web/src/logica/widgets.js';
import { pantallaDeEnlace } from '../web/src/ui/widgets-app.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { fechaMadrid } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, t) => { if (c) { ok++; console.log(`  ✓ ${t}`); } else { fallos++; console.log(`  ✗ ${t}`); } };

console.log('La pieza «Tu equipo hoy»');
check(W.piezaEquipo({}) === null && W.piezaEquipo({ entrenan: [], animos: [], reto: { titulo: 'Sin meta', objetivo: 0 } }) === null, 'sin nada que enseñar, nada');
const p = W.piezaEquipo({
  entrenan: [{ nombre: 'Carlos V.', hora: '19:00:00' }, { nombre: 'Lucía F.' }, { nombre: 'Bea R.', hora: '07:30' }, { nombre: 'Dani S.' }, { nombre: 'Eva M.' }],
  reto: { titulo: 'Diciembre sin fallar', objetivo: 60, valor: 45.4, medida: 'sesiones', equipo: true },
  animos: ['Ana L.', 'Rubén M.', 'Iván P.', 'Marta G.'],
});
check(p.hoy.length === 4 && p.nHoy === 5 && p.hoy[0].n === 'Carlos V.' && p.hoy[0].h === '19:00' && !('h' in p.hoy[1]), 'quién entrena hoy: hasta cuatro nombres, cuántos son y la hora (si la dijo)');
check(p.reto.t === 'Diciembre sin fallar' && p.reto.v === 45 && p.reto.m === 60 && p.reto.u === 'sesiones' && p.reto.eq === true, 'el reto del equipo: título, lo que lleva, la meta y la unidad');
check(W.piezaEquipo({ reto: { titulo: 'Cardio', objetivo: 600, valor: 120, medida: 'cardio' } }).reto.u === 'min' && !('eq' in W.piezaEquipo({ reto: { titulo: 'X', objetivo: 3, valor: 1 } }).reto), 'el cardio, en minutos; el reto de cada uno, sin la marca de equipo');
check(p.animos.length === 3 && p.nAnimos === 4, 'quién te ha animado: hasta tres nombres y cuántos');
check(!/kg|peso|kcal/i.test(JSON.stringify(p)), 'nada de kilos ni de salud');
const d = W.datosWidgets({ equipo: p }, { fecha: '2026-12-21' });
check(d.equipo === p && d.fecha === '2026-12-21', 'va en el JSON de los widgets (y del reloj)');
check(pantallaDeEnlace('fbeequipo://equipo') === '#equipo', 'el widget abre Equipo');

console.log('Lo que la lee en la app (la demo)');
const b = crearBackendMemoria({ semilla: () => semillaDemo(), persistir: false });
const api = crearApi(b);
const { leerEquipo } = await import('../web/src/datos/equipo-widget.js');
{
  await b.auth.entrar('ruben@fbe.demo', 'demo');
  const x = await leerEquipo(api, fechaMadrid());
  check(x && x.entrenan.some((e) => e.nombre === 'Carlos V.' && e.hora === '19:00') && !x.entrenan.some((e) => e.nombre === 'Rubén M.'), 'Rubén: Carlos entrena hoy a las 19:00 (él no sale)');
  check(Array.isArray(x.animos) && (x.reto === null || (x.reto.titulo && Number(x.reto.objetivo) > 0)), 'el reto en marcha (si hay) y los ánimos de la semana');
  await b.auth.entrar('ana@fbe.demo', 'demo');
  check((await leerEquipo(api, fechaMadrid())) === null, 'quien no está en la comunidad: nada');
}

console.log('Lo nativo (sin compilar aquí: se comprueba que está todo enlazado)');
{
  const { readFileSync } = await import('node:fs');
  const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
  const pbx = leer('nativa/ios/App/App.xcodeproj/project.pbxproj');
  const ew = leer('nativa/ios/App/FBEWidgets/EquipoWidget.swift');
  check((pbx.match(/EquipoWidget\.swift in Sources/g) || []).length === 2 && (pbx.match(/path = EquipoWidget\.swift;/g) || []).length === 1, 'el widget «Tu equipo hoy» está en el proyecto y lo compilan los widgets');
  check(leer('nativa/ios/App/FBEWidgets/FBEWidgets.swift').includes('EquipoWidget()') && ew.includes('let kind = "fbe.equipo"') && ew.includes('.widgetURL(Enlace.url("equipo"))'), 'va en el paquete de widgets y abre Equipo');
  check(ew.includes('.systemSmall') && ew.includes('.systemMedium') && ew.includes('.accessoryRectangular') && ew.includes('.accessoryInline'), 'pequeño, mediano y en la pantalla bloqueada');
  check(!/\bkg\b|peso|kcal/i.test(ew) && !/kg|peso/i.test(leer('nativa/ios/App/FBEReloj/RelojVistas.swift').split('struct EquipoReloj')[1].split('\n}\n')[0]), 'ni kilos ni salud en el widget ni en el reloj');
  const wd = leer('nativa/ios/App/Compartido/WidgetsDatos.swift');
  check(wd.includes('var equipo: Equipo? = nil') && /struct Equipo: Codable/.test(wd), 'los datos del equipo, en el JSON compartido (opcionales: un JSON viejo se sigue leyendo)');
  check(leer('nativa/ios/App/FBEReloj/RelojVistas.swift').includes('if d?.fecha == FechaMadrid.dia(), let q = d?.equipo { EquipoReloj(q: q) }'), 'el reloj enseña los ánimos y quién entrena, solo con lo de hoy');
  const ar = leer('nativa/ios/App/App/AvisosRouter.swift');
  const ap = leer('supabase/functions/enviar-notificaciones/apns.js');
  check(ar.includes('UNNotificationCategory(identifier: "fbe-animar"') && ap.includes("'fbe-animar'"), 'el botón «💪 Mandar ánimo»: misma categoría en el aviso y en el iPhone');
  check(ar.includes('host.hasSuffix(".supabase.co")') && ar.includes('url.path == "/functions/v1/animar-aviso"') && ar.includes('url.scheme == "https"'), 'el iPhone solo manda el vale a la función del proyecto');
  check(ar.includes('beginBackgroundTask(withName: "fbe-animar")') && ar.includes('fbe-animar-fallo'), 'con tiempo de fondo y, si falla, un aviso para hacerlo desde la app');
  check(ar.indexOf('if accion == Self.animar') > 0 && ar.indexOf('if accion == Self.animar') < ar.indexOf('if let c = capacitor {'), 'el 💪 no abre la app ni pasa por la web');
  for (const f of ['App/AvisosRouter.swift', 'FBEWidgets/EquipoWidget.swift', 'FBEReloj/RelojVistas.swift', 'Compartido/WidgetsDatos.swift', 'FBEWidgets/Proveedor.swift']) {
    const t = leer(`nativa/ios/App/${f}`).replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/[^\n]*/g, '');
    const cuenta = (c) => t.split(c).length - 1;
    check(cuenta('{') === cuenta('}') && cuenta('(') === cuenta(')'), `${f}: llaves y paréntesis cerrados`);
  }
}

console.log(`\n${ok} correctas, ${fallos} fallos`);
if (fallos) process.exit(1);
