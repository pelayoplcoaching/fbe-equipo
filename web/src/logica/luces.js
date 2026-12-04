// (4/12/2026, capítulo de distribución y frecuencia, punto 7, decisión D) Las cuatro luces de la semana: constancia,
// recuperación, esfuerzo y series. Verdes o ámbar (no hay rojo) y una sola frase: la de la primera en ámbar, en ese
// orden. Con lo que la app ya mide; sin dato, verde (la app no castiga lo que no sabe). Lógica pura (test/luces.test.mjs).
// Frases aprobadas el 3/12/2026. Para el atleta, en su revisión de la semana; para el coach, en su revisión y en su ficha.
import { NOMBRE_GRUPO } from './calculos.js';
import { estadoMusculo, rangoDe, valorDeRango } from './volumen.js';
import { MUSCULOS_GRANDES } from './reparto.js';

export const TITULO_LUCES = 'Tu semana, en cuatro luces';
export const ORDEN_LUCES = ['constancia', 'recuperacion', 'esfuerzo', 'series'];
export const NOMBRE_LUZ = { constancia: 'Constancia', recuperacion: 'Recuperación', esfuerzo: 'Esfuerzo', series: 'Series' };
export const LUCES = { constancia: 0.8, lejos: 0.5, minEsfuerzo: 6, checkin: 2 };
const n0 = (v) => { if (v == null || v === '') return null; const x = Number(v); return Number.isFinite(x) ? x : null; };
const musculo = (g) => String(NOMBRE_GRUPO[g] || g || '').toLocaleLowerCase('es');

// hechas y previstas: sus sesiones de la semana; llegaMal: llegó regular o mal a la mitad o más (con dato); checkin: el de
// esa semana ({ energia, recuperacion }, de 1 a 5) | null; lejos y conEsfuerzo: las series que se quedaron lejos y las que
// llevan el esfuerzo apuntado; volumen: lo que contó por músculo ({ grupo: { total, directas } }); nivel y objetivo: los de
// sus rangos; pautados: los músculos que su plan trabaja esa semana (solo esos pueden ir cortos)
// → { luces: { constancia, recuperacion, esfuerzo, series: 'verde' | 'ambar' }, primera: la primera en ámbar | null,
//     frase, ambar: [las que están en ámbar], musculo: el que va corto | null }
export function lucesSemana({ hechas = null, previstas = null, llegaMal = false, checkin = null, lejos = null, conEsfuerzo = null, volumen = null, nivel = null, objetivo = null, pautados = null } = {}) {
  const luces = { constancia: 'verde', recuperacion: 'verde', esfuerzo: 'verde', series: 'verde' };
  const h = n0(hechas) ?? 0, p = n0(previstas);
  if (p > 0 && h / p < LUCES.constancia) luces.constancia = 'ambar';
  if (llegaMal || (checkin && ((n0(checkin.energia) != null && checkin.energia <= LUCES.checkin) || (n0(checkin.recuperacion) != null && checkin.recuperacion <= LUCES.checkin)))) luces.recuperacion = 'ambar';
  if (n0(conEsfuerzo) >= LUCES.minEsfuerzo && (n0(lejos) ?? 0) / conEsfuerzo > LUCES.lejos) luces.esfuerzo = 'ambar';
  // el músculo grande de su plan que más corto va respecto al mínimo de su rango
  let corto = null;
  if (volumen && nivel) {
    for (const g of MUSCULOS_GRANDES) {
      if (pautados && !pautados.includes(g)) continue;
      const v = volumen[g] || { total: 0, directas: 0 };
      const { rango } = rangoDe(objetivo, g, nivel);
      if (!(rango[0] > 0) || estadoMusculo(g, v, rango, nivel) !== 'bajo') continue;
      const parte = valorDeRango(g, v) / rango[0];
      if (!corto || parte < corto.parte) corto = { grupo: g, parte };
    }
  }
  if (corto) luces.series = 'ambar';
  const ambar = ORDEN_LUCES.filter((k) => luces[k] === 'ambar');
  const primera = ambar[0] || null;
  const frase = primera === 'constancia' ? `Lo primero, venir: esta semana hiciste ${h} de tus ${p} sesiones.`
    : primera === 'recuperacion' ? 'Estás llegando justo a tus sesiones. Antes que añadir nada: dormir y comer bien.'
      : primera === 'esfuerzo' ? 'Muchas de tus series se quedan lejos. Aprieta un poco más antes de añadir trabajo.'
        : primera === 'series' ? `Vas corto de series en ${musculo(corto.grupo)}: es lo siguiente que mejorar.`
          : 'Las cuatro en verde. No toques nada: así se progresa.';
  return { luces, primera, frase, ambar, musculo: corto?.grupo || null };
}
// (para el coach) «Ana: constancia y series en ámbar esta semana.» (null con las cuatro en verde)
const unir = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
export function lineaLucesCoach(atleta, r) {
  if (!r?.ambar?.length) return null;
  return `${atleta ? `${atleta}: ` : ''}${unir(r.ambar.map((k) => NOMBRE_LUZ[k].toLowerCase()))} en ámbar esta semana.`;
}
// La misma frase, dicha del atleta (para el coach): solo cambian las personas
export function fraseCoach(r) {
  if (!r) return null;
  const f = r.frase;
  return r.primera === 'constancia' ? f.replace('Lo primero, venir: esta semana hiciste', 'Lo primero, que venga: esta semana hizo').replace('de tus', 'de sus')
    : r.primera === 'recuperacion' ? 'Está llegando justo a sus sesiones. Antes que añadir nada: dormir y comer bien.'
      : r.primera === 'esfuerzo' ? 'Muchas de sus series se quedan lejos. Antes de añadir trabajo, que apriete un poco más.'
        : r.primera === 'series' ? f.replace('Vas corto', 'Va corto') : 'Las cuatro en verde. No hay que tocar nada: así se progresa.';
}
