// (4/12/2026, capítulo de volumen, FBE Equipo, punto 16) «Especializar un músculo»: el plan, sus estados y sus frases
// (aprobadas el 3/12/2026), y cómo se guarda.
import { PCTS, SEMANAS, MAX_MUSCULOS, claveEspecial, planEspecial, valeEspecial, especiales, estadoEspecial, topesEspeciales, textoEspecial, textoTermina, recordatorioEspecial, sePuedeRecordar } from '../web/src/logica/especializar.js';
import * as E from '../web/src/datos/api-especializar.js';
import { avisosVolumen } from '../web/src/logica/volumen-editor.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };

console.log('El plan');
check(PCTS.join() === '20,30,40' && SEMANAS[0] === 4 && SEMANAS.at(-1) === 12 && MAX_MUSCULOS === 2, 'del 20 al 40 %, de 4 a 12 semanas, uno o dos músculos');
const p = planEspecial({ grupo: 'gluteo', antes: 12, pct: 30, semanas: 8, desde: '2026-12-09' });
check(p && p.objetivo === 16 && p.desde === '2026-12-07' && p.hasta === '2027-02-01' && p.antes === 12 && p.semanas === 8 && valeEspecial(p), 'de 12 a 16 series, desde el lunes de esa semana, y vuelve ocho semanas después');
check(planEspecial({ grupo: 'biceps', antes: 2, pct: 20, semanas: 4, desde: '2026-12-07' }).objetivo === 3, 'con pocas series, al menos una más');
check(planEspecial({ grupo: 'gluteo', antes: 12, pct: 50, semanas: 8, desde: '2026-12-07' }) === null && planEspecial({ grupo: 'gluteo', antes: 12, pct: 20, semanas: 3, desde: '2026-12-07' }) === null
  && planEspecial({ grupo: 'cuello', antes: 12, pct: 20, semanas: 4, desde: '2026-12-07' }) === null && planEspecial({ grupo: 'gluteo', antes: 0, pct: 20, semanas: 4, desde: '2026-12-07' }) === null, 'fuera de esos márgenes, con un músculo que no existe o sin series, nada');

console.log('Sus estados');
check(estadoEspecial(p, '2026-12-20') === 'vigente' && estadoEspecial(p, '2027-01-31') === 'vigente' && estadoEspecial(p, '2027-02-01') === 'termina' && estadoEspecial(p, '2027-02-03') === 'terminada' && estadoEspecial({}, '2027-02-03') === null, 'vigente, termina hoy y terminada');
{
  const { grupo, ...valor } = p;
  const lista = especiales({ [claveEspecial('gluteo')]: valor, 'especial:cuello': valor, 'especial:pectoral': { antes: 3 }, 'atasco:abc': { peldano: 1 } });
  check(lista.length === 1 && lista[0].grupo === 'gluteo' && lista[0].objetivo === 16, 'de lo guardado a la lista (lo que no vale, como si no estuviera)');
  check(JSON.stringify(topesEspeciales(lista, '2026-12-20')) === '{"gluteo":16}' && JSON.stringify(topesEspeciales(lista, '2027-02-01')) === '{}', 'mientras dura, ese músculo puede llegar a su objetivo; al acabar, ya no');
}

console.log('Las frases');
check(textoEspecial(p) === 'Especializar glúteo: de 12 a 16 series durante 8 semanas. Vuelve a 12 la semana del 1 feb.', 'al apuntarla');
check(textoTermina(p, 'Ana', '2027-02-01') === 'Hoy termina la especialización de glúteo de Ana: toca volver a 12 series.' && textoTermina(p, null, '2027-02-01') === 'Hoy termina la especialización de glúteo: toca volver a 12 series.', 'el día que termina (con su nombre o sin él)');
check(textoTermina(p, 'Ana', '2027-02-04') === 'La especialización de glúteo de Ana terminó el 1 feb: toca volver a 12 series.', 'pasado el día');
{
  const q = planEspecial({ grupo: 'deltoides', antes: 10, pct: 20, semanas: 6, desde: '2026-12-07' });
  const r = recordatorioEspecial([p]), r2 = recordatorioEspecial([p, q]);
  check(r.fecha === '2027-02-01' && r.texto === 'Termina la especialización de glúteo: toca volver a 12 series.', 'el recordatorio de su tarjeta');
  check(r2.fecha === '2027-01-18' && r2.texto === 'Termina la especialización de glúteo y deltoides: toca volver a 12 y 10 series.' && r2.texto.length <= 120 && recordatorioEspecial([]) === null, 'con dos, la primera fecha y los dos músculos');
  check(sePuedeRecordar(null) && sePuedeRecordar(r) && !sePuedeRecordar({ fecha: '2027-01-01', texto: 'Preguntarle por la rodilla' }), 'no pisa un recordatorio escrito por el coach');
}

