// «Programar según FBE»: la escalera entera (1/1/2027, decisión de Pelayo). Un accesorio programado 10, 12 y 15, con menos
// kilos en cada serie, progresa con todas sus series a la vez. Lógica pura.
//   node test/motor-escalera.test.mjs
import { proponerSemana, escaleraDe, REGLAS_FBE, fusionar } from '../web/src/logica/motor/index.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const EXT = { id: 'e', nombre: 'Leg extensions', grupos_musculares: ['cuadriceps'], tipo: ['aislamiento'] };
const LAT = { id: 'e', nombre: 'Elevaciones laterales en polea', grupos_musculares: ['deltoides'], tipo: ['aislamiento'] };
const INC = { id: 'e', nombre: 'Press inclinado con mancuernas', grupos_musculares: ['pectoral'], tipo: ['multiarticular'] };
const SEN = { id: 'e', nombre: 'Sentadilla en multipower', grupos_musculares: ['cuadriceps'], tipo: ['basico', 'multiarticular'] };
const DEA = { id: 'e', nombre: 'Hanging leg raises', grupos_musculares: ['abdominales'], tipo: ['aislamiento'] };
const pauta = (reps, kgs = null, extra = {}) => ({ id: 'p', sesion_id: 's', ejercicio_id: 'e', orden: 1, prioridad: 'media', series: reps.length, reps_min: Math.min(...reps), reps_max: Math.max(...reps),
  rir_objetivo: null, rpe_objetivo: 8, carga_sugerida_kg: null, backoff_pct: null, series_detalle: reps.map((r, i) => ({ reps: r, ...(kgs ? { kg: kgs[i] } : {}), rpe: 8 })), ...extra });
const hizo = (...xs) => xs.map(([kg, reps, rpe], i) => ({ numero: i + 1, kg, reps, rpe, rir: null }));
const proponer = (p, series, { ej = EXT, previas = [], nivel = 'intermedio', fbe = undefined, atleta = {}, regla = null, foco = null } = {}) => proponerSemana({
  pautas: [p], sesiones: [{ id: 's', orden: 1, completada: true }], series: { p: series }, ejercicios: { e: ej }, historial: { p: previas.map((x) => ({ pauta: x, series: [] })) },
  atleta: { nivel, ...atleta }, reglas: { fbe, ...(regla ? { porEjercicio: { e: regla } } : {}) }, contexto: { focoSiguiente: foco } });
const fila = (...a) => proponer(...a).filas[0];
const series = (f) => f.propuesta.series_detalle.map((x) => `${x.kg ?? '-'}x${x.reps}`).join(' ');

console.log('Cuál es su escalera');
{
  check(igual(escaleraDe(pauta([10, 12, 15])), [10, 12, 15]) && igual(escaleraDe(pauta([8, 10, 10, 12])), [8, 10, 10, 12]) && igual(escaleraDe(pauta([10, 15])), [10, 15]), '10·12·15, 8·10·10·12 y 10·15 lo son');
  check(escaleraDe(pauta([10, 10, 10])) === null && escaleraDe(pauta([12, 10, 8])) === null && escaleraDe(pauta([10, 11])) === null && escaleraDe(pauta([12])) === null && escaleraDe({ series: 3, reps_min: 8, reps_max: 12 }) === null,
    'series iguales, al revés, con una sola repetición de diferencia, una serie sola o sin serie a serie, no');
  check(escaleraDe(pauta([10, 12, 15], [40, 45, 50])) === null && escaleraDe(pauta([10, 12, 15], [50, 50, 50])) !== null, 'con más kilos al final, tampoco; con los mismos, sí');
  check(igual(escaleraDe(pauta([12, 14, 17]), [pauta([10, 12, 15]), pauta([11, 13, 16])]), [10, 12, 15]), 'la suya es la de antes de ir sumando');
  check(igual(escaleraDe(pauta([11, 13, 12, 15]), [pauta([10, 12, 12, 15])]), [10, 12, 12, 15]), 'aunque una serie vaya una por delante');
  check(igual(escaleraDe(pauta([12, 15, 20]), [pauta([10, 12, 15])]), [12, 15, 20]), 'si el coach escribe otra a mano, esa es la nueva');
  check(igual(escaleraDe(pauta([8, 10, 12]), [pauta([10, 12, 15]), pauta([12, 14, 17])]), [8, 10, 12]), 'también si la baja');
  check(igual(escaleraDe(pauta([12, 14, 17]), [pauta([10, 12, 15]), pauta([10, 10, 10]), pauta([12, 14, 17])]), [12, 14, 17]), 'y no mira más atrás de un cambio de formato');
}

