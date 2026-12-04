// (4/12/2026, capítulo de volumen, FBE Equipo) «Especializar un músculo», contra la base: se guarda en lo que el árbol
// recuerda de cada atleta (tabla de la migración 123), con la clave 'especial:<músculo>'. Fuera del arranque. Sin la 123,
// todo contesta vacío y la herramienta no se ofrece.
import { hay123, estadosArbol, guardarArbol } from './api-arbol.js';
import { PREFIJO, claveEspecial, especiales, valeEspecial } from '../logica/especializar.js';

export const sePuede = (b) => hay123(b);
// Las de un atleta: [{ grupo, antes, objetivo, pct, semanas, desde, hasta }]
export const deAtleta = async (b, atletaId) => (atletaId ? especiales(await estadosArbol(b, atletaId, PREFIJO)) : []);
// Apunta una (plan: lo que da planEspecial). → true si quedó guardada
export async function poner(b, atletaId, plan) {
  if (!valeEspecial(plan)) return false;
  const { grupo, ...valor } = plan;
  return guardarArbol(b, atletaId, claveEspecial(grupo), valor);
}
export const quitar = (b, atletaId, grupo) => guardarArbol(b, atletaId, claveEspecial(grupo), null);
