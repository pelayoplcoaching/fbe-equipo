// (FBE Esencial en el App Store, tanda de la noche del 15 al 16/12/2026) Lo que la app enseña de la suscripción de Apple de
// cada uno: qué plan tiene y hasta cuándo («Tu suscripción», en Ajustes), los avisos de Hoy (si falla el cobro, si quitó la
// renovación) y cuándo se le ofrece añadir la nutrición o pasarse al anual. Lee las filas de apple_suscripciones (migración
// 133: las escribe solo el servidor, después de preguntárselo a Apple; cada uno ve las suyas). Funciones puras, probadas en
// test/esencial-suscripcion.test.mjs.
//
// Lo que hace Apple con los cambios dentro del grupo «FBE Esencial» (nutrición en el nivel 1, entrenamiento en el 2):
//   · subir de nivel (añadir la nutrición): al momento, y devuelve la parte que quedaba del plan anterior;
//   · el mismo nivel con otra duración (pasarse al anual): en la siguiente renovación.
import { PRODUCTOS_APPLE, conAcceso } from './compras-apple.js';
import { fechaMadrid } from './fechas.js';

const DIA = 864e5;
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DIA);
const esFecha = (x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''));
// (el día, en Madrid, de un instante de la base)
const diaDe = (instante) => { const t = Date.parse(instante || ''); return Number.isFinite(t) ? fechaMadrid(new Date(t)) : null; };

// Donde se cambia la forma de pago de la cuenta de Apple (la de las suscripciones es la hoja de Apple de «Gestionar»)
export const URL_PAGO_APPLE = 'https://apps.apple.com/account/billing';

// Cuántos días antes del final sale «Tu plan acaba»; desde cuándo se ofrece la nutrición (días desde su lunes) y el anual
// (días desde la compra: dos cobros mensuales ya hechos)
export const DIAS_AVISO_FIN = 7;
export const DIAS_OFERTA_NUTRICION = 14;
export const DIAS_OFERTA_ANUAL = 56;

// De sus filas, la que cuenta: la que da acceso (la que acaba más tarde) y, si ninguna, la última que se tocó
export function suscripcionVigente(filas) {
  const l = (Array.isArray(filas) ? filas : []).filter((f) => f && PRODUCTOS_APPLE[f.producto]);
  if (!l.length) return null;
  const tarde = (a, b) => String(b.caduca_en || '').localeCompare(String(a.caduca_en || '')) || String(b.actualizada_en || '').localeCompare(String(a.actualizada_en || ''));
  const conA = l.filter((f) => conAcceso(f.estado)).sort(tarde);
  if (conA.length) return conA[0];
  return [...l].sort((a, b) => String(b.actualizada_en || b.creada_en || '').localeCompare(String(a.actualizada_en || a.creada_en || '')))[0];
}

// { nivel, periodo, meses, estado, hasta ('AAAA-MM-DD'), quedan (días), renueva, acceso, desde ('AAAA-MM-DD' de su primera
// compra), aviso: 'cobro' | 'reintento' | 'fin' | null } o null
export function resumenSuscripcion(fila, hoy) {
  const p = fila ? PRODUCTOS_APPLE[fila.producto] : null;
  if (!p || !esFecha(hoy)) return null;
  const hasta = diaDe(fila.caduca_en);
  const quedan = hasta ? diasEntre(hoy, hasta) : null;
  const acceso = conAcceso(fila.estado);
  const renueva = fila.renueva !== false;
  const aviso = fila.estado === 'en_gracia' ? 'cobro'
    : fila.estado === 'reintentando' ? 'reintento'
      : acceso && !renueva && quedan != null && quedan >= 0 && quedan <= DIAS_AVISO_FIN ? 'fin' : null;
  return { ...p, estado: fila.estado, hasta, quedan, renueva, acceso, desde: diaDe(fila.creada_en), aviso };
}

