// (1/1/2027, pedido de Pelayo) «Borradores de todos»: de una vez, la semana que viene de cada atleta según FBE, en borrador. Hace
// lo mismo que abrir a cada uno y tocar «Programar según FBE» con lo que viene marcado, y nada más: copia la semana hecha en la
// siguiente (si está vacía), aplica esos cambios y apunta qué propuso el motor. NUNCA publica, no toca una semana publicada ni
// una que ya hayas empezado tú, y si algo falla a medias se puede repetir: sigue por donde iba.
// Fuera del arranque: lo carga la revisión semanal al abrirlo.
import { lunesDe, sumarDias } from '../logica/fechas.js';
import { pausaVigente } from '../logica/pausas.js';
import { diasSemanaValido } from '../logica/semana-natural.js';
import { pesosPorEjercicio } from './pesos-atleta.js';
import { AJUSTE_COPIA, semanasDelAtleta, estadoDe, deLaBase, contar, queMirar } from '../logica/borradores-semana.js';
import { propuestaPara, vistasDe, vieneMarcado, diferencias, cambiosDePropuesta, registroDePropuesta, leerGuardadas, notaDeSemana, claseParaNota } from '../logica/motor/index.js';

const agrupar = (xs, k) => { const o = {}; for (const x of xs || []) (o[x[k]] ||= []).push(x); return o; };
const carrilDe = (a) => !!diasSemanaValido(a?.dias_semana) && !!a?.carrera && a?.entrenamiento !== false;

// A quién le falta la semana y cómo está cada uno, sin tocar nada.
// → [{ atleta_id, nombre, bloque_id, falta, objetivo, numero, estado, hechas, total, cuenta }], en el orden de «quién falta»
export async function leerBorradores({ api, backend: b }, hoy) {
  const faltan = await api.porProgramar(hoy);
  if (!faltan.length) return [];
  const ids = faltan.map((x) => x.atleta_id);
  const [atletas, semanas, pausas] = await Promise.all([
    b.select('atletas', { in: { id: ids } }),
    b.select('semanas', { in: { bloque_id: faltan.map((x) => x.bloque_id) } }),
    b.select('pausas', { in: { atleta_id: ids } }).catch(() => []),
  ]);
  const A = Object.fromEntries(atletas.map((a) => [a.id, a])), W = agrupar(semanas, 'bloque_id'), P = agrupar(pausas, 'atleta_id');
  // (ni quien va por su cuenta, que se la prepara la app, ni quien solo lleva nutrición)
  const filas = faltan.filter((x) => A[x.atleta_id] && A[x.atleta_id].modalidad !== 'por_su_cuenta' && A[x.atleta_id].servicio !== 'nutricion')
    .map((x) => ({ ...x, ...semanasDelAtleta({ semanas: W[x.bloque_id] || [], falta: x.falta, hoy }) }));
  const deQue = [...new Set(filas.flatMap((x) => [x.base?.id, x.destino?.id]).filter(Boolean))];
  const S = agrupar(deQue.length ? await b.select('sesiones', { in: { semana_id: deQue } }) : [], 'semana_id');
  const salida = filas.map(({ base, destino, ...x }) => {
    let e = estadoDe({ falta: x.falta, hoy, base, destino, sesiones: S, pausa: pausaVigente(P[x.atleta_id] || [], x.objetivo), carril: carrilDe(A[x.atleta_id]) });
    // (una copia de la semana anterior sin tocar todavía cuenta como por preparar: se comprueba serie a serie al prepararla)
    if (e.copia) e = deLaBase({ base, sesiones: S, hoy });
    return { ...x, numero: destino?.numero ?? null, ...e };
  });
  // Quien acaba su bloque, ¿tiene ya otro que empieza ese lunes? Publicado, no le falta nada; en borrador, se dice
  const acaban = salida.filter((x) => x.estado === 'acaba');
  if (!acaban.length) return salida;
  const otros = await b.select('bloques', { in: { atleta_id: acaban.map((x) => x.atleta_id), estado: ['activo', 'ajustado', 'planificado'] }, eq: { es_plantilla: false } });
  const nuevas = otros.length ? await b.select('semanas', { in: { bloque_id: otros.map((x) => x.id) }, eq: { fecha_inicio: acaban[0].objetivo } }) : [];
  const deAtleta = Object.fromEntries(otros.map((x) => [x.id, x.atleta_id]));
  return salida.map((x) => {
    const suya = x.estado === 'acaba' ? nuevas.find((w) => deAtleta[w.bloque_id] === x.atleta_id) : null;
    return !suya ? x : suya.programacion === 'programada' ? null : { ...x, estado: 'bloque_nuevo', bloque_id: suya.bloque_id, numero: suya.numero };
  }).filter(Boolean);
}

