// (1.0.5, puntos 5, 12 y 13; migración 134) La pregunta del mes, el grupo de salida y la racha compartida: las cuentas y
// los textos, sin base ni pantalla. Decisiones de Pelayo (16/12/2026, 14:18): «1a 2a 3a 4a 5a 6a 7b 8a 9b 10a 11a».
//   La pregunta del mes: una al mes por persona; solo se votan las que Pelayo publica (reescritas, sin datos personales);
//   se votan todo el mes y el día 1 le llegan las tres más votadas del mes anterior; contesta por escrito y, si quiere,
//   con un vídeo suyo de YouTube; la respuesta queda en «Respuestas» y sale un aviso en Hoy.
//   El grupo: los que empiezan el mismo lunes (con menos de tres, con los del lunes anterior); en Hoy, cuántos del grupo
//   han entrenado esta semana (sin nombres); en Equipo, el filtro «Mi grupo» con «Semana N para los del lunes X».
//   La racha: hasta cinco personas, por código; una semana suma si cada uno hace al menos la mitad de sus sesiones; de
//   los demás solo se ve si han cumplido su semana; un toque por semana a cada uno.
import { fechaMadrid, sumarDias } from './fechas.js';
import { fechaLarga } from './esencial-alta.js';

// ---------- La pregunta del mes ----------
export const PREGUNTA_MES = { porMes: 1, top: 3 };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// El mes de una fecha o un instante, en Madrid: 'AAAA-MM'
export const mesDe = (f) => {
  if (!f) return '';
  const s = String(f);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(0, 7) : fechaMadrid(new Date(s)).slice(0, 7);
};
export const nombreMes = (mes) => MESES[Number(String(mes).slice(5, 7)) - 1] || '';
export const mesAnterior = (mes) => {
  const [a, m] = String(mes).split('-').map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
};
// La suya de este mes (de sus notas «pregunta_directo», de la más nueva a la más vieja), o null
export const suPreguntaDelMes = (notas, hoy) => (notas || []).find((n) => mesDe(n.creada_en) === mesDe(hoy)) || null;
// 'contestada' | 'votacion' | 'pendiente' (la ha mandado y Pelayo aún no la ha publicado)
export const estadoPregunta = (n) => (n?.respuesta ? 'contestada' : n?.en_votacion ? 'votacion' : 'pendiente');
// (el panel del coach) Las más votadas de un mes, sin contestar: de más a menos votos y, a igualdad, la que llegó antes
export function masVotadas(lista, mes, n = PREGUNTA_MES.top) {
  return (lista || []).filter((x) => x.en_votacion && !x.respondida_en && mesDe(x.creada_en) === mes)
    .sort((a, b) => (Number(b.votos) || 0) - (Number(a.votos) || 0) || String(a.creada_en).localeCompare(String(b.creada_en)))
    .slice(0, n);
}
// Un enlace a un vídeo de YouTube (lo mismo que comprueba la base)
export const videoValido = (url) => typeof url === 'string' && url.length <= 200
  && /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be)\/[A-Za-z0-9_?=&./-]+$/.test(url.trim());
export const mesSiguiente = (mes) => {
  const [a, m] = String(mes).split('-').map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
};
// Las respuestas públicas contestadas después de lo último que vio (respondida_en, ISO), de la más nueva a la más vieja;
// sin nada visto (la primera vez), las de las dos últimas semanas
export function contestadasNuevas(publicas, visto, hoy = null) {
  const lista = (publicas || []).filter((x) => x?.respondida_en && x?.respuesta);
  if (visto) return lista.filter((x) => String(x.respondida_en) > String(visto));
  const desde = hoy ? sumarDias(hoy, -14) : '';
  return lista.filter((x) => fechaMadrid(new Date(x.respondida_en)) >= desde);
}
export const textoVotos = (n) => (Number(n) === 1 ? '1 voto' : `${Number(n) || 0} votos`);

// ---------- El grupo de salida ----------
export const GRUPO_MIN = 3;
// En Hoy: cuántos de su grupo han entrenado esta semana (solo cifras), o null si el grupo es de menos de tres
export function lineaGrupo(g) {
  if (!g || !(Number(g.personas) >= GRUPO_MIN)) return null;
  const e = Number(g.entrenado) || 0;
  return e ? `De tu grupo, ${e} de ${g.personas} ya han entrenado esta semana.` : `Nadie de tu grupo ha entrenado aún esta semana. Sois ${g.personas}.`;
}
// En Equipo, con el filtro «Mi grupo»
// (18/12/2026, Pelayo: «me ciño a tu criterio») inicio: su lunes de inicio. Si en su tanda había menos de tres y su grupo es el de
// la anterior, esa semana no es la suya («Semana 9» yendo por la 5): no se dice
export const lineaSemanaGrupo = (g, inicio = null) => {
  if (!(g?.lunes && g?.semana)) return '';
  if (inicio && String(inicio).slice(0, 10) !== String(g.lunes).slice(0, 10)) return '';
  return `Semana ${g.semana} para los del ${fechaLarga(String(g.lunes).slice(0, 10))}`;
};

