// (25/12/2026) La baja que ya está puesta de quien tiene FBE Esencial: se ha dado de baja y sigue hasta el final de lo que
// pagó. La ve el coach en la cabecera de su ficha («Se da de baja el 11 de enero»). De la web, stripe_suscripciones (137: la
// escribe la función stripe-esencial con los avisos de Stripe); de Apple, apple_suscripciones (133). Solo se leen, y lo carga
// la ficha: fuera del arranque. Prueba: test/esencial-suscripcion.test.mjs.
import { resumenSuscripcion, diaMes } from '../logica/suscripcion-apple.js';
import { fechaMadrid, sumarDias } from '../logica/fechas.js';

const diaDe = (instante) => { const t = Date.parse(instante || ''); return Number.isFinite(t) ? fechaMadrid(new Date(t)) : null; };

// 'AAAA-MM-DD' (en Madrid) del día en que se queda sin plan, o null: sin baja puesta, ya pasada o con otra que sigue
export function bajaPrevista(web, apple, hoy = fechaMadrid()) {
  const vigentes = [
    ...(web || []).filter((x) => x.estado === 'activa' || x.estado === 'impago').map((x) => ({ sigue: !x.baja_al_final, hasta: diaDe(x.fin_periodo) })),
    ...(apple || []).map((x) => resumenSuscripcion(x, hoy)).filter((r) => r?.acceso).map((r) => ({ sigue: r.renueva, hasta: r.hasta })),
  ];
  if (vigentes.some((v) => v.sigue)) return null;
  const hasta = vigentes.map((v) => v.hasta).filter((d) => d && d >= hoy).sort();
  return hasta[hasta.length - 1] || null;
}

// Con el año solo si queda más de medio (los anuales): «el 11 de enero» es siempre el que viene
export const textoBaja = (dia, hoy = fechaMadrid()) => `Se da de baja el ${diaMes(dia, dia > sumarDias(hoy, 183) ? hoy : dia)}`;

const sinTabla = (e) => /schema cache|does not exist|no existe|PGRST20[0-9]|42P01/i.test(`${e?.message || ''} ${e?.code || ''}`);

// (27/12/2026, 158) quien entrena de regalo: el último día que le queda, o null (sin regalo, con el suyo acabado o con otra cosa
// pagada que sigue: su suscripción, Apple o el plan para dos de otra persona)
export function finDeRegalo(regalos, web, apple, hoy = fechaMadrid()) {
  if ((web || []).some((x) => x.estado === 'activa' && !x.baja_al_final) || (apple || []).map((x) => resumenSuscripcion(x, hoy)).some((r) => r?.acceso && r.renueva)) return null;
  const hasta = (regalos || []).filter((r) => r.canjeado_en && !r.acabado_en && !r.devuelto_en && r.hasta > hoy).map((r) => String(r.hasta).slice(0, 10)).sort().pop();
  return hasta ? sumarDias(hasta, -1) : null;
}
export const textoRegalo = (dia, hoy = fechaMadrid()) => `De regalo hasta el ${diaMes(dia, dia > sumarDias(hoy, 183) ? hoy : dia)}`;
export async function leerRegalo(b, atleta, hoy = fechaMadrid()) {
  if (atleta?.modalidad !== 'por_su_cuenta') return null;
  const nada = (e) => { if (sinTabla(e) || /42703|column/i.test(`${e?.code || ''} ${e?.message || ''}`)) return []; throw e; };
  const regalos = await b.select('regalos', { eq: { atleta_id: atleta.id }, cols: 'hasta,canjeado_en,acabado_en,devuelto_en' }).catch(nada);
  if (!regalos.length) return null;
  const [suya, dos, apple] = await Promise.all([
    b.select('stripe_suscripciones', { eq: { atleta_id: atleta.id }, cols: 'estado,baja_al_final' }).catch(nada),
    b.select('stripe_suscripciones', { eq: { segunda_id: atleta.id, plan: 'dos' }, cols: 'estado,baja_al_final' }).catch(nada),
    atleta.perfil_id ? b.select('apple_suscripciones', { eq: { usuario_id: atleta.perfil_id }, cols: 'producto,estado,caduca_en,renueva,creada_en' }).catch(nada) : [],
  ]);
  return finDeRegalo(regalos, [...suya, ...dos], apple, hoy);
}

export async function leerBaja(b, atleta, hoy = fechaMadrid()) {
  if (atleta?.modalidad !== 'por_su_cuenta') return null;
  const leer = (t, eq, cols) => b.select(t, { eq, cols }).catch((e) => { if (sinTabla(e)) return []; throw e; });
  const [web, apple] = await Promise.all([
    leer('stripe_suscripciones', { atleta_id: atleta.id }, 'estado,fin_periodo,baja_al_final'),
    atleta.perfil_id ? leer('apple_suscripciones', { usuario_id: atleta.perfil_id }, 'producto,estado,caduca_en,renueva,creada_en') : [],
  ]);
  return bajaPrevista(web, apple, hoy);
}
