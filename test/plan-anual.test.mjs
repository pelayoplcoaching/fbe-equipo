// (4/12/2026) Capítulo de periodización, entrega 3 (FBE Equipo, migración 126): el plan del año (punto 8), los siete planes de
// partida (9) y lo que añade el cierre de un bloque (16). Lógica pura.
import { readFileSync } from 'node:fs';
const P = await import('../web/src/logica/plan-anual.js');
const { informeBloque } = await import('../web/src/logica/informe.js');

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const HOY = '2027-03-10';

console.log('(8) Las fases');
check(P.TIPOS_FASE.map(([, t]) => t).join(' | ') === 'Ganar músculo | Fuerza | Definición | Mantenimiento | Preparar una prueba | Transición | Especialización | Otra', 'los ocho tipos de fase aprobados');
check(P.errorFase({ tipo: 'fuerza', nombre: 'Fuerza', desde: '2027-03-01', hasta: '2027-04-25' }) === null && P.errorFase({ tipo: 'x', nombre: 'a', desde: '2027-03-01', hasta: '2027-03-02' })
  && P.errorFase({ tipo: 'fuerza', nombre: ' ', desde: '2027-03-01', hasta: '2027-03-02' }) && P.errorFase({ tipo: 'fuerza', nombre: 'a', desde: '2027-03-05', hasta: '2027-03-02' })
  && P.errorFase({ tipo: 'fuerza', nombre: 'a', desde: '2027-03-01', hasta: '2028-03-10' }) && P.errorFase({ tipo: 'fuerza', nombre: 'a', desde: '2027-03-01', hasta: '2027-03-08', nota: 'x'.repeat(601) }),
  'una fase vale con tipo, nombre y fechas en orden (un año como mucho; la nota, 600 letras)');
const fases = [
  { id: 'c', tipo: 'prueba', nombre: 'Antes de la fecha', desde: '2027-05-31', hasta: '2027-06-13' },
  { id: 'a', tipo: 'musculo', nombre: 'Ganar músculo', desde: '2027-01-04', hasta: '2027-03-14' },
  { id: 'b', tipo: 'definicion', nombre: 'Definición', desde: '2027-03-15', hasta: '2027-05-30' },
];
const d = P.dondeEnPlan(fases, HOY);
check(d.fases.map((f) => f.id).join('') === 'abc' && d.ahora?.id === 'a' && d.despues?.id === 'b' && d.antes === null, 'ordenadas por fecha: la de ahora y la siguiente');
check(P.textoFaltan({ fecha: '2027-06-13', que: 'el campeonato' }, HOY) === 'Faltan 14 semanas para el campeonato.' && P.textoFaltan({ fecha: '2027-03-15', que: 'la boda' }, HOY) === 'Falta 1 semana para la boda.'
  && P.textoFaltan({ fecha: '2027-03-10', que: 'el viaje' }, HOY) === 'Esta semana: el viaje.' && P.textoFaltan({ fecha: '2027-01-10', que: 'x' }, HOY) === null, '«Faltan {n} semanas para {fecha clave}.»');
check(P.avisoSinBloque({ fases, bloques: [], hoy: HOY }) === 'Ganar músculo acaba en 1 semana y no hay bloque para lo siguiente.'
  && P.avisoSinBloque({ fases, bloques: [{ id: 'x', estado: 'planificado', fecha_inicio: '2027-03-15' }], hoy: HOY }) === null
  && P.avisoSinBloque({ fases, bloques: [{ id: 'x', estado: 'planificado', fecha_inicio: '2027-01-04', fase_id: 'b' }], hoy: HOY }) === null
  && P.avisoSinBloque({ fases, bloques: [{ id: 'x', estado: 'cancelado', fecha_inicio: '2027-03-15' }], hoy: HOY }) !== null
  && P.avisoSinBloque({ fases, bloques: [], hoy: '2027-02-15' }) === null, 'el aviso: con dos semanas o menos y ningún bloque para la fase siguiente (uno que empiece en ella o cuelgue de ella)');
check(P.bloquesDeFase(fases[1], [{ id: 'x', fecha_inicio: '2027-02-01' }, { id: 'y', fecha_inicio: '2027-02-01', fase_id: 'b' }, { id: 'z', fecha_inicio: '2027-04-05', fase_id: 'a' }]).map((b) => b.id).join('') === 'xz',
  'los bloques de cada fase: los que cuelgan de ella y, sin fase puesta, los que empiezan en sus fechas');
check(P.TITULO_ATLETA === 'Tu plan' && P.textoAhora(fases, HOY) === 'Ahora: Ganar músculo, hasta el 14/3. Después: Definición.' && P.textoAhora(fases, '2027-06-01') === 'Ahora: Antes de la fecha, hasta el 13/6.'
  && P.textoAhora(fases, '2026-12-01') === 'Después: Ganar músculo, desde el 4/1.' && P.textoAhora([], HOY) === null, 'al atleta: «Tu plan» y «Ahora: {fase}, hasta el {fecha}. Después: {fase}.»');

console.log('\n(9) Los siete planes');
check(P.PLANES.map((x) => x.titulo).join(' | ') === 'Físico, con una fecha | Fuerza máxima, con una fecha | Fuerza y músculo | Músculo y resistencia | Un grupo rezagado | Una fecha a seis meses | Una temporada con menos tiempo',
  'los siete, con sus nombres aprobados');
