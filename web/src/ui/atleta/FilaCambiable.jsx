// (5/12/2026, belleza por capítulos, capítulo 5) Lo común de las filas de «Cambiar un ejercicio» y «Prepara tu gimnasio»:
// el pictograma de su movimiento, el punto de color de su músculo principal y el material de cada alternativa. Solo pinta.
import { Icono } from '../comunes.jsx';
import { PictoEjercicio } from '../Pictograma.jsx';
import { NOMBRE_GRUPO } from '../../logica/calculos.js';

const MATERIAL = [[/m[a\u00e1]quina/i, 'Máquina'], [/mancuerna/i, 'Mancuernas'], [/polea/i, 'Polea'], [/barra/i, 'Barra'], [/goma|banda/i, 'Goma'], [/kettlebell|pesa rusa/i, 'Kettlebell']];
export const materialDe = (nombre) => MATERIAL.find(([re]) => re.test(String(nombre || '')))?.[1] || null;

// (5.1 y 5.2) el pictograma de su movimiento y, debajo del nombre, su músculo principal con su color
export function PictoFila({ e }) {
  return <PictoEjercicio ejercicio={{ nombre: e.nombre, grupos_musculares: e.grupos || [], tipo: e.tipo || [] }} clase="fb5-picto" />;
}
export function MusculoFila({ e }) {
  const g = (e.grupos || [])[0];
  return g && NOMBRE_GRUPO[g] ? <span class="mini fb5-musc" data-g={g}>{NOMBRE_GRUPO[g]}</span> : null;
}
// (5.4) «En lugar de…», con el icono del cambio
export function EnLugarDe({ nombre }) {
  return <span class="mini terciario fb5-cambiado"><Icono n="intercambiar" width="14" height="14" style={{ flex: 'none', color: 'var(--morado)' }} />En lugar de {nombre}</span>;
}
// (5.8 y 5.9) una alternativa: su pictograma y su material
export function AltContenido({ a }) {
  return <><PictoEjercicio ejercicio={{ nombre: a.nombre, grupos_musculares: a.grupos || [], tipo: a.tipo || [] }} clase="fb5-picto-alt" /><span class="fb5-alt-n">{a.nombre}</span>{materialDe(a.nombre) && <span class="chip fb5-mat">{materialDe(a.nombre)}</span>}</>;
}
