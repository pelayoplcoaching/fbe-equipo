// (vista 253, v0.274) Los avisos de Hoy en FBE Esencial, apilados: con tres o más avisos que solo cuentan algo (la nota
// de Pelayo, tus marcas, tu revisión, lo de esta semana, el reto…), se ve uno y los demás quedan debajo, con «Ver los N».
// Los que piden algo (contestar, elegir, activar) no entran nunca en la pila. Aquí, las cuentas; lo que se ve, en
// ui/atleta/pila-avisos.jsx.
export const MIN_PILA = 3;

// ¿Se apilan? n: cuántos avisos que solo cuentan algo hay; quiere: su ajuste («Apilar los avisos», encendido de serie)
export const seApila = (n, quiere = true) => !!quiere && n >= MIN_PILA;

// Cuál queda encima: el primero de los marcados como principales (tu revisión, tus marcas); si no hay, el primero.
// lista: [{ cima: boolean }]. Devuelve su posición (-1 sin avisos)
export function cimaDe(lista) {
  if (!lista?.length) return -1;
  const i = lista.findIndex((a) => a.cima);
  return i >= 0 ? i : 0;
}

// Lo que dice el botón: cerrada, «Ver los 4 avisos»; abierta, «Recoger los avisos»
export const rotuloPila = (n, abierta) => (abierta ? 'Recoger los avisos' : `Ver los ${n} avisos`);

// Lo que hay debajo, por su nombre (sin el de encima): hasta «max» (dos: cabe sin cortarse), y «y N más» si quedan
export function debajoDe(nombres, iCima, max = 2) {
  const resto = (nombres || []).filter((x, i) => i !== iCima && x);
  if (!resto.length) return '';
  const ver = resto.slice(0, max);
  const mas = resto.length - ver.length;
  return ver.join(' · ') + (mas > 0 ? ` · y ${mas} más` : '');
}

// (tanda del fin de semana, 18/12/2026, «Hoy más corto») Como mucho tres avisos a la vez en Hoy. Cuentan los que solo
// cuentan algo (la pila entera, como uno; sin pila, cada uno) y los que piden algo (data-aviso="pide", con su prioridad
// en data-aviso-prio: cuanto más baja, antes). Los que solo cuentan algo no se esconden nunca (ya tienen su pila); de los
// que piden, se quedan a la vista los de más prioridad que quepan (al menos uno) y el resto espera debajo, en «Ver N
// avisos más». Con «Apilar los avisos» apagado, todo entero, como hasta ahora.
export const MAX_A_LA_VEZ = 3;
export const PRIO_PIDE = 50;
// piden: [{ prio }] en el orden de la pantalla; infos: cuántos huecos ocupan los que solo cuentan algo (0, 1 o 2).
// Devuelve las posiciones (en piden) de los que esperan
export function queEsperan(piden, infos = 0, max = MAX_A_LA_VEZ) {
  const caben = Math.max(1, max - Math.max(0, infos | 0));
  const orden = (piden || []).map((x, i) => ({ i, p: Number.isFinite(Number(x?.prio)) && x?.prio !== null && x?.prio !== '' ? Number(x.prio) : PRIO_PIDE }))
    .sort((a, b) => a.p - b.p || a.i - b.i);
  return new Set(orden.slice(caben).map((x) => x.i));
}
// Lo que dice el botón de los que esperan: «Ver 2 avisos más» (o «Ver 1 aviso más»); abierto, «Recoger los avisos»
export const rotuloMas = (n, abierta) => (abierta ? 'Recoger los avisos' : n === 1 ? 'Ver 1 aviso más' : `Ver ${n} avisos más`);
