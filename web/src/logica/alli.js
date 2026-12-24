// (24/12/2026, encargo de Pelayo) El material de cada ejercicio, unido al sitio donde entrena: qué le falta allí para cada uno y, al
// cambiar un ejercicio, primero los que puede hacer. El sitio: su gimnasio (lo que marcó en «Tu gimnasio»), casa o de viaje (lo de
// «¿Dónde entrenas hoy?»). Se mira en la lista escrita a mano (datos/material-ejercicios.json) y, si no está, en su nombre.
// Solo ordena y avisa: no cambia ningún ejercicio ni la programación, y lo que no se sabe no se dice.
import { imagenEjercicio } from './imagenes.js';
import { materialNecesario, NOMBRE_MATERIAL } from './material.js';
import { pideAlGimnasio, faltaDe } from './gimnasios.js';
import { materialDeEjercicio } from './piezas.js';
import { tipoMaquina } from './maquinas.js';

const POLEAS = ['polea', 'poleas2', 'jalon', 'remopolea'], BANCOS = ['banco', 'inclinable', 'declinado', 'bancopress'];
const lo = (k, xs) => Object.fromEntries(xs.map((x) => [x, k]));
// De una pieza, qué casilla de «Tu gimnasio» (las que cambian de uno a otro)
const AL_GIMNASIO = { trapbar: 'trapbar', safety: 'safety', rack: 'rack', banco45: 'banco45', multipower: 'multipower', ...lo('kettlebells', ['kettlebell', 'kettlebells']), ...lo('poleas', POLEAS) };
// Y qué material de casa o de viaje
const EN_CASA = { rack: 'rack', multipower: 'multipower', ...lo('barra', ['barra', 'barraz', 'trapbar', 'safety', 'landmine']), ...lo('mancuernas', ['mancuerna', 'mancuernas']), ...lo('kettlebells', ['kettlebell', 'kettlebells']),
  ...lo('gomas', ['goma', 'minigoma']), ...lo('banco', BANCOS), ...lo('dominadas', ['dominadas', 'paralelas']), ...lo('poleas', POLEAS), ...lo('maquinas', ['banco45', 'hiper', 'scott']) };
const unicas = (ops) => [...new Map(ops.map((o) => [[...o].sort().join('+'), o])).values()];

// Lo que pide un ejercicio a un gimnasio, como pideAlGimnasio: [] si nada que cambie de uno a otro; si no, opciones (vale con una)
export function pideAlli(e, lista) {
  const m = lista?.[imagenEjercicio(e)] ? materialDeEjercicio(e, lista) : null;
  if (!m) return pideAlGimnasio(e?.nombre);
  const ops = [];
  for (const o of m.opciones) {
    if (o.tipos.length) {
      const ks = [...new Set(o.tipos.map((t) => tipoMaquina(t)?.equipo).filter(Boolean))];
      // (una máquina que no está entre las casillas: no se sabe si la hay; si es la única manera, lo que diga su nombre)
      if (!ks.length) return m.opciones.length === 1 ? pideAlGimnasio(e?.nombre) : [];
      ops.push(...ks.map((k) => [k]));
    } else {
      // (con un banco de press, los soportes son suyos: no hace falta un rack)
      const ks = [...new Set(o.piezas.filter((p) => p !== 'rack' || !o.piezas.some((x) => BANCOS.includes(x))).map((p) => AL_GIMNASIO[p]).filter(Boolean))];
      if (!ks.length) return [];
      ops.push(ks);
    }
  }
  return unicas(ops);
}
// Lo que pide en casa o de viaje, como materialNecesario: por su nombre y, si no lo dice, por la lista; null si no se sabe
export function pideEnCasa(e, lista) {
  const n = materialNecesario(e?.nombre); if (n) return n;
  const m = lista?.[imagenEjercicio(e)] ? materialDeEjercicio(e, lista) : null; if (!m) return null;
  const ops = m.opciones.map((o) => (o.tipos.length ? ['maquinas'] : [...new Set(o.piezas.map((p) => EN_CASA[p]).filter(Boolean))]));
  return ops.some((o) => !o.length) ? [] : unicas(ops);
}

const y = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
// sitio: { tipo: 'gimnasio', hay } (hay: null si no lo ha marcado) o { tipo: 'casa' | 'viaje', material } → lo que le falta allí
// («péndulo», «barra y discos y rack»), o '' si puede hacerlo o no se sabe
export function faltaEn(e, lista, sitio) {
  if (!sitio) return '';
  if (sitio.tipo === 'gimnasio') return Array.isArray(sitio.hay) ? faltaDe(pideAlli(e, lista), sitio.hay) : '';
  const ops = pideEnCasa(e, lista); if (!ops?.length) return '';
  const faltan = ops.map((o) => o.filter((k) => !(sitio.material || []).includes(k))).sort((a, b) => a.length - b.length)[0];
  return y(faltan.map((k) => NOMBRE_MATERIAL[k].toLowerCase()));
}
// «En tu gimnasio no hay péndulo», «En casa no tienes poleas»; '' si puede
export function avisoSitio(e, lista, sitio, { coach = false } = {}) {
  const f = faltaEn(e, lista, sitio); if (!f) return '';
  return sitio.tipo === 'gimnasio' ? `${coach ? 'En su gimnasio no ha marcado' : 'En tu gimnasio no hay'} ${f}` : `${sitio.tipo === 'viaje' ? 'De viaje' : 'En casa'} no tienes ${f}`;
}
// Los que puede hacer allí, delante, sin cambiar el orden entre ellos → [{ x, falta }]
export function porSitio(xs, lista, sitio) {
  const con = (xs || []).map((x) => ({ x, falta: avisoSitio(x, lista, sitio) }));
  return [...con.filter((c) => !c.falta), ...con.filter((c) => c.falta)];
}