// Las copias que se están haciendo: { semana: [sesiones que ya tenía] }. Copiar una semana son muchas escrituras; si se corta la conexión
// a medias, al repetir se sabe que lo que hay es nuestro (y no algo empezado por el coach), se quita y se copia de nuevo. Se guarda
// también en el aparato, por si se cierra la app justo entonces
const CLAVE = 'fbe-copias-a-medias';
let copias = null;
const leerCopias = () => { if (!copias) { try { copias = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { copias = {}; } } return copias; };
const apuntarCopia = (id, previas) => { const c = leerCopias(); if (previas) c[id] = previas; else delete c[id]; try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin almacenamiento */ } };
// Lo que hay, ¿es esa copia tal cual? (cada sesión, como la suya de la semana anterior y sin ejercicios o con los mismos). Si entretanto el
// coach ha cambiado algo a mano, no: se queda como está
const DE_PAUTA = ['ejercicio_id', 'orden', 'series', 'reps_min', 'reps_max', 'rpe_objetivo', 'rir_objetivo', 'carga_sugerida_kg', 'series_detalle', 'notas_coach'];
const huella = (ps) => JSON.stringify((ps || []).map((p) => DE_PAUTA.map((k) => p[k] ?? null)).sort());
function loCopiado(d, base, destino, previas) {
  const de = new Set(previas), nuevas = (d.sesiones[destino.id] || []).filter((s) => !de.has(s.id));
  const intacta = nuevas.every((s) => { const o = (d.sesiones[base?.id] || []).find((x) => x.orden === s.orden && x.nombre === s.nombre), ps = d.pautas[s.id] || []; return o && !s.completada && (!ps.length || huella(ps) === huella(d.pautas[o.id])); });
  return intacta ? nuevas.map((s) => s.id) : [];
}

const enTandas = async (xs, n, fn) => { for (let i = 0; i < xs.length; i += n) await Promise.all(xs.slice(i, i + n).map(fn)); };

