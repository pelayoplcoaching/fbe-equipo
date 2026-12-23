#!/usr/bin/env node
// Cuánto se frena la última repetición en series emparejadas: misma persona, mismo ejercicio y misma carga, a distinto esfuerzo
// (las que en el manifiesto local llevan el mismo texto en «pareja»; ver preparar.mjs, vídeos propios).
// NO da ninguna cifra de RIR. Solo dice, de cada serie, la velocidad media de cada subida (en proporción a la más rápida de esa
// serie) y cuánto pierde la última frente a la primera y frente a la más rápida, y pone las dos series de cada pareja una junto
// a otra con el RPE que apuntó quien las hizo.
//   node validacion-camara/scripts/frenada.mjs [--resultado=seguidor] [--fuente=propios]   (antes: probar-seguidor.mjs)
import { join } from 'node:path';
import { RESULTADOS, leerManifiesto, leerJson, escribirJson, argumentos, r2 } from './lib/comun.mjs';
const arg = argumentos();
const filas = leerJson(join(RESULTADOS, `${arg.resultado || 'seguidor'}.json`))?.filas || [];
const series = [];
// (solo los vídeos propios, salvo que se diga otra fuente: en otros conjuntos «pareja» es la otra cámara de la misma serie)
for (const v of leerManifiesto({ filtro: arg.filtro }).filter((x) => x.pareja && x.fuente === (arg.fuente || 'propios'))) {
  // la trayectoria empezada donde se anotó el disco a ojo; si no hay, la que empezó el detector solo
  const f = filas.find((x) => x.id === v.id && x.modo === 'tocado' && !x.error) || filas.find((x) => x.id === v.id && x.modo === 'auto' && !x.error);
  const vm = f?.vm_nominal || [], mejor = Math.max(...vm), pierde = (a, b) => (vm.length >= 2 && b > 0 ? r2(100 * (1 - a / b)) : null);
  series.push({ pareja: v.pareja, id: v.id, ejercicio: v.ejercicio, kg: v.kg, rpe: v.rpe, reps_dichas: v.reps?.completas ?? null, reps_medidas: f ? f.reps : null,
    modo: f?.modo ?? null, seguido_pct: f?.seguido_pct ?? null, sigue_encima: f?.sigue_encima ?? null,
    velocidad_relativa: vm.map((x) => r2(x / mejor)), ultima_frente_a_la_primera_pct: pierde(vm.at(-1), vm[0]), ultima_frente_a_la_mas_rapida_pct: pierde(vm.at(-1), mejor),
    fiable: !!f && f.perdida_en == null && f.sigue_encima !== false && (v.reps?.completas == null || f.reps === v.reps.completas),
    motivo: !f ? 'sin trayectoria (falta anotar dónde está el disco, o el seguidor no pudo empezar)' : f.perdida_en != null ? `el seguidor perdió la barra en ${f.perdida_en} s` : f.sigue_encima === false ? 'el seguidor acabó fuera del disco' : v.reps?.completas != null && f.reps !== v.reps.completas ? `mide ${f.reps} repeticiones y son ${v.reps.completas}` : null });
}
const parejas = Object.entries(Object.groupBy(series, (s) => s.pareja)).map(([pareja, l]) => {
  const orden = [...l].sort((a, b) => (a.rpe ?? 0) - (b.rpe ?? 0)), facil = orden[0], dura = orden.at(-1), vale = l.length >= 2 && l.every((s) => s.fiable) && facil.rpe != null && dura.rpe != null && dura.rpe > facil.rpe;
  return { pareja, series: orden, comparable: vale, motivo: vale ? null : l.length < 2 ? 'solo hay una serie' : l.some((s) => !s.fiable) ? 'alguna serie no se ha medido bien' : 'falta el RPE o es el mismo',
    frenada_de_la_ultima_pct: vale ? { serie_facil: facil.ultima_frente_a_la_mas_rapida_pct, serie_dura: dura.ultima_frente_a_la_mas_rapida_pct, diferencia: r2(dura.ultima_frente_a_la_mas_rapida_pct - facil.ultima_frente_a_la_mas_rapida_pct) } : null };
});
escribirJson(join(RESULTADOS, 'frenada.json'), { hecho: new Date().toISOString(), nota: 'Velocidades en proporción a la más rápida de cada serie. Ninguna cifra de RIR.', parejas });
if (!parejas.length) console.log('No hay series emparejadas en el manifiesto local (columna «pareja» de local/originales/propios/etiquetas.csv).');
for (const p of parejas) {
  console.log(`\n${p.pareja}${p.comparable ? '' : `  ·  NO comparable: ${p.motivo}`}`);
  for (const s of p.series) console.log(`  ${s.id.padEnd(30)} RPE ${String(s.rpe ?? '—').padEnd(4)} ${String(s.kg ?? '—')} kg · reps ${s.reps_medidas ?? '—'}/${s.reps_dichas ?? '—'} · velocidades ${s.velocidad_relativa.join(' ') || '—'} · la última pierde ${s.ultima_frente_a_la_mas_rapida_pct ?? '—'} % frente a la más rápida y ${s.ultima_frente_a_la_primera_pct ?? '—'} % frente a la primera${s.motivo ? ` · ${s.motivo}` : ''}`);
  if (p.comparable) console.log(`  → la última repetición se frena un ${p.frenada_de_la_ultima_pct.serie_facil} % en la serie fácil y un ${p.frenada_de_la_ultima_pct.serie_dura} % en la dura (${p.frenada_de_la_ultima_pct.diferencia} puntos más)`);
}
