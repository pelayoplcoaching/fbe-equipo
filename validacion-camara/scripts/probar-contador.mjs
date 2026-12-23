#!/usr/bin/env node
// Punto 13: el contador de repeticiones de la app (web/src/logica/contar-vivo.js, sin tocar) con los puntos del cuerpo de
// vídeos reales, tal como le llegarían mientras se graba: un fotograma cada 0,1 s, en orden, sin ver el futuro.
// La referencia NO sale de este algoritmo: son las etiquetas de cada conjunto de datos (o una anotación visual, marcada).
//
// Por cada vídeo se mira:
//   · lo que marca en pantalla al acabar la serie y al acabar el vídeo (poner), y lo que da al parar (acabar);
//   · lo que cuenta antes de que empiece la serie (colocarse) y después de que acabe (soltar, recolocarse);
//   · con el ejercicio dicho (como en la app) y sin decirlo; y con la mitad de fotogramas (un móvil lento: 5 por segundo).
//
//   node validacion-camara/scripts/probar-contador.mjs [--filtro=<regex>]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BANCO, LOGICA, RESULTADOS, asegurar, leerManifiesto, leerJson, leerPose, escribirJson, aCsv, argumentos, esNum, r2, media, mediana, pct } from './lib/comun.mjs';

const { crearContador } = await import(pathToFileURL(join(LOGICA, 'contar-vivo.js')));
const { reglaDe, vistaDe } = await import(pathToFileURL(join(LOGICA, 'tecnica-auto.js')));
const arg = argumentos();
const anotado = Object.fromEntries((leerJson(join(BANCO, 'manifiesto.json'))?.videos || []).map((v) => [v.id, v]));

// Una pasada del contador: lo que va marcando y lo que da al parar
// --ajustes=esperarSerie,finCompleto…: los ajustes del contador que se encienden en TODAS las pasadas (para medir cada corrección
// contra lo de antes: la misma orden con --base=<revisión> da el «antes»). El resultado va a contador-<ajustes>.json.
const AJUSTES = Object.fromEntries(String(arg.ajustes || '').split(',').filter(Boolean).map((k) => [k, true]));
const NOMBRE = arg.ajustes ? `contador-${String(arg.ajustes).replace(/[^\w,-]+/g, '').replace(/,/g, '+')}` : 'contador';
function pasar(fotos, ejercicio, dur, { cada = 1, experimental = false } = {}) {
  const c = crearContador({ ejercicio, experimental, ...AJUSTES });
  const traza = [];                       // [t, n] cada vez que cambia lo que marca
  let n = 0, baja = 0;
  fotos.forEach((f, i) => { if (i % cada) return; const r = c.poner(f.t, f.kp); if (r.n !== n) { if (r.n < n) baja++; n = r.n; traza.push([f.t, n]); } });
  return { traza, vivo: n, bajadas: baja, fin: c.acabar(dur) };
}
const marcabaEn = (traza, t) => { let n = 0; for (const [tt, x] of traza) { if (tt <= t) n = x; else break; } return n; };

const filas = [];
for (const v of leerManifiesto({ filtro: arg.filtro })) {
  const pose = leerPose(v.id, 'vivo'); if (!pose) continue;
  const a = anotado[v.id] || {};
  const verdad = a.reps_completas ?? v.reps?.completas; if (!esNum(verdad)) continue;
  const fotos = pose.fotos, dur = v.dur;
  const ini = v.serie?.ini ?? 0, fin = v.serie?.fin ?? dur;
  const regla = reglaDe(v.ejercicio_app);
  const app = pasar(fotos, v.ejercicio_app, dur), sin = pasar(fotos, null, dur), lento = pasar(fotos, v.ejercicio_app, dur, { cada: 2 });
  // el modo experimental (apagado en la app) y, para saber cuánto del error viene de colocarse y de soltar, solo lo de la serie
  const exp = pasar(fotos, v.ejercicio_app, dur, { experimental: true });
  const solo = pasar(fotos.filter((f) => f.t >= ini - 0.5 && f.t <= fin + 0.5), v.ejercicio_app, dur);
  // dónde caen las repeticiones que da al parar: dentro de la serie o fuera (antes: colocarse; después: soltar)
  const reps = app.fin.reps, M = 0.6;
  const antes = reps.filter((r) => r[2] < ini - M).length, despues = reps.filter((r) => r[1] > fin + M).length;
  // con el momento de cada repetición (MM-CleanJerk): cuántas cuenta en cada levantamiento
  let porLev = null;
  if (v.levantamientos?.length) porLev = v.levantamientos.map((l) => reps.filter((r) => r[2] >= (l.first_pull ?? l.setup) - 0.3 && r[1] <= (l.descend ?? l.overhead_hold) + 0.3).length);
  const vista = vistaDe(fotos.filter((f) => f.kp), pose.w, pose.h);
  filas.push({
    id: v.id, fuente: v.fuente, ejercicio: v.ejercicio, atleta: v.atleta, kg: v.kg, vista_anotada: a.vista ?? v.vista ?? null, vista_app: vista.vista, separacion: vista.separacion,
    regla: regla.clave, punto: regla.punto, fotogramas: fotos.length, con_persona_pct: pct(fotos.filter((f) => f.kp).length, fotos.length),
    verdad, cuenta_al_parar: app.fin.n, error: app.fin.n - verdad,
    marcaba_al_empezar: marcabaEn(app.traza, ini), marcaba_al_acabar_serie: marcabaEn(app.traza, fin + 0.3), marcaba_al_final: app.vivo, bajadas_en_pantalla: app.bajadas,
    antes_de_la_serie: antes, despues_de_la_serie: despues, dentro: reps.length - antes - despues,
    sin_ejercicio: sin.fin.n, error_sin_ejercicio: sin.fin.n - verdad, a_5_por_segundo: lento.fin.n, error_a_5: lento.fin.n - verdad,
    experimental: exp.fin.n, error_experimental: exp.fin.n - verdad, experimental_al_acabar_serie: marcabaEn(exp.traza, fin + 0.3),
    solo_la_serie: solo.fin.n, error_solo_la_serie: solo.fin.n - verdad,
    grupo: /^mmfit-w1[67]$/.test(v.atleta || '') ? 'ajuste' : 'validación',
    por_levantamiento: porLev, recorte: app.fin.recorte, reps: reps,
  });
}

