// (21/12/2026) «El bloque, resumido» (logica/bloque-resumido.js), para el coach
import { lineasBloque, loContado, textoDelBloque, textoCopiar, INSTRUCCIONES_BLOQUE } from '../web/src/logica/bloque-resumido.js';
import { leerResumen } from '../web/src/logica/ia-coach.js';
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const R = {
  bloque: { id: 1, nombre: 'Fuerza', numero: 2 }, inicio: '2026-11-02', fin: '2026-12-13', sesiones: { hechas: 20, total: 24 },
  cumplimiento: { sesiones: { hechas: 20, total: 24, pct: 83 }, series: { pct: 88 }, esfuerzo: { conEsfuerzo: 120, pctEncima: 25, pctDebajo: 10 } },
  principales: [{ nombre: 'Sentadilla', cambio: 6.2 }, { nombre: 'Press banca', cambio: 3 }, { nombre: 'Remo', cambio: 0.4 }, { nombre: 'Peso muerto', cambio: -2.5 }],
  records: [{}, {}, {}], peso: { inicio: 78.2, fin: 77.1, cambio: -1.1 },
};
const E = [
  { tipo: 'mensaje', texto: 'Me molesta la rodilla al bajar', en: '2026-11-10T10:00:00' }, { tipo: 'sesion', texto: 'Otra vez la rodilla, dolor al final', en: '2026-11-17' },
  { tipo: 'checkin', texto: 'He dormido fatal esta semana', en: '2026-11-22' }, { tipo: 'mensaje', texto: 'Me voy a Roma el jueves', en: '2026-12-01T09:00:00' },
  { tipo: 'molestia', texto: 'al levantar el brazo', zona: 'Hombro', en: '2026-11-16' }, { tipo: 'mensaje', texto: 'ok', en: '2026-12-02T09:00:00' },
];
let l = lineasBloque(R, E);
check(l.length === 5 && l.map((x) => x.k).join() === 'hecho,fuerza,esfuerzo,contado,mas', 'cinco líneas, en su orden');
check(l[0].t === 'Ha hecho 20 de 24 sesiones (83 %) y el 88 % de las series.', l[0].t);
{ const h = lineasBloque({ sesiones: { hechas: 7, total: 19 }, cumplimiento: { sesiones: { hechas: 7, total: 12, pct: 58 } }, principales: [], records: [], peso: null }, [])[0].t; check(h === 'Ha hecho 7 de las 12 sesiones que tocaban hasta hoy (58 %).', `a medias: ${h}`); }
check(l[1].t === 'Fuerza estimada: sube en Sentadilla (+6,2 %) y Press banca (+3 %); sigue igual en Remo; baja en Peso muerto (−2,5 %).', l[1].t);
check(l[2].t === 'Esfuerzo: el 65 % de las series, como estaba pautado; el 25 %, por encima, y el 10 %, más suave.', l[2].t);
check(l[3].t === 'Ha contado dolor o molestias en rodilla (2 veces) y hombro (una vez), que duerme mal (una vez) y un viaje (una vez).', l[3].t);
check(l[4].t === '3 récords; peso, de 78,2 kg a 77,1 kg (−1,1 kg).', l[4].t);
check(loContado(E).dolor.get('rodilla') === 2, 'cuenta una vez por mensaje');
l = lineasBloque({ sesiones: { hechas: 0, total: 0 }, cumplimiento: {}, principales: [], records: [], peso: null }, []);
check(l.length === 1 && l[0].t === 'No ha escrito nada en este bloque.', 'un bloque vacío no inventa nada');
check(lineasBloque(R, null).length === 4, 'si no se ha podido leer lo escrito, no dice que no ha escrito nada');
check(lineasBloque({ ...R, cumplimiento: { ...R.cumplimiento, esfuerzo: { conEsfuerzo: 4, pctEncima: 50 } } }, E).every((x) => x.k !== 'esfuerzo'), 'con cuatro series con RPE no saca porcentajes');
const t = textoDelBloque(E);
check(t.split('\n').length === 5 && t.startsWith('Mensaje, 10 nov') && t.endsWith('«Me voy a Roma el jueves»') && textoDelBloque([E[0]]) === null, 'lo escrito, en orden, para el modelo (sin los «ok»); con uno solo no hace falta resumir');
check(textoDelBloque(Array.from({ length: 200 }, (_, i) => ({ tipo: 'mensaje', texto: `mensaje largo número ${i} `.repeat(9), en: `2026-11-${String(1 + (i % 28)).padStart(2, '0')}` }))).length <= 6100, 'y cabe en el modelo');
check(leerResumen('resumen: Le duele la rodilla desde noviembre\nresumen: Ha bajado 12 kg', t).resumen.length === 1 && /no des consejos/.test(INSTRUCCIONES_BLOQUE), 'una frase con una cifra que no ha escrito, fuera');
check(/^Bloque 2 \(2 nov a 13 dic\)\n- Ha hecho/.test(textoCopiar('Bloque 2', R, lineasBloque(R, E))), 'para copiarlo');
// en la demo, solo lo de ese atleta
const b = crearBackendMemoria({ semilla: semillaDemo, persistir: false });
await b.iniciar?.();
await b.auth.entrar('pelayo@fbe.demo', 'demo');
const api = crearApi(b);
const ats = await b.select('atletas', {}).catch(() => []);
if (ats.length) {
  await api.pantallaCoach?.().catch?.(() => {});
  const todo = await api.loEscrito?.({ desde: '2020-01-01', hasta: '2030-01-01' }).catch((e) => e);
  if (Array.isArray(todo)) {
    const ana = ats.find((a) => /^Ana/.test(a.nombre));
    const suyo = await api.loEscrito({ desde: '2020-01-01', hasta: '2030-01-01', atletaId: ana.id });
    check(suyo.length > 0 && suyo.length < todo.length && suyo.every((x) => x.atleta_id === ana.id), `de un atleta, solo lo suyo (${suyo.length} de ${todo.length})`);
  } else console.log('  (loEscrito no está en este api:', String(todo).slice(0, 80), ')');
}
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
