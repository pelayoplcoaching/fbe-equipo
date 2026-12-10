// (9/12/2026, nutrición: unir lo que hay) El menú apunta solo. Lo que el atleta marca como comido en su menú ya lleva sus
// kcal y sus macros (los de la receta, con sus raciones), pero «Nutrición de hoy» se apuntaba aparte: quien seguía su menú
// tenía que sumar a mano o apuntar dos veces. Aquí, lo que suman las comidas hechas de un día, para ofrecerlo al apuntar
// («Usar lo de tu menú») y en Hoy cuando el día aún no está apuntado. No se guarda nada solo: lo decide el atleta, que puede
// corregir las cifras antes de guardar. Lógica pura.
import { totalesDia, textoMacros } from './comidas.js';

const r0 = (x) => Math.round(Number(x) || 0);
// entradas: las del menú (de la semana o del día); dia: 'AAAA-MM-DD'. Devuelve null si ese día no hay nada comido con cifras.
// { hechas, conCifras, sinCifras, pendientes, m: { kcal, proteina_g, carbos_g, grasa_g } }
export function menuAlDia(entradas = [], dia) {
  const delDia = (entradas || []).filter((e) => e && e.fecha === dia);
  const hechas = delDia.filter((e) => e.hecho);
  const conCifras = hechas.filter((e) => e.kcal != null || e.proteina_g != null);
  if (!conCifras.length) return null;
  const t = totalesDia(conCifras);
  return {
    hechas: hechas.length, conCifras: conCifras.length, sinCifras: hechas.length - conCifras.length, pendientes: delDia.length - hechas.length,
    m: { kcal: r0(t.kcal), proteina_g: r0(t.proteina_g), carbos_g: r0(t.carbos_g), grasa_g: r0(t.grasa_g) },
  };
}

// Lo apuntado del día con lo del menú en los campos que se ven (campos: ['kcal', 'proteina_g', …]). Los que no se ven no se
// tocan. Si alguna comida hecha no trae cifras (una foto, comer fuera, algo escrito a mano), el día queda como «me dejé algo».
export function aplicarMenuAlDia(f = {}, x, campos = ['kcal', 'proteina_g']) {
  if (!x) return f;
  const out = { ...f };
  for (const c of campos) if (c in x.m) out[c] = x.m[c];
  if (x.sinCifras > 0) out.completo = false;
  return out;
}

// ¿Lo apuntado ya es lo del menú? (para no ofrecerlo otra vez)
export const esLoDelMenu = (f, x, campos = ['kcal', 'proteina_g']) => !!x && !!f && campos.filter((c) => c in x.m).every((c) => f[c] != null && r0(f[c]) === x.m[c]);

const comidas = (n) => (n === 1 ? '1 comida hecha' : `${n} comidas hechas`);
// «3 comidas hechas: 1.420 kcal · P 96»
export function textoMenuAlDia(x, macros = false) {
  if (!x) return '';
  const m = macros ? x.m : { kcal: x.m.kcal, proteina_g: x.m.proteina_g };
  return `${comidas(x.conCifras)}: ${textoMacros(m, true)}`;
}
// Lo que no entra: «1 sin cifras (una foto o algo escrito a mano): lo sumas tú» y lo que queda por comer
export function notaMenuAlDia(x) {
  if (!x) return '';
  const partes = [];
  if (x.sinCifras > 0) partes.push(`${x.sinCifras === 1 ? 'Otra comida hecha no trae' : `Otras ${x.sinCifras} comidas hechas no traen`} cifras: súmala${x.sinCifras === 1 ? '' : 's'} tú o deja marcado que falta algo.`);
  if (x.pendientes > 0) partes.push(`${x.pendientes === 1 ? 'Te queda 1 comida' : `Te quedan ${x.pendientes} comidas`} del menú sin marcar.`);
  return partes.join(' ');
}