console.log('Una repetición más en todas y, a las dos, más kilos');
{
  const p1 = pauta([10, 12, 15]), a = fila(p1, hizo([60, 10, 8], [55, 12, 8], [50, 15, 8]));
  check(a.tipo === 'reps' && series(a) === '60x11 55x13 50x16', `la semana 2 suma una en cada serie (${series(a)})`);
  check(/^Las 3 series: una repetición más \(kilos, al llegar a 12 · 14 · 17\)$/.test(a.motivo), `y dice cuándo suben los kilos [${a.motivo}]`);
  check(igual(a.regla.escalera, [10, 12, 15]), 'la fila lleva su escalera, para enseñarla');
  const p2 = pauta([11, 13, 16], [60, 55, 50]), b = fila(p2, hizo([60, 11, 8], [55, 13, 8], [50, 16, 8]), { previas: [p1] });
  check(series(b) === '60x12 55x14 50x17', 'la semana 3, otra');
  const p3 = pauta([12, 14, 17], [60, 55, 50]), c = fila(p3, hizo([60, 12, 8], [55, 14, 8], [50, 17, 8]), { previas: [p1, p2] });
  check(c.tipo === 'subir' && series(c) === '62.5x10 57.5x12 52.5x15', `la semana 4 suben las tres y vuelven a las suyas (${series(c)})`);
  check(c.motivo === 'Las 3 series a la vez: suben 2,5 kg y vuelven a 10 · 12 · 15', `y lo dice [${c.motivo}]`);
  const d = fila(p3, hizo([60, 12, 9], [55, 14, 9], [50, 17, 9]), { previas: [p1, p2] });
  check(series(d) === '62.5x10 57.5x12 52.5x15', 'a RPE 9, también');
  const e = fila(p3, hizo([60, 12, 8], [55, 14, 9], [50, 17, 9.5]), { previas: [p1, p2] });
  check(e.tipo === 'mantener' && series(e) === '60x12 55x14 50x17', 'con una serie por encima de 9 no sube ninguna');
  check(a.alternativas.some((x) => x.id === 'mantener') && c.alternativas.some((x) => x.id === 'mantener'), 'siempre se puede mantener');
}

console.log('Ninguna se adelanta más de una');
{
  const p1 = pauta([10, 12, 15]), a = fila(p1, hizo([60, 10, 8], [55, 12, 8], [50, 15, 9.5]));
  check(series(a) === '60x11 55x13 50x15', 'la que va por encima de 9 espera; las otras suman');
  const p2 = pauta([11, 13, 15], [60, 55, 50]), b = fila(p2, hizo([60, 11, 8], [55, 13, 8], [50, 15, 8]), { previas: [p1] });
  check(series(b) === '60x11 55x13 50x16' && /esperan? a que la alcancen/.test(b.motivo), `la semana siguiente, la de atrás las alcanza (${series(b)}) [${b.motivo}]`);
  const c = fila(p1, hizo([60, 10, 9], [55, 12, 9], [50, 15, 9]));
  check(series(c) === '60x11 55x13 50x15', 'todas a RPE 9: progresan las dos primeras, como siempre');
  const d = fila(p2, hizo([60, 11, 9], [55, 13, 9], [50, 15, 9]), { previas: [p1] });
  check(series(d) === '60x11 55x13 50x16', 'y a la otra semana, la tercera');
  const e = fila(p1, hizo([60, 10, 8], [55, 12, 9], [50, 13, 10]));
  check(series(e) === '60x10 55x12 50x12', `a RPE 10 y sin llegar, una menos en esa; las demás esperan (${series(e)})`);
  const f = fila(p1, hizo([60, 10, 8], [55, 11, 8], [50, 13, 8]));
  check(f.propuesta.series_detalle[2].reps === 14 && f.propuesta.series_detalle[0].reps === 10, 'quien se queda por debajo de las suyas va recuperando, y la primera espera');
}

