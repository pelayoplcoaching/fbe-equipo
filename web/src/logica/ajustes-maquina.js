// (24/12/2026, encargo de Pelayo) Los ajustes de cada máquina: el asiento, el respaldo, el rodillo… Los apunta el atleta una vez, se
// guardan por ejercicio y por sitio (en otro gimnasio son otros) y le salen cada día junto a la serie. Van en esencial_arbol (123),
// clave «ajustes:<ejercicio>», valor { <sitio>: { asiento: '4', …, otro: '…', n: 'nombre del sitio' } }. Los ven él y su coach.
import { normal } from './busqueda.js';
import { materialDeEjercicio } from './piezas.js';

// [clave, nombre, cómo se dice en una frase]
export const CAMPOS_AJUSTE = [
  ['asiento', 'Asiento', 'asiento'], ['respaldo', 'Respaldo', 'respaldo'], ['apoyo', 'Apoyo del pecho', 'apoyo del pecho'], ['rodillo', 'Rodillo', 'rodillo'], ['tope', 'Tope de salida', 'tope'], ['pies', 'Pies', 'pies'],
  ['altura', 'Altura de la polea', 'polea'], ['banco', 'Inclinación del banco', 'banco'], ['barra', 'Altura de la barra', 'barra'], ['topes', 'Topes de seguridad', 'topes'], ['agarre', 'Agarre', 'agarre'],
];
const ORDEN = CAMPOS_AJUSTE.map(([k]) => k), DE = Object.fromEntries(CAMPOS_AJUSTE.map(([k, n, f]) => [k, { nombre: n, frase: f }]));
export const nombreAjuste = (k) => DE[k]?.nombre || '';
export const LARGO_AJUSTE = 14, LARGO_OTRO = 80, MAX_SITIOS = 6, PREFIJO_AJUSTES = 'ajustes';
export const claveAjustes = (ejercicioId) => `${PREFIJO_AJUSTES}:${ejercicioId}`;

// Qué se ajusta en cada tipo de máquina del directorio (logica/maquinas.js)
const DE_TIPO = {};
for (const [tipos, campos] of [
  ['prensa prensa_sentado prensa_vertical hack pendulo vsquat', 'respaldo tope pies'], ['belt zancada pesomuerto encogimientos', 'tope pies'], ['legext curl_sentado curl_pierna', 'asiento respaldo rodillo tope'], ['curl_tumbado curl_pie', 'rodillo tope'],
  ['aductora abductora', 'asiento respaldo tope'], ['abductora_pie multihip patada', 'rodillo tope pies'], ['hipthrust reverse_hyper ghd', 'respaldo rodillo pies'], ['gemelo_pie gemelo burro', 'asiento pies'], ['gemelo_sentado tibial', 'rodillo pies'], ['gemelo_prensa', 'respaldo pies'],
  ['press_pecho press_inclinado press_declinado multipress press_hombro contractora inversa', 'asiento respaldo tope agarre'], ['laterales biceps triceps fondos', 'asiento respaldo agarre'], ['jalon asistidas', 'asiento rodillo agarre'], ['remo remo_alto remo_t', 'asiento apoyo agarre'], ['pullover', 'asiento tope'],
  ['crunch lumbar cuello', 'asiento rodillo tope'], ['torso', 'asiento tope'], ['viking jammer', 'agarre pies'], ['antebrazo', 'tope agarre'],
]) for (const t of tipos.split(' ')) DE_TIPO[t] = campos.split(' ');
// Y en cada pieza suelta
const DE_PIEZA = { polea: ['altura', 'agarre'], poleas2: ['altura', 'agarre'], jalon: ['rodillo', 'agarre'], remopolea: ['pies', 'agarre'], inclinable: ['banco'], declinado: ['banco'], bancopress: ['barra', 'agarre'], rack: ['barra', 'topes'], multipower: ['barra', 'topes', 'pies'], banco45: ['altura45'], hiper: ['altura45'], scott: ['asiento'] };
const MAX_CAMPOS = 5;

