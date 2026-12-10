// (4/12/2026, capítulo de esfuerzo, entrega de FBE Equipo) El esfuerzo en el editor del coach: lo que parece un despiste
// al publicar, la escalera de esfuerzo serie a serie y el esfuerzo de partida de un ejercicio nuevo, según su tipo.
// Todo avisa o propone: nada cambia la programación por su cuenta.
import { tipoDe } from './seleccion.js';
import { materialNecesario } from './material.js';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const fmt = (n) => String(n).replace('.', ',');

// El esfuerzo pautado, serie a serie, como RPE (quien pauta en RIR: 10 − RIR). Sin esfuerzo pautado, null en esa serie.
export function rpesPautados(p) {
  if (Array.isArray(p?.series_detalle) && p.series_detalle.length) {
    return p.series_detalle.map((x) => { const r = num(x?.rpe), i = num(x?.rir); return r != null ? r : i != null ? 10 - i : null; });
  }
  const n = Math.max(0, Math.round(num(p?.series) || 0));
  const r = num(p?.rpe_objetivo), i = num(p?.rir_objetivo);
  const uno = r != null ? r : i != null ? 10 - i : null;
  return Array.from({ length: n }, () => uno);
}

// Peso libre (barra, mancuernas, kettlebells) o guiado (máquina, polea, multipower), por el nombre del ejercicio.
// Si el nombre da a elegir («con barra/en máquina») o no se sabe, ninguno de los dos: no se avisa de lo que no se sabe.
const LIBRE = ['barra', 'mancuernas', 'kettlebells'];
const GUIADO = ['maquinas', 'poleas', 'multipower'];
export function comoSeCarga(nombre) {
  const req = materialNecesario(nombre);
  if (!req || !req.length) return null;
  const libre = req.every((op) => op.some((k) => LIBRE.includes(k)) && !op.some((k) => GUIADO.includes(k)));
  const guiado = req.every((op) => op.some((k) => GUIADO.includes(k)) && !op.some((k) => LIBRE.includes(k)));
  return libre ? 'libre' : guiado ? 'guiado' : null;
}

// ---------- «Antes de publicar»: cuatro avisos de esfuerzo ----------
// sesiones: [{ id, nombre }]; pautas: { [sesion_id]: [pauta] }; ejercicios: { id: { nombre, tipo, por_tiempo } }; foco: el
// de la semana; experiencia: la de su cuestionario ('ninguna', 'menos_1'…); atleta: su nombre de pila (o null)
// → [{ sesion, texto, pautaId, clave }] (los mismos campos que revisarSemana)
const EMPIEZA = ['ninguna', 'menos_1'];
export function avisosEsfuerzo({ sesiones = [], pautas = {}, ejercicios = {}, foco = null, experiencia = null, atleta = null } = {}) {
  const out = [];
  for (const s of sesiones || []) {
    let empezando = null;
    for (const p of pautas?.[s.id] || []) {
      const e = ejercicios?.[p?.ejercicio_id];
      if (!e || e.por_tiempo) continue;
      const rpes = rpesPautados(p);
      const dados = rpes.filter((r) => r != null);
      if (!dados.length) continue;
      const n = e.nombre || 'Un ejercicio';
      const tipo = tipoDe(e);
      const di = (clave, texto) => out.push({ sesion: s.nombre || '', pautaId: p.id ?? null, clave, texto });
      // 1. Un básico con todas sus series a 9 o más (fuera de una semana de evaluación o de peaking)
      if (tipo === 'basico' && dados.length === rpes.length && dados.every((r) => r >= 9) && foco !== 'evaluacion' && foco !== 'peaking') di('basico-alto', `${n}: todas las series a RPE 9 o más en un básico.`);
      // 2. Un ejercicio pequeño o de máquina a 6 o menos (fuera de descarga y de técnica)
      if (tipo !== 'basico' && (tipo === 'aislamiento' || comoSeCarga(e.nombre) === 'guiado') && dados.length === rpes.length && dados.every((r) => r <= 6) && foco !== 'descarga' && foco !== 'tecnica') di('pequeno-bajo', `${n}: a RPE 6 o menos, un ejercicio pequeño se queda corto.`);
      // 3. Un 10 en una serie que no es la última
      if (rpes.length > 1 && rpes.slice(0, -1).some((r) => r != null && r >= 10)) di('diez-antes', `${n}: un 10 antes de la última serie.`);
      // 4. Quien está empezando, a 9 o más con peso libre (una vez por sesión, en el primero que lo lleve)
      if (!empezando && EMPIEZA.includes(experiencia) && comoSeCarga(e.nombre) === 'libre' && dados.some((r) => r >= 9)) empezando = p;
    }
    if (empezando) out.push({ sesion: s.nombre || '', pautaId: empezando.id ?? null, clave: 'empezando', texto: `${atleta ? `${atleta} está` : 'Está'} empezando: RPE 9 o más con peso libre.` });
  }
  return out;
}

// ---------- «Esfuerzo en escalera»: el esfuerzo de cada serie, según el tipo de ejercicio ----------
// Con tres series, la del capítulo: básico 6-7-8, multiarticular 8-8,5-9, aislamiento 9-9-9 (o con la última a 10, si el
// coach lo elige). Con otras series: la primera abajo, la última arriba y las de en medio en el escalón intermedio; con
// dos, el intermedio y el de arriba; con una, el de arriba.
export const ESCALERA = { basico: [6, 7, 8], multiarticular: [8, 8.5, 9], aislamiento: [9, 9, 9] };
export function escalera(tipo, series, { limite = false } = {}) {
  const e = ESCALERA[tipo];
  const n = Math.round(Number(series) || 0);
  if (!e || !(n >= 1)) return null;
  const [abajo, medio, arriba] = e;
  const cima = limite && tipo === 'aislamiento' ? 10 : arriba;
  if (n === 1) return [cima];
  if (n === 2) return [medio, cima];
  return [abajo, ...Array.from({ length: n - 2 }, () => medio), cima];
}
export const textoEscalera = (lista) => (lista || []).map(fmt).join('-');
// La de un ejercicio de la biblioteca (lo que va por tiempo o no tiene tipo, sin escalera)
export const escaleraDe = (ejercicio, series, opciones) => (ejercicio?.por_tiempo ? null : escalera(tipoDe(ejercicio), series, opciones));

// ---------- El esfuerzo de partida de un ejercicio nuevo, según su tipo (decisión B del capítulo) ----------
export const RPE_PARTIDA = { basico: 8, multiarticular: 8.5, aislamiento: 9 };
export const rpePartida = (ejercicio) => (ejercicio?.por_tiempo ? null : RPE_PARTIDA[tipoDe(ejercicio)] ?? null);