check(P.PLANES.every((x) => x.fases.length >= 2 && x.fases.every((f) => P.NOMBRE_TIPO[f.tipo] && f.nombre && f.semanas >= 1 && f.nota && f.nota.length <= 600 && f.nombre.length <= 60)), 'cada fase con su tipo, su nombre, sus semanas y su nota (dentro de lo que admite la base)');
check(P.planDe('fisico').fases[2].nota === 'Antes de la fecha: menos series, esfuerzo alto pero con menos series al límite, ejercicios que cansen menos (máquinas y poleas) y nada por debajo de 6 repeticiones.',
  'la nota de muestra, la aprobada');
const fis = P.fasesDePlan(P.planDe('fisico'), { clave: '2027-06-13' });
check(fis.length === 4 && fis[2].hasta === '2027-06-13' && fis[2].desde === '2027-05-31' && fis[1].hasta === '2027-05-30' && fis[0].desde === '2026-12-14' && fis[3].desde === '2027-06-14' && fis[3].hasta === '2027-06-27',
  'con fecha clave: hacia atrás desde ella y, lo de después, desde el día siguiente');
const fm = P.fasesDePlan(P.planDe('fuerza-musculo'), { desde: '2027-03-10' });
check(fm.length === 4 && fm[0].desde === '2027-03-08' && fm[0].hasta === '2027-04-18' && fm[3].hasta === '2027-08-22' && fm.every((f) => !('semanas' in f)) && P.semanasDePlan(P.planDe('fuerza-musculo')) === 24,
  'sin fecha clave: hacia delante desde el lunes de esa semana');
check(P.fasesDePlan(P.planDe('fisico'), {}).length === 0 && P.fasesDePlan(null, { desde: HOY }).length === 0, 'sin fecha, nada');
check(P.PLANES.every((x) => P.fasesDePlan(x, { desde: HOY, clave: '2027-12-12' }).every((f) => P.errorFase(f) === null)), 'y todo lo que crean, la base lo admite');

console.log('\n(16) El cierre de un bloque');
check(P.textoMarcas('Sentadilla', '80 kg × 6', '90 kg × 6') === 'De la primera semana a la última: Sentadilla, de 80 kg × 6 a 90 kg × 6.' && P.textoTocaFase('Fuerza') === 'Según su plan, ahora toca: Fuerza.', 'las dos frases aprobadas');
check(P.faseTrasBloque(fases, '2027-03-14')?.id === 'b' && P.faseTrasBloque(fases, '2027-06-20') === null && P.faseTrasBloque(fases, '2026-12-27')?.id === 'a', 'la fase que toca al acabar: la del día siguiente o la que empieza después');
{
  const semanas = [{ id: 'w1', numero: 1, fecha_inicio: '2027-01-04' }, { id: 'w2', numero: 2, fecha_inicio: '2027-01-11' }];
  const sesiones = [{ id: 's1', semana_id: 'w1', completada: true }, { id: 's2', semana_id: 'w2', completada: true }];
  const pautas = [{ id: 'p1', sesion_id: 's1', ejercicio_id: 'e', prioridad: 'alta', series: 2 }, { id: 'p2', sesion_id: 's2', ejercicio_id: 'e', prioridad: 'alta', series: 2 }];
  const series = [{ sesion_id: 's1', sesion_ejercicio_id: 'p1', ejercicio_id: 'e', ejercicio: 'Sentadilla', kg: 80, reps: 6, rpe: 8 }, { sesion_id: 's1', sesion_ejercicio_id: 'p1', ejercicio_id: 'e', ejercicio: 'Sentadilla', kg: 75, reps: 6, rpe: 7 },
    { sesion_id: 's2', sesion_ejercicio_id: 'p2', ejercicio_id: 'e', ejercicio: 'Sentadilla', kg: 85, reps: 6, rpe: 8 }];
  const r = informeBloque({ bloque: { id: 'b', nombre: 'B', numero: 1 }, semanas, sesiones, pautas, series }, '2027-02-01');
  const pr = r.principales[0];
  check(pr.obligatorio && pr.marcas?.de.kg === 80 && pr.marcas.de.reps === 6 && pr.marcas.a.kg === 85 && pr.inicio.e1rm > 0, 'el informe guarda, de cada obligatorio, su mejor serie de la primera semana y de la última');
}
const fic = lee('web/src/ui/coach/Ficha.jsx'), inf = lee('web/src/ui/InformeBloque.jsx'), tb = lee('web/src/ui/atleta/TuBloque.jsx'), rev = lee('web/src/ui/coach/RevisionDetalle.jsx');
check(/<PlanAnual atleta=\{atleta\} bloques=\{lista\} alNuevoBloque=/.test(fic) && /colgarBloque\(backend, b\.id, fase\)/.test(fic), 'en Programa, el plan del año; «Nuevo bloque» desde su fase lo cuelga de ella');
check(/coach && r\.terminado && <CierreBloque/.test(inf) && /perezoso\(\(\) => import\('\.\/coach\/CierreBloque\.jsx'\)/.test(inf), 'el cierre de bloque, solo para el coach y en su trozo (no viaja al abrir la app)');
check(/!sinCoach && <TuPlan \/>/.test(tb), '«Tu plan», en «Tu bloque» de quien tiene coach');
check(/x\.sinDescarga >= 1 && <p class="mini secundario" data-rev-sin-descarga/.test(rev), '(punto 12) en Revisar, «N semanas sin descarga.»');

console.log(`\n${ok} comprobaciones correctas, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
