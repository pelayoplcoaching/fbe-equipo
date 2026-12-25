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

export async function leerBaja(b, atleta, hoy = fechaMadrid()) {
  if (atleta?.modalidad !== 'por_su_cuenta') return null;
  const leer = (t, eq, cols) => b.select(t, { eq, cols }).catch((e) => { if (sinTabla(e)) return []; throw e; });
  const [web, apple] = await Promise.all([
    leer('stripe_suscripciones', { atleta_id: atleta.id }, 'estado,fin_periodo,baja_al_final'),
    atleta.perfil_id ? leer('apple_suscripciones', { usuario_id: atleta.perfil_id }, 'producto,estado,caduca_en,renueva,creada_en') : [],
  ]);
  return bajaPrevista(web, apple, hoy);
}