// Prepara el borrador de uno. nota: escribirle también la de la semana (solo si no tiene). Devuelve { estado: 'borrador' | 'tuya' | …,
// numero, cuenta, mirar, nota }; si la base falla, lanza (y se puede repetir)
export async function prepararBorrador({ api, backend: b }, fila, { hoy, ejercicios, nota = false } = {}) {
  const atletaId = fila.atleta_id;
  const [[atleta], privadas] = await Promise.all([b.select('atletas', { eq: { id: atletaId } }), api.notasDeEjercicio(atletaId).catch(() => ({}))]);
  const fijos = new Set(Object.entries(privadas).filter(([, x]) => x?.fijado).map(([id]) => id));
  let d = await api.bloqueCompleto(fila.bloque_id);
  const { base: deAntes, destino: aMedias } = semanasDelAtleta({ semanas: d.semanas, falta: fila.falta, hoy });
  if (aMedias && aMedias.programacion !== 'programada' && !aMedias.propuesta_motor && leerCopias()[aMedias.id]) {
    const sobran = loCopiado(d, deAntes, aMedias, leerCopias()[aMedias.id]);
    if (sobran.length) { await b.delete('sesiones', { in: { id: sobran } }); d = await api.bloqueCompleto(fila.bloque_id); }
    apuntarCopia(aMedias.id, null);
  }
  const { base, destino: dest0 } = semanasDelAtleta({ semanas: d.semanas, falta: fila.falta, hoy });
  const antes = estadoDe({ falta: fila.falta, hoy, base, destino: dest0, sesiones: d.sesiones, carril: carrilDe(atleta) });
  const seguir = antes.copia ? deLaBase({ base, sesiones: d.sesiones, hoy }) : antes;
  // (publicada entretanto, desde otro aparato: no se toca)
  if (dest0?.programacion === 'programada') return { estado: 'publicada', numero: dest0.numero };
  // (sin acabar la semana no hay borrador: lo decidió Pelayo el 1/1/2027)
  if (seguir.estado !== 'por_preparar') return { numero: dest0?.numero ?? null, ...seguir };

  const yaTenia = !!antes.copia;
  let destino = dest0;
  if (!yaTenia) {
    apuntarCopia(dest0.id, (d.sesiones[dest0.id] || []).map((s) => s.id));
    await api.prepararSemanas(base.id, { ...AJUSTE_COPIA, fijos: [...fijos] });
    apuntarCopia(dest0.id, null);
    d = await api.bloqueCompleto(fila.bloque_id);
    destino = d.semanas.find((w) => w.id === dest0.id);
  }
  const desde = sumarDias(base.fecha_inicio, -7);
  const [checkins, molestias, pesos] = await Promise.all([
    b.select('checkins', { eq: { atleta_id: atletaId }, in: { semana_inicio: [desde, base.fecha_inicio] } }).catch(() => []),
    b.select('molestias', { eq: { atleta_id: atletaId, semana_inicio: base.fecha_inicio } }).catch(() => []),
    pesosPorEjercicio(b, atletaId).catch(() => ({})),
  ]);
  const guardadas = leerGuardadas(atleta?.reglas_motor ?? null);
  const { r, entrada, dest, pares } = propuestaPara({ d, base: d.semanas.find((w) => w.id === base.id), destino, ejercicios, atleta, guardadas, checkins, molestias, pesos, hoy });
  const vistas = vistasDe(r.filas, pares);
  // Si la semana ya tenía ejercicios, solo se sigue si es la copia tal cual (o con parte de esta misma propuesta, de un intento
  // que se cortó): con una sola cosa tuya, no se toca nada
  if (yaTenia) {
    const suya = dest.pautas.length !== entrada.pautas.length || vistas.some((v) => !v.actual || (diferencias(v.actual, v.f.antes).length && v.cambia));
    if (suya) return { estado: 'tuya', numero: destino.numero };
  }
  const marcadas = new Set(vistas.filter((v) => vieneMarcado(v, { fijos, semana: r.semana })).map((v) => v.f.pauta_id));
  const lista = vistas.filter((v) => marcadas.has(v.f.pauta_id));
  await enTandas(lista, 6, (v) => api.actualizar('sesion_ejercicios', v.actual.id, cambiosDePropuesta(v.propuesta)));
  const esDescarga = r.semana.tipo === 'descarga';
  // (las de ahora y, si se repite un intento que se cortó, las que ya estaban puestas)
  const puestas = vistas.filter((v) => v.actual && (marcadas.has(v.f.pauta_id) || (!v.cambia && diferencias(v.actual, v.f.antes).length > 0)));
  const textoNota = nota && !String(destino.nota_coach || '').trim() ? notaDeSemana({ semana: r.semana.tipo, descarga: r.descarga.tipo, total: dest.pautas.length,
    filas: puestas.map((v) => ({ ejercicio: v.f.ejercicio, clase: claseParaNota({ fila: v.f, alternativa: null, propuesta: v.propuesta, hechas: entrada.series[v.f.pauta_id] }) })).filter((x) => x.clase) }) : null;
  // Lo último, y en un solo guardado: con esto la semana queda como «borrador hecho»
  await api.actualizar('semanas', destino.id, { propuesta_motor: registroDePropuesta({ vistas, marcadas, base, semana: r.semana, descarga: esDescarga, guardadas }), ...(textoNota ? { nota_coach: textoNota.slice(0, 1000) } : {}) });
  return {
    estado: 'borrador', numero: destino.numero, nota: textoNota,
    cuenta: contar(vistas.filter((v) => v.actual).map((v) => ({ tipo: v.f.tipo, aplicada: puestas.includes(v) }))),
    mirar: queMirar({ r, vistas, marcadas, fijos, checkin: checkins.find((c) => c.semana_inicio === base.fecha_inicio) || null, hechas: seguir.hechas, total: seguir.total }),
  };
}

// Todos los que se pueden preparar, uno detrás de otro. alAvanzar(atleta_id, resultado) después de cada uno; parar(): true para dejarlo
// Uno que falla no corta a los demás: se intenta otra vez y, si no, se queda apuntado con «error»
export async function prepararTodos(ctx, filas, { hoy, nota = false, alAvanzar = () => {}, parar = () => false } = {}) {
  const ejercicios = Object.fromEntries((await ctx.api.biblioteca()).map((e) => [e.id, e]));
  for (const f of filas) {
    if (parar()) break;
    let res = null;
    for (let intento = 0; intento < 2 && !res; intento++) {
      try { res = await prepararBorrador(ctx, f, { hoy, ejercicios, nota }); } catch (e) {
        if (e?.sinConexion || intento) res = { estado: 'error', error: e?.sinConexion ? 'Sin conexión' : e?.message || 'No se ha podido preparar', sinConexion: !!e?.sinConexion };
      }
    }
    alAvanzar(f.atleta_id, res);
    if (res.sinConexion) break;
  }
}
export const lunesObjetivo = (hoy) => sumarDias(lunesDe(hoy), 7);
