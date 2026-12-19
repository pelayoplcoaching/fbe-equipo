// «Tu año como coach» (19/12/2026; visto bueno de Pelayo a las 08:56: «1, 4 y 6»): el año del coach en una historia, como
// «Tu año en FBE» de los atletas (logica/anio.js). Sale en diciembre (el año en curso) y en enero (el que acaba de terminar).
// Solo recuentos de lo que ya hay en la app: atletas, lo programado, lo entrenado, lo revisado, los récords del equipo, los
// mensajes y las altas de FBE Esencial. Nada de peso, salud ni nutrición; y en lo que se comparte, ningún nombre.
import { MESES_LARGOS } from './mes.js';

const enAnio = (f, anio) => !!f && String(f).slice(0, 4) === String(anio);

// d: { atletas: [{ id, fecha_alta, modalidad, estado }], hechas: [{ atleta_id, fecha_realizada }] (sesiones completadas),
//      programadas: { sesiones, semanas } (lo programado con semana en el año), revisadas: { sesiones, checkins, videos,
//      tareas }, records: [{ fecha, ejercicio_id }] (los récords de todo el equipo), mensajes: n (los del coach) }
export function resumenAnioCoach(d = {}, anio, hoy) {
  const fin = `${anio}-12-31` < hoy ? `${anio}-12-31` : hoy;
  const dentro = (f) => enAnio(f, anio) && String(f).slice(0, 10) <= fin;
  const hechas = (d.hechas || []).filter((x) => x?.atleta_id && dentro(x.fecha_realizada));
  const conSesion = new Set(hechas.map((x) => x.atleta_id));
  const atletas = d.atletas || [];
  // (las altas del año que han llegado a entrenar: una invitación sin estrenar no cuenta)
  const altas = atletas.filter((a) => dentro(a.fecha_alta) && conSesion.has(a.id));
  const esencial = altas.filter((a) => a.modalidad === 'por_su_cuenta').length;
  const porMes = Array(12).fill(0);
  for (const x of hechas) porMes[Number(String(x.fecha_realizada).slice(5, 7)) - 1]++;
  const mesTop = porMes.some((n) => n > 0) ? porMes.indexOf(Math.max(...porMes)) : null;
  const records = (d.records || []).filter((e) => dentro(e.fecha));
  const rv = d.revisadas || {};
  const revisadas = { sesiones: rv.sesiones || 0, checkins: rv.checkins || 0, videos: rv.videos || 0, tareas: rv.tareas || 0 };
  return {
    anio, hasta: fin,
    atletas: conSesion.size,
    altas: altas.length - esencial, esencial,
    programadas: { sesiones: d.programadas?.sesiones || 0, semanas: d.programadas?.semanas || 0 },
    hechas: hechas.length,
    porMes, mesTop: mesTop == null ? null : { mes: MESES_LARGOS[mesTop], sesiones: porMes[mesTop] },
    revisadas, totalRevisadas: revisadas.sesiones + revisadas.checkins + revisadas.videos + revisadas.tareas,
    records: records.length, ejerciciosConRecord: new Set(records.map((e) => e.ejercicio_id).filter(Boolean)).size,
    mensajes: d.mensajes || 0,
    vacio: hechas.length === 0 && !(d.programadas?.sesiones),
  };
}

// Lo que va en la imagen para compartir: solo recuentos, ningún nombre
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export function datosCompartirAnioCoach(r) {
  const lineas = [];
  if (r.programadas.sesiones) lineas.push(pl(r.programadas.sesiones, 'sesión programada', 'sesiones programadas'));
  if (r.totalRevisadas) lineas.push(pl(r.totalRevisadas, 'revisión', 'revisiones'));
  if (r.records) lineas.push(pl(r.records, 'récord del equipo', 'récords del equipo'));
  return {
    tipo: 'equipo', etiqueta: `Mi ${r.anio} como coach`, nombre: pl(r.atletas, 'atleta', 'atletas'), fecha: r.hasta,
    cifra: { v: String(r.hechas), u: '', t: r.hechas === 1 ? 'sesión entrenada' : 'sesiones entrenadas' }, lineas: lineas.slice(0, 3), subtitulo: null,
  };
}