// Lo que se le puede ofrecer: { nutricion, anual }. Solo con la suscripción al día (con acceso, renovándose y sin aviso).
// La nutrición, a quien tiene Entrenamiento; el anual, a quien paga al mes. En Hoy, además, a partir de su tercera semana
// (la nutrición) o de su tercer mes (el anual): `enHoy` con su lunes de inicio.
export function ofertasSuscripcion(r, { hoy = null, inicio = null, enHoy = false } = {}) {
  const no = { nutricion: false, anual: false };
  if (!r || !r.acceso || !r.renueva || r.aviso) return no;
  let nutricion = r.nivel === 'entrenamiento';
  let anual = r.periodo === 'mensual';
  if (enHoy) {
    nutricion &&= esFecha(hoy) && esFecha(inicio) && diasEntre(inicio, hoy) >= DIAS_OFERTA_NUTRICION;
    anual &&= esFecha(hoy) && esFecha(r.desde) && diasEntre(r.desde, hoy) >= DIAS_OFERTA_ANUAL;
  }
  return { nutricion, anual };
}

// La tarjeta de Hoy que toca (como mucho una): el cobro, el final, la nutrición o el anual. `vistas`: las ofertas que ya
// se cerraron con «Ahora no» ({ nutricion: true, anual: true, fin: 'AAAA-MM-DD' del final que ya se vio })
export function tarjetaSuscripcion(r, { hoy, inicio = null, vistas = {} } = {}) {
  if (!r) return null;
  if (r.aviso === 'cobro') return 'cobro';
  if (r.aviso === 'fin') return vistas.fin === r.hasta ? null : 'fin';
  if (r.aviso) return null;
  const o = ofertasSuscripcion(r, { hoy, inicio, enHoy: true });
  if (o.nutricion && !vistas.nutricion) return 'nutricion';
  if (o.anual && !vistas.anual) return 'anual';
  return null;
}

// Lo que se ahorra al año con el anual frente a doce meses (con los precios de Apple de su país): { importe, moneda } o null
export function ahorroAnual(planes, nivel) {
  const l = Array.isArray(planes) ? planes : [];
  const m = l.find((x) => x.nivel === nivel && x.periodo === 'mensual');
  const a = l.find((x) => x.nivel === nivel && x.periodo === 'anual');
  if (!m || !a || !Number.isFinite(m.importe) || !Number.isFinite(a.importe)) return null;
  const importe = Math.round((m.importe * 12 - a.importe) * 100) / 100;
  return importe > 0.5 ? { importe, moneda: a.moneda || m.moneda || 'EUR' } : null;
}

// (1.0.5, punto 10) Por cuánto se renueva: el precio de su plan en la tienda de su país ({ importe, moneda }) o null. Si
// cambió de duración o bajó de nivel desde la app, el cambio entra en esa renovación y no sabemos el precio: null (cambio:
// el día de renovación que tenía cuando lo cambió, guardado en CLAVE_CAMBIO)
export const CLAVE_CAMBIO = (atletaId) => `fbe-suscripcion-cambio-${atletaId}`;
export function precioRenovacion(planes, r, cambio = null) {
  if (!r || (cambio && cambio === r.hasta)) return null;
  const x = (Array.isArray(planes) ? planes : []).find((p) => p.nivel === r.nivel && p.periodo === r.periodo);
  return x && Number.isFinite(x.importe) ? { importe: x.importe, moneda: x.moneda || 'EUR' } : null;
}

// «15 de enero» (y «de 2028» si no es este año)
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function diaMes(iso, hoy = fechaMadrid()) {
  if (!esFecha(iso)) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}${String(a) !== String(hoy || '').slice(0, 4) ? ` de ${a}` : ''}`;
}
// Cambiar de plan: subir de nivel es al momento; lo demás (otra duración, o bajar), en la siguiente renovación
export const cambioInmediato = (actual, nivel) => actual?.nivel === 'entrenamiento' && nivel === 'nutricion';

// «Entrenamiento y nutrición · Mensual»
export const NOMBRE_NIVEL = { entrenamiento: 'Entrenamiento', nutricion: 'Entrenamiento y nutrición' };
export const nombrePlan = (r) => (r ? `${NOMBRE_NIVEL[r.nivel] || ''} · ${r.periodo === 'anual' ? 'Anual' : 'Mensual'}` : '');
