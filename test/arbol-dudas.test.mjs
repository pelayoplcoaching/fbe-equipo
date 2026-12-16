// (4/12/2026, capítulo de sobrecarga progresiva) «Antes de llamarlo atasco, mirar el esfuerzo»: los ejercicios con dudas
// sobre su esfuerzo esperan a su serie de referencia en vez de entrar en el árbol.
import { readFileSync } from 'node:fs';
import { dudasDeEsfuerzo } from '../web/src/datos/api-referencia.js';
import { pasoArbol, esperaVencida, claveEspera, seSalta } from '../web/src/logica/arbol.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

const curl = { id: 'curl', nombre: 'Curl con mancuernas', tipo: ['aislamiento'] }, prensa = { id: 'prensa', nombre: 'Prensa de piernas', tipo: ['multiarticular'] }, banca = { id: 'banca', nombre: 'Press banca', tipo: ['basico'] };
// tres semanas; en cada una, una sesión con los tres ejercicios; series(k) → las de la semana k (1 = la más antigua)
const bloque = (series) => {
  const d = { semanas: [], sesiones: {}, pautas: {}, series: {} };
  for (let k = 1; k <= 3; k++) {
    d.semanas.push({ id: `w${k}`, numero: k });
    d.sesiones[`w${k}`] = [{ id: `s${k}` }];
    d.pautas[`s${k}`] = [curl, prensa, banca].map((e) => ({ id: `${e.id}${k}`, ejercicio_id: e.id, ejercicio: e }));
    for (const e of [curl, prensa, banca]) d.series[`${e.id}${k}`] = series(k, e.id);
  }
  return d;
};
const calcadas = () => [1, 2, 3].map((n) => ({ numero: n, kg: 10, reps: 12, rpe: 8 }));
const normales = (k) => [1, 2, 3].map((n) => ({ numero: n, kg: 40 + k, reps: 10 - n, rpe: 7 + n }));
const base = (refs = []) => ({ select: async (tabla) => (tabla === 'series_referencia' ? refs : []) });
const hoy = new Date().toISOString().slice(0, 10);

console.log('Los ejercicios con dudas');
{
  const d = bloque((k, id) => (id === 'curl' ? calcadas() : normales(k)));
  check((await dudasDeEsfuerzo(base(), 'a', d, { id: 'w3' })).join() === 'curl', 'series calcadas dos semanas seguidas en el curl: ese ejercicio espera a su referencia');
  check((await dudasDeEsfuerzo(base([{ id: 1, atleta_id: 'a', ejercicio_id: 'curl', fecha: hoy, dicho: 2, real: 2, origen: 'app' }]), 'a', d, { id: 'w3' })).length === 0, 'con una referencia que vale en ese ejercicio, ya no hay dudas');
  const todo = bloque((k, id) => (id === 'banca' ? calcadas() : normales(k)));
  check((await dudasDeEsfuerzo(base(), 'a', todo, { id: 'w3' })).length === 0, 'en un básico no se hacen series de referencia: no espera, el árbol sigue');
  const corto = [{ id: 2, atleta_id: 'a', ejercicio_id: 'prensa', fecha: hoy, dicho: 2, real: 5, origen: 'app' }];
  check((await dudasDeEsfuerzo(base(corto), 'a', bloque((k) => normales(k)), { id: 'w3' })).join() === 'curl', 'si su calibración dice que se queda corto: los demás ejercicios que valen para una, hasta que la hagan');
  check((await dudasDeEsfuerzo(base(), 'a', bloque((k) => normales(k)), { id: 'w3' })).length === 0, 'una semana normal, sin dudas');
  // (el bloque que lee el motor no trae la ficha de cada ejercicio: se pide a la base)
  const sinFicha = bloque((k, id) => (id === 'curl' ? calcadas() : normales(k)));
  for (const ps of Object.values(sinFicha.pautas)) for (const p of ps) delete p.ejercicio;
  const conBiblioteca = { select: async (tabla) => (tabla === 'ejercicios' ? [curl, prensa, banca] : []) };
  check((await dudasDeEsfuerzo(conBiblioteca, 'a', sinFicha, { id: 'w3' })).join() === 'curl', 'también cuando el bloque no trae la ficha de sus ejercicios');
  const sin122 = { select: async () => { const e = new Error('no existe'); e.code = '42P01'; throw e; } };
  check((await dudasDeEsfuerzo(sin122, 'a', d, { id: 'w3' })).length === 0 && (await dudasDeEsfuerzo(base(), 'a', null, null)).length === 0, 'sin la migración 122 o sin bloque, nada');
}