// ---------- La racha compartida ----------
export const RACHA = { max: 5, rachasPorPersona: 3 };
// El código: seis letras y números, sin los que se confunden (ni O ni 0, ni I ni 1)
export const limpiarCodigo = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
export const codigoValido = (c) => /^[A-HJ-NP-Z2-9]{6}$/.test(c || '');
// El enlace para invitar: lleva a Hoy y allí se abre la racha con el código puesto
export const HASH_RACHA = 'hoy/racha-';
export const enlaceRacha = (web, codigo) => `${String(web).replace(/\/$/, '')}/#${HASH_RACHA}${codigo}`;
export const codigoDeEnlace = (hash) => { const m = /^#?hoy\/racha-([A-Za-z0-9]{6})$/.exec(String(hash || '')); return m ? limpiarCodigo(m[1]) : null; };
export const textoSemanas = (n) => (Number(n) === 1 ? '1 semana seguida' : `${Number(n) || 0} semanas seguidas`);
// Esta semana: ¿la habéis cumplido todos?, y a quién le falta (sin contarse uno mismo)
export const todosCumplen = (r) => !!r?.miembros?.length && r.miembros.every((m) => m.cumplida);
export const lesFalta = (r) => (r?.miembros || []).filter((m) => !m.yo && !m.cumplida);
export const RESULTADO_UNIRSE = {
  ok: 'Ya estás en la racha.',
  ya: 'Ya estabas en esta racha.',
  llena: 'Esta racha ya tiene cinco personas.',
  no: 'No hay ninguna racha con ese código. Revisa que esté bien escrito.',
  tope: 'Ya estás en tres rachas: sal de una para entrar en otra.',
};
export const RESULTADO_TOQUE = {
  ok: (n) => `Le has dado un toque a ${n}.`,
  ya: () => 'Ya le has dado un toque esta semana.',
  cumplida: (n) => `${n} ya ha cumplido su semana.`,
  silencio: (n) => `${n} tiene los toques apagados.`,
  no: () => 'No se ha podido mandar el toque.',
};

// ---------- (146) «Tus cuatro primeras semanas» y la orla del grupo ----------
// Cada semana: 'si' (cumplida: al menos la mitad de sus sesiones), 'no', 'pausa' o null (aún no)
export const ESTADO_SEMANA = { si: 'cumplida', no: 'sin cumplir', pausa: 'en pausa' };
export const cumplidas = (mias = []) => mias.filter((x) => x === 'si').length;
// La línea de arriba: cómo va (o cómo acabó, en la semana 5)
export function lineaRetoInicio(r) {
  if (!r?.mias) return null;
  const n = cumplidas(r.mias);
  if (Number(r.semana) >= 5) return n === 4 ? '¡Tus cuatro primeras semanas, cumplidas! Arranque hecho.' : `Tus cuatro primeras semanas: ${n} de 4 cumplidas. El arranque ya está hecho.`;
  return n ? `Llevas ${n} de 4 cumplidas.` : 'Cumple tu primera semana: con la mitad de tus sesiones vale.';
}
// Del grupo, solo cifras (con menos de tres, nada)
export function lineaRetoGrupo(r) {
  if (!r || !(Number(r.personas) >= GRUPO_MIN)) return null;
  const a = Number(r.al_dia) || 0;
  return `De tu grupo, ${a} de ${r.personas} ${a === 1 ? 'va' : 'van'} al día.`;
}
// La orla
export function lineasOrla(o) {
  if (!o) return [];
  const l = [`Empezasteis ${o.empezasteis}. Habéis llegado entrenando a la semana 12: ${o.llegasteis}.`];
  l.push(`Entre todos, ${o.sesiones} ${Number(o.sesiones) === 1 ? 'sesión' : 'sesiones'} y ${o.semanas} ${Number(o.semanas) === 1 ? 'semana cumplida' : 'semanas cumplidas'}.`);
  return l;
}
export function nombresOrla(nombres = []) {
  if (!nombres.length) return '';
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}