// ---------------------------------------------------------------- resumen
function resumen(l, campo = 'error') {
  const e = l.map((f) => f[campo]).filter(esNum);
  if (!e.length) return null;
  return { series: e.length, exactas: e.filter((x) => x === 0).length, exactas_pct: pct(e.filter((x) => x === 0).length, e.length), dentro_de_1_pct: pct(e.filter((x) => Math.abs(x) <= 1).length, e.length),
    error_abs_medio: r2(media(e.map(Math.abs))), sesgo: r2(media(e)), error_mediano: mediana(e), de_mas: e.filter((x) => x > 0).length, de_menos: e.filter((x) => x < 0).length, peor: e.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0) };
}
const grupos = (l, clave) => { const g = {}; for (const f of l) (g[clave(f)] ||= []).push(f); return g; };
const porEjercicio = Object.fromEntries(Object.entries(grupos(filas, (f) => `${f.fuente} · ${f.ejercicio}`)).map(([k, l]) => [k, {
  ...resumen(l), sin_decir_el_ejercicio: resumen(l, 'error_sin_ejercicio'), a_5_por_segundo: resumen(l, 'error_a_5'),
  experimental: resumen(l, 'error_experimental'), experimental_validacion: resumen(l.filter((f) => f.grupo === 'validación'), 'error_experimental'),
  ahora_validacion: resumen(l.filter((f) => f.grupo === 'validación')), solo_la_serie: resumen(l, 'error_solo_la_serie'),
  cuenta_antes_de_empezar: l.filter((f) => f.antes_de_la_serie > 0).length, cuenta_despues_de_acabar: l.filter((f) => f.despues_de_la_serie > 0).length,
  ya_marcaba_al_empezar: l.filter((f) => f.marcaba_al_empezar > 0).length,
  en_pantalla_al_acabar_la_serie: resumen(l.map((f) => ({ error: f.marcaba_al_acabar_serie - f.verdad }))),
  punto_seguido: [...new Set(l.map((f) => f.punto || 'el de más recorrido'))].join(', '),
}]));
const porVista = Object.fromEntries(Object.entries(grupos(filas, (f) => `${f.fuente} · ${f.ejercicio} · vista ${f.vista_anotada || `(app: ${f.vista_app})`}`)).map(([k, l]) => [k, resumen(l)]));
const porAtleta = Object.fromEntries(Object.entries(grupos(filas, (f) => f.atleta)).map(([k, l]) => [k, resumen(l)]));
const total = { todos: resumen(filas), sin_decir_el_ejercicio: resumen(filas, 'error_sin_ejercicio'), a_5_por_segundo: resumen(filas, 'error_a_5') };
const salida = { hecho: new Date().toISOString(), videos: filas.length, total, porEjercicio, porVista, porAtleta, filas };
asegurar(RESULTADOS);
escribirJson(join(RESULTADOS, `${NOMBRE}.json`), salida);
writeFileSync(join(RESULTADOS, `${NOMBRE}.csv`), aCsv(filas.map(({ reps, recorte, ...f }) => f), Object.keys(filas[0] || { id: 1 }).filter((k) => !['reps', 'recorte'].includes(k))));

console.log(`\nContador de repeticiones · ${filas.length} series con referencia independiente\n`);
const linea = (k, r) => r && console.log(`${k.padEnd(62)} ${String(r.series).padStart(3)} series · exactas ${String(r.exactas_pct).padStart(5)} % · ±1: ${String(r.dentro_de_1_pct).padStart(5)} % · error medio ${String(r.error_abs_medio).padStart(5)} · sesgo ${String(r.sesgo).padStart(6)} · peor ${r.peor}`);
linea('TODO', total.todos);
for (const [k, r] of Object.entries(porEjercicio)) linea(k, r);
console.log('\nPor vista:'); for (const [k, r] of Object.entries(porVista)) linea(k, r);
console.log('\nSolo con lo grabado durante la serie (sin colocarse ni soltar: cuánto del error viene de ahí):');
for (const [k, r] of Object.entries(porEjercicio)) linea(k, r.solo_la_serie);
console.log('\nModo experimental (apagado en la app). Entre paréntesis, solo las personas que no se miraron al ajustarlo:');
for (const [k, r] of Object.entries(porEjercicio)) { if (!r.experimental) continue; const v = r.experimental_validacion, a = r.ahora_validacion; linea(k, r.experimental); if (v && a && v.series < r.series) console.log(`${''.padEnd(62)} (validación, ${v.series} series: exactas ${a.exactas_pct} % → ${v.exactas_pct} %, error medio ${a.error_abs_medio} → ${v.error_abs_medio})`); }
console.log(`\n→ ${join(RESULTADOS, `${NOMBRE}.json`)}`);
