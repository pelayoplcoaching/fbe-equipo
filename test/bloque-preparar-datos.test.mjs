// (23/12/2026) Los bloques nuevos contra la base (la de la demo): leer lo de todos, guardar los borradores, publicarlos y que el
// atleta siga viendo el suyo hasta el lunes que empieza el nuevo.
import { crearBackendMemoria } from '../web/src/datos/backend-memoria.js';
import { semillaDemo } from '../web/src/datos/semilla-demo.js';
import { crearApi } from '../web/src/datos/api.js';
import { guardarBloqueNuevo, guardarMarcas } from '../web/src/datos/api-bloque-nuevo.js';
import { leerParaPreparar, guardarBorrador, publicarBloque, despublicarBloque, borrarBorrador, activarLosQueEmpiezan, nombreBloque, NOTA_SEMANA_1 } from '../web/src/datos/api-bloque-preparar.js';
import { prepararBloque, serieASerie, repsPorSerie } from '../web/src/logica/bloque-preparar.js';
import { BLOQUE } from '../web/src/logica/bloque-nuevo.js';
import { hoyISO, sumarDias } from '../web/src/logica/fechas.js';

let ok = 0, fallos = 0;
const check = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { fallos++; console.log('  ✗', m); } };
const falla = async (f) => { try { await f(); return null; } catch (e) { return e.message; } };
// (el reloj de la prueba, en el 29 de diciembre: el lunes que viene es el 4 de enero)
const D0 = Date, corre = D0.parse('2026-12-29T10:00:00+01:00') - D0.now();
globalThis.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + corre); } static now() { return D0.now() + corre; } };
const hoy = hoyISO();
const bd = crearBackendMemoria({ semilla: () => semillaDemo(hoyISO()), persistir: false }), api = crearApi(bd);

await bd.auth.entrar('ana@fbe.demo', 'demo');
const ana = await api.miAtleta();
const lib = await api.biblioteca(), pecho = lib.filter((e) => e.grupos_musculares?.[0] === 'pectoral');
const suyoAntes = (await api.programa(ana.id)).bloque;
await guardarBloqueNuevo(bd, ana.id, { dias: 3, cuales: ['L', 'X', 'V'], minutos: 75, objetivos: ['musculo'], priorizar: ['espalda'], lugar: 'gimnasio', volumen: 'bien', enviado: new Date().toISOString() });
const noQuiere = pecho.find((e) => (e.tipo || []).includes('basico')), quiere = pecho.find((e) => (e.tipo || []).includes('aislamiento'));
await guardarMarcas(bd, ana.id, 'pectoral', { [noQuiere.id]: 'n', [quiere.id]: 'q' }, pecho.map((e) => e.id));