console.log('En «Antes de publicar», mientras dura');
{
  const EJ = { hip: { id: 'hip', nombre: 'Hip thrust', tipo: ['multiarticular'], grupos_musculares: ['gluteo'] } };
  const con = (series, extra = {}) => avisosVolumen({ pautas: [{ ejercicio_id: 'hip', series }], anteriores: [{ ejercicio_id: 'hip', series: 12 }], ejercicios: EJ, nivel: 'principiante', ...extra });
  check(con(16).map((x) => x.clave).join() === 'nivel,sube', 'sin especialización: por encima de su nivel y sube de golpe');
  check(con(16, { especiales: { gluteo: 16 } }).length === 0, 'especializando ese músculo hasta 16: ni lo uno ni lo otro');
  const a = con(18, { especiales: { gluteo: 16 } });
  check(a.length === 1 && a[0].clave === 'especial' && a[0].texto === 'Glúteo: 18 series, por encima de las 16 de su especialización.', 'por encima de lo que te propusiste, lo dice');
  check(avisosVolumen({ pautas: [{ ejercicio_id: 'hip', series: 31 }], ejercicios: EJ, nivel: 'avanzado', especiales: { gluteo: 40 } })[0].clave === 'treinta', 'los 30 de tope siguen mandando');
}

console.log('Cómo se guarda');
{
  const filas = [];
  let hay = true;
  const b = {
    select: async (t, f) => { if (!hay) throw Object.assign(new Error('relation "esencial_arbol" does not exist'), { code: '42P01' }); return filas.filter((x) => !f?.eq?.atleta_id || x.atleta_id === f.eq.atleta_id); },
    upsert: async (t, xs) => { for (const x of xs) { const i = filas.findIndex((y) => y.atleta_id === x.atleta_id && y.clave === x.clave); if (i >= 0) filas[i] = x; else filas.push(x); } return xs; },
    delete: async (t, f) => { for (let i = filas.length - 1; i >= 0; i--) if (filas[i].atleta_id === f.eq.atleta_id && filas[i].clave === f.eq.clave) filas.splice(i, 1); },
  };
  check(await E.sePuede(b) && (await E.deAtleta(b, 'a1')).length === 0, 'con la tabla del árbol, se ofrece; al principio, ninguna');
  check(await E.poner(b, 'a1', p) && filas[0].clave === 'especial:gluteo' && filas[0].valor.objetivo === 16 && !('grupo' in filas[0].valor), 'se guarda con la clave del músculo');
  const l = await E.deAtleta(b, 'a1');
  check(l.length === 1 && l[0].grupo === 'gluteo' && l[0].hasta === '2027-02-01' && (await E.deAtleta(b, 'otro')).length === 0, 'y se lee solo la de ese atleta');
  check(!(await E.poner(b, 'a1', { grupo: 'gluteo', antes: 3 })) && filas.length === 1, 'un plan que no vale no se guarda');
  await E.quitar(b, 'a1', 'gluteo');
  check(filas.length === 0, 'se quita');
  hay = false;
  const b2 = { ...b };
  check(!(await E.sePuede(b2)) && (await E.deAtleta(b2, 'a1')).length === 0 && !(await E.poner(b2, 'a1', p)), 'sin la tabla, no se ofrece y no guarda nada');
}

console.log(`\n${ok} correctas, ${fallos} fallidas`);
if (fallos) process.exit(1);
