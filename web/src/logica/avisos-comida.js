// (10/12/2026, nutricion, suelta 10; migracion 129) Los recordatorios de nutricion que enciende cada atleta: sus comidas, a
// la hora que elija para cada una (llega con lo que tiene ese dia en el menu, si aun no lo ha marcado), y pesarse, los dias
// y a la hora que elija (si ese dia no ha apuntado el peso; este solo se ofrece a quien consta que no tiene antecedente de
// trastorno de la conducta alimentaria: lo decide la base). Lo elegido vive en el arbol (123), clave 'comida:avisos':
// { comidas: { comida: '14:30' }, peso: { dias: [1, 3, 5], hora: '07:30' } } (dias: 1 = lunes ... 7 = domingo).
// Los avisos los crea la base (129): aqui solo se elige. Logica pura, probada en test/avisos-comida.test.mjs.
import { CLAVES_TOMA, NOMBRE_TOMA, ordenarTomas } from './comidas.js';

export const CLAVE_AVISOS = 'comida:avisos';
// La hora que se propone al encender cada comida (la cambia el)
export const HORA_COMIDA = { desayuno: '08:00', media_manana: '11:00', comida: '14:00', merienda: '17:30', cena: '21:00', recena: '22:30' };
export const HORA_PESO = '07:30';
export const DIAS_AVISO = [[1, 'L', 'lunes'], [2, 'M', 'martes'], [3, 'X', 'miércoles'], [4, 'J', 'jueves'], [5, 'V', 'viernes'], [6, 'S', 'sábado'], [7, 'D', 'domingo']];

const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
export const horaValida = (h) => HORA.test(String(h || ''));
const horaCorta = (h) => String(h || '').slice(0, 5);

// Lo guardado, limpio: { comidas: { toma: 'HH:MM' }, peso: { dias, hora } | null }
export function limpiarAvisos(v) {
  const comidas = {};
  const c = v && typeof v.comidas === 'object' && v.comidas ? v.comidas : {};
  for (const t of CLAVES_TOMA) if (horaValida(horaCorta(c[t]))) comidas[t] = horaCorta(c[t]);
  let peso = null;
  if (v && v.peso && typeof v.peso === 'object' && horaValida(horaCorta(v.peso.hora))) {
    const dias = [...new Set((Array.isArray(v.peso.dias) ? v.peso.dias : []).map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
    if (dias.length) peso = { dias, hora: horaCorta(v.peso.hora) };
  }
  return { comidas, peso };
}
export const hayAlgunAviso = (v) => { const x = limpiarAvisos(v); return Object.keys(x.comidas).length > 0 || !!x.peso; };
// Lo que se guarda: null si no queda ninguno (la fila se quita)
export function valorDeAvisos(v) {
  const x = limpiarAvisos(v);
  if (!hayAlgunAviso(x)) return null;
  return x.peso ? x : { comidas: x.comidas };
}

// Encender (con su hora de partida), apagar o cambiar la hora del aviso de una comida
export function conComida(v, toma, hora) {
  const x = limpiarAvisos(v);
  if (!CLAVES_TOMA.includes(toma)) return x;
  const comidas = { ...x.comidas };
  if (hora === null || hora === false) delete comidas[toma];
  else comidas[toma] = horaValida(hora) ? hora : (comidas[toma] || HORA_COMIDA[toma]);
  return { ...x, comidas };
}
// Encender el de pesarse (lunes, a su hora de partida), apagarlo, o cambiarle la hora
export function conPeso(v, cambio) {
  const x = limpiarAvisos(v);
  if (cambio === null || cambio === false) return { ...x, peso: null };
  const base = x.peso || { dias: [1], hora: HORA_PESO };
  return { ...x, peso: { dias: base.dias, hora: horaValida(cambio?.hora) ? cambio.hora : base.hora } };
}
// Poner o quitar un dia del de pesarse (el ultimo que queda no se quita: para eso esta el interruptor)
export function alternarDiaPeso(v, dia) {
  const x = limpiarAvisos(v);
  const d = Number(dia);
  if (!x.peso || !Number.isInteger(d) || d < 1 || d > 7) return x;
  const dias = x.peso.dias.includes(d) ? x.peso.dias.filter((n) => n !== d) : [...x.peso.dias, d].sort((a, b) => a - b);
  return dias.length ? { ...x, peso: { ...x.peso, dias } } : x;
}

const enFrase = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const sinCero = (h) => h.replace(/^0/, '');
// «Comida a las 14:00 y cena a las 21:00» / '' si no hay ninguno
export function textoComidas(v, tomas = CLAVES_TOMA) {
  const x = limpiarAvisos(v);
  const xs = ordenarTomas(Object.keys(x.comidas).filter((t) => tomas.includes(t))).map((t, i) => `${i === 0 ? NOMBRE_TOMA[t] : NOMBRE_TOMA[t].toLowerCase()} a las ${sinCero(x.comidas[t])}`);
  return enFrase(xs);
}
// «Lunes, miércoles y viernes a las 7:30» / «Todos los días a las 7:30» / ''
export function textoPeso(v) {
  const p = limpiarAvisos(v).peso;
  if (!p) return '';
  if (p.dias.length === 7) return `Todos los días a las ${sinCero(p.hora)}`;
  const nombres = p.dias.map((d) => DIAS_AVISO.find(([n]) => n === d)[2]);
  const frase = enFrase(nombres);
  return `${frase.charAt(0).toUpperCase()}${frase.slice(1)} a las ${sinCero(p.hora)}`;
}
// Las tomas que se ofrecen: las suyas y, ademas, las que tengan un aviso encendido (aunque ya no esten entre las suyas)
export function tomasConAviso(v, tomas = []) {
  const x = limpiarAvisos(v);
  return ordenarTomas([...new Set([...(tomas || []).filter((t) => CLAVES_TOMA.includes(t)), ...Object.keys(x.comidas)])]);
}