// Los campos de un ejercicio, en su orden; [] si no hay nada que ajustar (o no se sabe con qué se hace)
export function camposDe(ejercicio, lista) {
  const m = materialDeEjercicio(ejercicio, lista); if (!m) return [];
  const xs = new Set(m.opciones.flatMap((o) => [...o.tipos.flatMap((t) => DE_TIPO[t] || []), ...o.piezas.flatMap((p) => DE_PIEZA[p] || [])]).map((k) => (k === 'altura45' ? 'respaldo' : k)));
  return ORDEN.filter((k) => xs.has(k)).slice(0, MAX_CAMPOS);
}

// ---------- El sitio ----------
// lugar: 'gimnasio' | 'casa' | 'viaje' (el de la sesión); gim: «Tu gimnasio» o null → { clave, nombre }
export function sitioDe(lugar, gim) {
  if (lugar === 'casa' || lugar === 'viaje') return { clave: lugar, nombre: null };
  if (!gim?.nombre) return { clave: 'gimnasio', nombre: null };
  return { clave: gim.id || `mano:${normal(gim.nombre)}|${normal(gim.ciudad || '')}`.slice(0, 80), nombre: gim.nombre };
}

// ---------- Lo guardado ----------
const corto = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export function limpiarAjuste(d) {
  const out = {};
  for (const k of ORDEN) { const v = corto(d?.[k], LARGO_AJUSTE); if (v) out[k] = v; }
  const otro = corto(d?.otro, LARGO_OTRO); if (otro) out.otro = otro;
  return Object.keys(out).length ? out : null;
}
// Los de este ejercicio en ese sitio, o null. (Lo que apuntó antes de decir cuál es su gimnasio vale en el suyo hasta que lo cambie)
export function ajusteEn(valor, sitio) {
  if (!valor || !sitio) return null;
  return limpiarAjuste(valor[sitio.clave]) || (sitio.clave !== 'casa' && sitio.clave !== 'viaje' ? limpiarAjuste(valor.gimnasio) : null);
}
// El valor nuevo, con lo de ese sitio cambiado (d vacío: se quita); null si ya no queda nada
export function conAjuste(valor, sitio, d) {
  const { [sitio.clave]: _, ...resto } = valor || {}, x = limpiarAjuste(d);
  // (al decir cuál es su gimnasio, lo de antes pasa a ser de este: no se queda duplicado ni vuelve al quitarlo)
  if (sitio.clave !== 'casa' && sitio.clave !== 'viaje') delete resto.gimnasio;
  const otros = Object.entries(resto).filter(([, v]) => limpiarAjuste(v)).slice(-(MAX_SITIOS - 1));
  const out = Object.fromEntries([...otros, ...(x ? [[sitio.clave, { ...x, ...(sitio.nombre ? { n: corto(sitio.nombre, 60) } : {}) }]] : [])]);
  return Object.keys(out).length ? out : null;
}
// Lo de otros sitios, para copiarlo o recordarlo → [{ nombre, texto }]
export function enOtrosSitios(valor, sitio) {
  const NOMBRE = { casa: 'En casa', viaje: 'De viaje' };
  return Object.entries(valor || {}).filter(([k, v]) => k !== sitio?.clave && k !== 'gimnasio' && limpiarAjuste(v)).map(([k, v]) => ({ nombre: NOMBRE[k] || (v.n ? `En ${v.n}` : 'En otro gimnasio'), texto: textoAjuste(v) }));
}
// «asiento 4, respaldo 2, agarre ancho» (y lo que haya escrito además)
export function textoAjuste(d) {
  const x = limpiarAjuste(d); if (!x) return '';
  return [...ORDEN.filter((k) => x[k]).map((k) => `${DE[k].frase} ${x[k]}`), x.otro].filter(Boolean).join(', ');
}
// Para pintarlo dato a dato → [['Asiento', '4'], …]
export const datosAjuste = (d) => { const x = limpiarAjuste(d) || {}; return ORDEN.filter((k) => x[k]).map((k) => [DE[k].nombre, x[k]]); };