console.log('Lo que hace el árbol');
check(pasoArbol({ estado: null, hoy: '2026-12-07', atascado: true, dudas: true }).accion === 'referencia' && pasoArbol({ estado: null, hoy: '2026-12-07', atascado: true, dudas: false, ctx: { series: 3 } }).peldano >= 1,
  'con dudas no empieza la escalera (le toca una serie de referencia); sin ellas, el primer peldaño');
// (16/12/2026, Pelayo, 13:05) espera su serie de referencia como mucho dos semanas; la frase, solo la primera
{
  const s1 = pasoArbol({ estado: null, hoy: '2026-12-07', atascado: true, dudas: true, ctx: { series: 3 } });
  check(s1.accion === 'referencia' && s1.nuevo === true && s1.espera === '2026-12-07', 'la primera semana: la serie de referencia, como paso nuevo, y empieza la espera');
  const s1b = pasoArbol({ estado: null, hoy: '2026-12-07', atascado: true, dudas: true, espera: '2026-12-07', ctx: { series: 3 } });
  check(s1b.accion === 'referencia' && s1b.nuevo === true && s1b.espera === '2026-12-07', 'calculada otra vez esa misma semana, sale igual');
  const s2 = pasoArbol({ estado: null, hoy: '2026-12-14', atascado: true, dudas: true, espera: '2026-12-07', ctx: { series: 3 } });
  check(s2.accion === 'referencia' && s2.nuevo === false && s2.espera === '2026-12-07', 'la segunda semana sigue esperando, sin repetir la frase (no es paso nuevo)');
  const s3 = pasoArbol({ estado: null, hoy: '2026-12-21', atascado: true, dudas: true, espera: '2026-12-07', ctx: { series: 3 } });
  check(s3.accion === 'lento' && s3.nuevo === true && s3.peldano === 1 && s3.espera === null, 'a las dos semanas sin hacerla, la escalera sigue como si no hubiera dudas (y la espera se quita)');
  const s4 = pasoArbol({ estado: null, hoy: '2026-12-14', atascado: false, dudas: true, espera: '2026-12-07' });
  check(s4.accion === null && s4.espera === null, 'si deja de estar atascado, la espera se quita');
  const s5 = pasoArbol({ estado: null, hoy: '2026-12-14', atascado: true, dudas: false, espera: '2026-12-07', ctx: { series: 3 } });
  check(s5.peldano === 1 && s5.espera === null, 'si hace la serie de referencia (ya sin dudas), la escalera, y la espera se quita');
  check(esperaVencida('2026-12-07', '2026-12-21') && !esperaVencida('2026-12-07', '2026-12-14') && !esperaVencida(null, '2026-12-21'), 'dos semanas exactas, de lunes a lunes');
  check(claveEspera('x1') === 'espera_ref:x1' && /^[a-z_]{2,24}:[A-Za-z0-9_-]{1,64}$/.test(claveEspera('6f1c2d3e-aaaa-bbbb-cccc-1234567890ab')), 'se guarda aparte del atasco, con una clave que cabe en la tabla del árbol');
}
// (16/12/2026) con demasiadas series al límite esa semana, la escalera se salta «una serie más» (y la técnica que aprieta más)
check(seSalta(2, { series: 3, limite: true }) === 'limite' && seSalta(2, { tecnica: 'parciales', limite: true }) === 'limite' && seSalta(2, { series: 3 }) === null && seSalta(1, { limite: true }) === null && seSalta(3, { limite: true }) === null,
  'con el límite de la semana, el peldaño de la serie de más se salta; bajar despacio y la bajada, no');
{
  const api = readFileSync(new URL('../web/src/datos/api-esencial.js', import.meta.url), 'utf8');
  check(api.includes("dudas: on('referencia') && d ? await import('./api-referencia.js').then((m) => m.dudasDeEsfuerzo(b, atletaId, d, base)).catch(() => []) : [],"), 'solo con «La serie de referencia» encendida en el panel (apagada, el árbol va como siempre)');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
