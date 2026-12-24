// (24/12/2026, encargo de Pelayo) El material de cada ejercicio, pieza a pieza: qué barra, qué banco, qué agarre… o en qué máquinas del
// directorio se hace. Está escrito uno a uno (scripts/material/material.txt) y se busca por la ilustración del ejercicio, que no cambia
// aunque Pelayo le cambie el nombre; en los que no la tienen, lo que se deduce de su nombre (logica/material.js). Solo informa.
import { imagenEjercicio } from './imagenes.js';
import { materialNecesario } from './material.js';
import { TIPOS_MAQUINA } from './maquinas.js';

// clave: [cómo se llama, su tipo en el directorio de máquinas (las que lo son)]. Su imagen, mat-<clave> (scripts/material/piezas.py)
export const PIEZAS = {
  barra: ['Barra olímpica'], discos: ['Discos'], barraz: ['Barra Z'], trapbar: ['Barra hexagonal'], safety: ['Safety bar'],
  mancuerna: ['Una mancuerna'], mancuernas: ['Mancuernas'], kettlebell: ['Una kettlebell'], kettlebells: ['Dos kettlebells'],
  landmine: ['Soporte landmine'], agarrev: ['Agarre estrecho'],
  goma: ['Goma larga'], minigoma: ['Goma corta'],
  banco: ['Banco plano'], inclinable: ['Banco inclinable'], declinado: ['Banco declinado'], bancopress: ['Banco con soportes'],
  banco45: ['Banco a 45 grados'], hiper: ['Banco de hiperextensiones'], scott: ['Banco predicador'],
  rack: ['Rack o jaula'], cajon: ['Cajón'], step: ['Step o escalón'], esterilla: ['Esterilla'], dominadas: ['Barra de dominadas'], paralelas: ['Paralelas'],
  rueda: ['Rueda abdominal'], deslizadores: ['Deslizadores'], cuna: ['Cuña, o dos discos pequeños'],
  polea: ['Polea', 'poleas'], poleas2: ['Dos poleas', 'poleas'], jalon: ['Polea de jalón', 'jalon'], remopolea: ['Polea de remo', 'remo_polea'],
  cuerda: ['Cuerda'], barrapolea: ['Barra corta de polea'], barrajalon: ['Barra larga de polea'], estribo: ['Agarre de una mano'], estribos: ['Dos agarres de una mano'], tobillera: ['Tobillera'],
  multipower: ['Multipower', 'smith'],
};
export const imagenPieza = (k) => ['mat', k].join('-');

// En qué máquinas del directorio se hace (el multipower y las poleas van como piezas)
export function tiposDeEjercicio(e) {
  const id = imagenEjercicio(e);
  return id ? TIPOS_MAQUINA.filter(([k, , , , img]) => k !== 'smith' && k !== 'poleas' && img.includes(id)).map(([k]) => k) : [];
}

// Lo que se deduce del nombre (los ejercicios que Pelayo añada sin ilustración)
const DEL_NOMBRE = { barra: ['barra', 'discos'], rack: ['rack'], banco: ['banco'], mancuernas: ['mancuernas'], kettlebells: ['kettlebell'], poleas: ['polea'], multipower: ['multipower', 'discos'], gomas: ['goma'], dominadas: ['dominadas'] };
function porNombre(nombre) {
  const m = materialNecesario(nombre); if (!m) return null;
  if (!m.length) return '-';
  const ops = m.filter((op) => !op.includes('maquinas')).map((op) => [...new Set(op.flatMap((k) => DEL_NOMBRE[k] || []))].join('+')).filter(Boolean);
  return ops.length ? ops.join('|') : null;
}

// → { opciones: [{ piezas: [clave…], tipos: [tipos de máquina] }], nota } (vale con una opción; sin piezas ni tipos: nada). null: no se sabe
export function materialDeEjercicio(e, lista) {
  const dicho = lista[imagenEjercicio(e)] || porNombre(e?.nombre); if (!dicho) return null;
  const i = dicho.indexOf(';'), que = i < 0 ? dicho : dicho.slice(0, i), nota = i < 0 ? null : dicho.slice(i + 1).trim();
  const opciones = que.split('|').map((op) => (op === 'M' ? { piezas: [], tipos: tiposDeEjercicio(e) } : { piezas: op === '-' ? [] : op.split('+'), tipos: [] }));
  return { opciones, nota };
}

// Las del directorio de esos tipos, con las que tienen foto delante y, la primera, la de su gimnasio si ha dicho cuál es (suyas: ids).
// Las fotos se reparten por marcas (una de cada, y vuelta a empezar), para que no salgan cinco seguidas de la misma
export function maquinasPara(x, tipos, suyas = []) {
  const todas = x.maquinas.filter((y) => y.tipos.some((t) => tipos.includes(t))), mias = todas.filter((y) => suyas.includes(y.id));
  const con = todas.filter((y) => y.foto && !mias.includes(y)), marcas = [...new Set(con.map((y) => y.marca))], filas = marcas.map((m) => con.filter((y) => y.marca === m)), fotos = [];
  for (let n = 0; fotos.length < con.length; n++) for (const f of filas) if (f[n]) fotos.push(f[n]);
  return { total: todas.length, vistas: [...mias, ...fotos] };
}