console.log('Cuándo suben antes');
{
  const p1 = pauta([10, 12, 15]);
  const a = fila(p1, hizo([60, 10, 6.5], [55, 12, 6], [50, 15, 6.5]));
  check(a.tipo === 'subir' && series(a) === '62.5x10 57.5x12 52.5x15' && /con las mismas repeticiones/.test(a.motivo), 'a RPE 6,5 o menos, las tres, con las mismas repeticiones');
  check(series(fila(p1, hizo([60, 10, 7.5], [55, 12, 7], [50, 15, 7.5]))) === '62.5x10 57.5x12 52.5x15', 'pierna a RPE 7-7,5: ya suben');
  check(series(fila(p1, hizo([20, 10, 7.5], [17.5, 12, 7], [15, 15, 7.5]), { ej: { ...LAT, grupos_musculares: ['deltoides'] } })) === '20x11 17.5x13 15x16', 'empuje a RPE 7-7,5: antes, las dos repeticiones');
  const p = pauta([8, 10, 12]), pesada = fila(pauta([10, 12, 14], [220, 205, 190]), hizo([220, 10, 8], [205, 12, 8], [190, 14, 8]), { previas: [p], ej: { ...EXT, nombre: 'Prensa de piernas', tipo: ['multiarticular'] } });
  const reps = pesada.propuesta.series_detalle.map((x) => x.reps);
  check(pesada.tipo === 'subir' && reps[0] > 8 && reps[0] <= 10 && reps[1] - reps[0] === 2 && reps[2] - reps[1] === 2, `en una prensa de 220 kg, 2,5 pesan poco: baja menos, y las tres igual (${series(pesada)})`);
  const alta = fila(pauta([6, 8, 10], null, { prioridad: 'alta' }), hizo([30, 6, 8], [27.5, 8, 8], [25, 10, 8]), { ej: INC });
  check(series(alta) === '30x7 27.5x9 25x11', 'en un accesorio que va primero también van juntas');
}

console.log('Cargas bajas, sin carga y sin RPE');
{
  const p1 = pauta([10, 12, 15]), p3 = pauta([12, 14, 17], [12.5, 10, 10]);
  const a = fila(p3, hizo([12.5, 12, 8], [10, 14, 8], [10, 17, 8]), { previas: [p1], ej: LAT });
  check(a.tipo === 'reps' && series(a) === '12.5x13 10x15 10x18' && /Carga baja/.test(a.motivo) && a.alternativas[0]?.id === 'subir_carga', 'si el salto pesa más del 10 %, siguen sumando, con «Subir carga» a mano');
  check(a.alternativas[0].propuesta.series_detalle.map((x) => `${x.kg}x${x.reps}`).join(' ') === '15x10 12.5x12 12.5x15', 'y «Subir carga» las sube todas');
  const b = fila(pauta([14, 16, 19], [12.5, 10, 10]), hizo([12.5, 14, 8], [10, 16, 8], [10, 19, 8]), { previas: [p1, p3], ej: LAT });
  check(b.tipo === 'subir', 'a las cuatro de más, suben');
  const c = fila(p1, hizo([0, 10, 8], [0, 12, 8], [0, 15, 8]), { ej: DEA });
  check(c.tipo === 'reps' && c.propuesta.series_detalle.every((x, i) => x.reps === [11, 13, 16][i] && x.kg == null), 'sin carga, solo repeticiones');
  const d = fila(pauta([14, 16, 19]), hizo([0, 14, 8], [0, 16, 8], [0, 19, 8]), { ej: DEA, previas: [p1] });
  check(d.tipo === 'tope' && d.avisos.length === 1, 'y a las cuatro de más, avisa de que le toca carga');
  const e = fila(p1, hizo([60, 10, null], [55, 12, null], [50, 15, null]));
  check(e.tipo === 'mantener' && series(e) === '60x10 55x12 50x15' && /^Sin RPE apuntado: igual$/.test(e.motivo), 'sin RPE, igual (decisión del 18/11), con los kilos que movió');
  check(fila(p1, hizo([60, 10, 8], [55, 12, null], [50, 15, null])).tipo === 'mantener', 'con el RPE de una de tres, también');
  check(series(fila(p1, hizo([60, 10, 8], [55, 12, null], [50, 15, 8]))) === '60x11 55x13 50x16', 'con dos de tres, vale: la que falta cuenta como la más dura');
  const f = fila(p1, hizo([60, 10, 8], [55, 12, 8]));
  check(f.propuesta.series_detalle[2].reps === 15 && f.tipo !== 'subir', 'si falta una serie, no suben los kilos');
}