await bd.auth.entrar('pelayo@fbe.demo', 'demo');
const t = await leerParaPreparar(api, bd, hoy);
console.log('Lo de todos');
{
  check(hoy === '2026-12-29' && BLOQUE.inicio === '2027-01-04', 'es 29 de diciembre y el bloque empieza el lunes 4');
  const nombres = t.atletas.map((a) => a.nombre);
  check(nombres.includes('Ana López') && !nombres.includes('Marta Gil') && t.atletas.length >= 2, `los activos con seguimiento de entrenamiento [${nombres.join(', ')}]`);
  const a = t.atletas.find((x) => x.id === ana.id);
  check(a.respuestas?.enviado && a.respuestas.dias === 3 && a.marcas[noQuiere.id] === 'n' && a.marcas[quiere.id] === 'q', 'con lo que ha contestado y sus marcas');
  check(a.semanas.length > 0 && a.semanas.every((w, i, xs) => !i || w.lunes < xs[i - 1].lunes) && a.semanas[0].sesiones.some((s) => s.pautas.length), `y sus últimas semanas, de la más nueva a la más antigua [${a.semanas.length}]`);
  check(t.plantillas.length >= 2 && t.plantillas.every((p) => p.sesiones.length && p.sesiones.every((s) => s.pautas.length)), `las plantillas, con su primera semana [${t.plantillas.map((p) => p.nombre).join(', ')}]`);
}
const preparar = (a) => prepararBloque({ respuestas: a.respuestas, marcas: a.marcas, ejercicios: t.ejercicios, plantillas: t.plantillas, semanas: a.semanas, nivel: a.nivel, experiencia: a.experiencia, evitados: a.evitados, lesiones: a.lesiones });
const deAna = t.atletas.find((x) => x.id === ana.id), r = preparar(deAna);
console.log('El borrador');
let bloque;
{
  check(t.atletas.map(preparar).every((x) => x && x.sesiones.length), 'sale un bloque para cada uno');
  check(r.dias === 3 && Math.abs(r.total.antes - r.total.despues) <= 2 && !r.sesiones.some((s) => s.pautas.some((p) => p.ejercicio_id === noQuiere.id)), `el de Ana: tres días, ${r.total.antes} → ${r.total.despues} series, sin lo que no quiere`);
  bloque = await guardarBorrador(api, bd, deAna, r);
  const c = await api.bloqueCompleto(bloque.id);
  check(c.bloque.estado === 'planificado' && c.bloque.fecha_inicio === BLOQUE.inicio && c.semanas.length === 16 && c.semanas.every((w, i) => w.programacion === 'en_programacion' && w.fecha_inicio === sumarDias(BLOQUE.inicio, 7 * i)), 'dieciséis semanas en borrador, desde ese lunes');
  const ss = c.sesiones[c.semanas[0].id];
  check(ss.filter((s) => (c.pautas[s.id] || []).length).length === 3 && c.semanas[0].nota_coach === NOTA_SEMANA_1 && !c.semanas.slice(1).some((w) => (c.sesiones[w.id] || []).length), 'la primera, con sus tres sesiones y su nota; las demás, vacías');
  check(ss[0].dia_previsto === BLOQUE.inicio && ss[1].dia_previsto === sumarDias(BLOQUE.inicio, 2) && ss[2].dia_previsto === sumarDias(BLOQUE.inicio, 4), 'puestas en los días que ha marcado');
  const ps = ss.flatMap((s) => c.pautas[s.id] || []);
  check(ps.length === r.sesiones.reduce((n, s) => n + s.pautas.length, 0) && ps.every((p) => p.carga_sugerida_kg == null && [6.5, 8, null].includes(p.rpe_objetivo == null ? null : Number(p.rpe_objetivo))), 'sus ejercicios, a RPE 6-7 u 8 y sin kilos');
  // (29/12/2026) en todos los ejercicios, serie a serie: la primera con las reps de abajo del rango y la última con las de arriba
  const orig = r.sesiones.flatMap((s) => s.pautas);
  check(ps.every((p) => Array.isArray(p.series_detalle) && p.series_detalle.length === p.series && p.series_detalle.every((x) => x.kg == null && Number(x.rpe ?? 0) === Number(p.rpe_objetivo ?? 0))), 'todos, serie a serie, sin kilos y con su RPE en cada una');
  check(ps.reduce((n, p) => n + p.series, 0) === orig.reduce((n, p) => n + p.series, 0) && ps.some((p) => p.series_detalle[0].reps < p.series_detalle.at(-1).reps)
    && ps.every((p) => p.series_detalle.every((x, i, d) => !i || x.reps == null || x.reps >= d[i - 1].reps)), 'las mismas series, de menos a más repeticiones');
  check(repsPorSerie(4, 6, 10).join() === '6,8,8,10' && repsPorSerie(3, 10, 15).join() === '10,12,15' && repsPorSerie(2, 12, 15).join() === '12,15' && repsPorSerie(4, 10, 10).join() === '10,10,10,10' && repsPorSerie(1, 6, 8).join() === '8'
    && JSON.stringify(serieASerie({ series: 2, reps_min: 20, reps_max: 40, rpe_objetivo: null }, true).series_detalle) === '[{"reps":40},{"reps":40}]', 'el reparto: 6-8-8-10, 10-12-15…; lo que va por tiempo, igual en todas');
  check(/borrador/.test(await falla(() => guardarBorrador(api, bd, deAna, r)) || ''), 'no crea otro encima sin querer');
  const otro = await guardarBorrador(api, bd, deAna, r, { rehacer: true });
  const del = (await api.bloquesDe(ana.id)).filter((x) => x.fecha_inicio === BLOQUE.inicio);
  check(del.length === 1 && del[0].id === otro.id && del[0].numero === bloque.numero, 'rehacerlo cambia el borrador, no lo duplica');
  bloque = otro;
}
console.log('Publicarlo');
{
  await publicarBloque(api, bd, bloque.id);
  const l = (await leerParaPreparar(api, bd, hoy, { soloAtleta: ana.id })).atletas[0];
  check(l.nuevo?.id === bloque.id && l.nuevo.publicado, 'sale como publicado');
  check(/publicado/.test(await falla(() => guardarBorrador(api, bd, deAna, r, { rehacer: true })) || '') && /publicado/i.test(await falla(() => borrarBorrador(bd, bloque.id)) || ''), 'y ya no se rehace ni se borra desde aquí');
  check((await activarLosQueEmpiezan(api, bd, hoy)) === 0, 'antes de su lunes, no se activa');
  await bd.auth.entrar('ana@fbe.demo', 'demo');
  check((await api.programa(ana.id)).bloque.id === suyoAntes.id, 'hasta ese lunes, Ana sigue con su bloque de ahora');
}
{
  // llega el lunes: el reloj, siete días adelante
  const D = globalThis.Date, salto = 7 * 864e5;
  globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + salto); } static now() { return D.now() + salto; } };
  const pr = await api.programa(ana.id);
  check(pr.bloque.id === bloque.id && pr.actual?.numero === 1, 'el lunes le entra solo el nuevo, por su primera semana, aunque el coach no haya abierto la app');
  await bd.auth.entrar('pelayo@fbe.demo', 'demo');
  check((await activarLosQueEmpiezan(api, bd, hoyISO())) === 1 && (await activarLosQueEmpiezan(api, bd, hoyISO())) === 0, 'y al abrirla el coach, queda activo (una vez)');
  const bs = await api.bloquesDe(ana.id);
  check(bs.find((x) => x.id === bloque.id).estado === 'activo' && bs.find((x) => x.id === suyoAntes.id).estado === 'finalizado', 'el de antes, a finalizado');
  globalThis.Date = D;
}
{
  const c = t.atletas.find((x) => x.id !== ana.id), x = await guardarBorrador(api, bd, c, preparar(c));
  await publicarBloque(api, bd, x.id); await despublicarBloque(api, bd, x.id); await borrarBorrador(bd, x.id);
  check(!(await api.bloquesDe(c.id)).some((y) => y.id === x.id), 'se puede quitar la publicación y borrar el borrador');
  check(nombreBloque({ plantilla: { id: 'a', nombre: '4 días · Torso-pierna · A · Barra y básicos' }, dias: 4 }) === 'Torso-pierna, 4 días' && nombreBloque({ plantilla: { id: 'a', nombre: '5 días · PPL + torso-pierna · B · Máquinas y mancuernas' }, dias: 5 }) === 'PPL + torso-pierna, 5 días' && nombreBloque({ plantilla: { id: 'suya', nombre: 'x' }, dias: 3 }) === 'Bloque de enero', 'el nombre que verá');
}
await bd.auth.entrar('ana@fbe.demo', 'demo');
check(!!(await falla(() => guardarBorrador(api, bd, deAna, r))), 'un atleta no puede crear bloques');
console.log(`\n${ok} correctas, ${fallos} fallidas`);
process.exit(fallos ? 1 : 0);