console.log('Dónde no se aplica');
{
  const s = hizo([60, 10, 8], [55, 12, 8], [50, 15, 8]), p1 = pauta([10, 12, 15]);
  check(series(fila(p1, s, { atleta: { modalidad: 'por_su_cuenta' } })) === '60x11 55x13 52.5x13', 'en FBE Esencial, como estaba');
  const b = fila(pauta([5, 6, 8], null, { prioridad: 'alta' }), hizo([80, 5, 8], [75, 6, 8], [70, 8, 8]), { ej: SEN });
  check(b.regla.escalera === undefined && b.propuesta.series_detalle[0].kg === 82.5, 'los básicos, con sus reglas de siempre');
  const conBasicos = { porSerie: { escalera: { basicos: true } } };
  const c = fila(pauta([5, 6, 8], null, { prioridad: 'alta' }), hizo([80, 5, 6.5], [75, 6, 6.5], [70, 8, 6.5]), { ej: SEN, fbe: conBasicos });
  check(series(c) === '82.5x5 77.5x6 72.5x8', '(si se enciende en los básicos) a RPE 6,5 suben las tres');
  const d = fila(pauta([5, 6, 8], null, { prioridad: 'alta' }), hizo([80, 5, 8], [75, 6, 8], [70, 8, 8]), { ej: SEN, fbe: conBasicos });
  check(series(d) === '80x6 75x7 70x9', '(si se enciende en los básicos) a RPE 8, antes una repetición, para no bajar de las suyas');
  check(series(fila(p1, s, { regla: { porSerie: { rango: [10, 15] } } })) === '60x11 55x13 52.5x13', 'con una regla propia en ese ejercicio, manda la suya');
  check(series(fila(p1, s, { fbe: { porSerie: { regla: 'clasica' } } })) !== '60x11 55x13 50x16', 'ni con la regla clásica');
  check(proponer(p1, s, { foco: 'descarga' }).filas[0].tipo === 'descarga', 'una descarga sigue siendo una descarga');
  check(REGLAS_FBE.porSerie.escalera.hasta === 2 && REGLAS_FBE.porSerie.escalera.basicos === false && fusionar(REGLAS_FBE, {}).porSerie.escalera.hasta === 2, 'de partida: dos repeticiones y sin básicos');
}

console.log('Doce semanas seguidas');
{
  let p = pauta([10, 12, 15]); const previas = []; let malas = 0, suben = 0;
  for (let w = 1; w <= 12; w++) {
    const f = fila(p, p.series_detalle.map((o, i) => ({ numero: i + 1, kg: o.kg ?? [60, 55, 50][i], reps: o.reps, rpe: 8, rir: null })), { previas });
    const d = f.propuesta.series_detalle;
    if (!(d[0].kg - d[2].kg === 10 && d[1].reps - d[0].reps === 2 && d[2].reps - d[1].reps === 3)) malas++;
    if (f.tipo === 'subir') suben++;
    previas.push(p); p = { ...p, ...f.propuesta };
  }
  check(malas === 0 && suben === 4, `la escalera no se deforma nunca y los kilos suben cuatro veces (${series({ propuesta: p })})`);
}
console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
