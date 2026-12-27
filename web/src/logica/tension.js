// (27/12/2026, encargo de Pelayo) «Tu tensión y tus analíticas»: se apuntan, se ven junto al entreno y salen en una hoja para su
// médico. LA APP NO INTERPRETA NADA: aquí no hay cortes, ni «normal», ni medias, ni colores según el número, ni avisos. Lo único que
// se mira de una cifra es que sea posible (para cazar una errata al escribirla). test/tension.test.mjs comprueba que, con otros
// números, todo lo que se dice es igual palabra por palabra.
import { sumarDias, lunesDe, diasEntre, desdeISO } from './fechas.js';

// ---------------------------------------------------------------- el permiso (aparte del de salud de siempre, que no nombra esto)
export const VERSION_PERMISO = 'apuntes-2026-12';
export const TEXTO_PERMISO = 'Doy mi consentimiento explícito para que Pelayo Fernández Cidón (FBE) guarde la tensión y las analíticas que yo apunte aquí, para verlas junto a mi entreno y poder enseñárselas a mi médico.';
export const QUE_HACE = 'La app guarda lo que apuntas y te lo enseña junto a tu entreno. No mira si está bien o mal, no avisa a nadie y no cambia tu plan: eso es cosa de tu médico.';
export const SI_TE_ENCUENTRAS_MAL = 'Aquí nadie está pendiente de lo que apuntas. Si te encuentras mal, llama a tu centro de salud o al 112.';

// ---------------------------------------------------------------- apuntar
const entero = (v) => { const t = String(v ?? '').trim(); return /^[0-9]{1,3}$/.test(t) ? Number(t) : null; };
const vacio = (v) => String(v ?? '').trim() === '';
const limpio = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const fechaVale = (f, hoy) => /^\d{4}-\d{2}-\d{2}$/.test(String(f || '')) && f >= '1990-01-01' && f <= hoy;
const FECHA_MAL = 'Pon el día: hoy o antes.';

export function tomaLimpia(d = {}, hoy) {
  if (!fechaVale(d.fecha, hoy)) return { error: FECHA_MAL };
  const alta = entero(d.sistolica), baja = entero(d.diastolica), pulso = entero(d.pulso);
  if (vacio(d.sistolica) || vacio(d.diastolica)) return { error: 'Faltan las dos cifras: la alta y la baja.' };
  if (alta == null || baja == null) return { error: 'Escribe las dos cifras con números enteros, como salen en el aparato.' };
  // (mucha gente la dice en centímetros: «doce ocho»)
  if (alta < 40 && baja < 20) return { error: 'Escríbela como sale en el aparato, en mmHg: «doce ocho» es 120 y 80.' };
  if (alta <= baja) return { error: 'La alta va primero y es mayor que la baja: mira si están cambiadas.' };
  if (alta > 300 || alta < 40 || baja > 200 || baja < 20) return { error: 'Una de las dos cifras no puede ser: mira si hay una errata.' };
  if (!vacio(d.pulso) && (pulso == null || pulso < 20 || pulso > 250)) return { error: 'El pulso no puede ser: mira si hay una errata.' };
  const hora = /^\d{2}:\d{2}/.test(String(d.hora || '')) ? String(d.hora).slice(0, 5) : null;
  return { fila: { fecha: d.fecha, hora, sistolica: alta, diastolica: baja, pulso, nota: limpio(d.nota, 200) || null } };
}

// Lo que se suele pedir, para no escribirlo: solo el nombre y la unidad más habitual (se puede cambiar). Nada de rangos: el suyo es
// el que pone su laboratorio.
export const GRUPOS_ANALITICA = [
  ['azucar', 'Azúcar', [['Glucosa', 'mg/dL'], ['Hemoglobina glicosilada (HbA1c)', '%']]],
  ['colesterol', 'Colesterol', [['Colesterol total', 'mg/dL'], ['Colesterol LDL', 'mg/dL'], ['Colesterol HDL', 'mg/dL'], ['Triglicéridos', 'mg/dL']]],
  ['rinon', 'Riñón', [['Creatinina', 'mg/dL'], ['Filtrado glomerular', 'mL/min/1,73 m²'], ['Sodio', 'mmol/L'], ['Potasio', 'mmol/L']]],
  ['higado', 'Hígado', [['GOT (AST)', 'U/L'], ['GPT (ALT)', 'U/L'], ['GGT', 'U/L']]],
  ['sangre', 'Sangre y hierro', [['Hemoglobina', 'g/dL'], ['Ferritina', 'ng/mL']]],
  ['vitaminas', 'Vitaminas', [['Vitamina D (25-OH)', 'ng/mL'], ['Vitamina B12', 'pg/mL']]],
  ['tiroides', 'Tiroides', [['TSH', 'mUI/L']]],
  ['musculo', 'Músculo', [['CK (creatina quinasa)', 'U/L']]],
];
export const MAX_VALORES = 60;
export const filasDeGrupo = (k) => (GRUPOS_ANALITICA.find((g) => g[0] === k)?.[2] || []).map(([n, u]) => ({ n, v: '', u, r: '' }));
// valores: [{ n, v, u, r }] tal como los escribe. Las filas sin valor no cuentan (vienen de tocar un grupo)
export function analiticaLimpia(d = {}, hoy) {
  if (!fechaVale(d.fecha, hoy)) return { error: FECHA_MAL };
  const con = (Array.isArray(d.valores) ? d.valores : []).map((x) => ({ n: limpio(x?.n, 60), v: limpio(x?.v, 20), u: limpio(x?.u, 20), r: limpio(x?.r, 40) })).filter((x) => x.v);
  if (!con.length) return { error: 'Apunta al menos un valor.' };
  if (con.some((x) => !x.n)) return { error: 'Hay un valor sin nombre: pon qué es.' };
  if (con.length > MAX_VALORES) return { error: `Como mucho, ${MAX_VALORES} valores por analítica.` };
  return { fila: { fecha: d.fecha, valores: con.map((x) => ({ n: x.n, v: x.v, ...(x.u ? { u: x.u } : {}), ...(x.r ? { r: x.r } : {}) })), nota: limpio(d.nota, 500) || null } };
}

// ---------------------------------------------------------------- leer
const porFecha = (a, b) => String(b.fecha).localeCompare(String(a.fecha)) || String(b.hora || '').localeCompare(String(a.hora || '')) || String(b.creado_en || '').localeCompare(String(a.creado_en || ''));
export const ordenar = (xs = []) => [...xs].sort(porFecha);
export const tensionTxt = (t) => `${t.sistolica}/${t.diastolica}`;
export const horaTxt = (t) => (t?.hora ? String(t.hora).slice(0, 5) : '');
export const valorTxt = (x) => [x.v, x.u].filter(Boolean).join(' ');
const clave = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// Cada valor, con el de la vez anterior que lo apuntó (solo lo que puso y cuándo: sin decir si sube o baja)
export function conAnterior(analitica, todas = []) {
  const antes = ordenar(todas).filter((a) => a.id !== analitica.id && a.fecha < analitica.fecha);
  return (analitica.valores || []).map((x) => {
    for (const a of antes) { const y = (a.valores || []).find((z) => clave(z.n) === clave(x.n)); if (y) return { ...x, antes: { v: valorTxt(y), fecha: a.fecha } }; }
    return { ...x, antes: null };
  });
}

// ---------------------------------------------------------------- junto al entreno
// sesiones: [{ fecha, nombre }] hechas
export function entrenoDeEseDia(fecha, sesiones = []) { return [...new Set(sesiones.filter((s) => s.fecha === fecha).map((s) => s.nombre).filter(Boolean))]; }
export const DIAS_ANTES = 14;
export function entrenoAntes(fecha, sesiones = []) {
  const de = sumarDias(fecha, -DIAS_ANTES);
  const xs = sesiones.filter((s) => s.fecha >= de && s.fecha <= fecha).map((s) => s.fecha).sort();
  const hubo = sesiones.some((s) => s.fecha < de);   // (si aún no usaba la app, no se dice «ninguna»: no se sabe)
  if (!xs.length) return hubo ? 'En las 2 semanas de antes no hay sesiones apuntadas.' : null;
  const d = diasEntre(xs[xs.length - 1], fecha);
  return `En las 2 semanas de antes, ${xs.length} ${xs.length === 1 ? 'sesión' : 'sesiones'}; la última, ${d === 0 ? 'ese mismo día' : d === 1 ? 'el día antes' : `${d} días antes`}.`;
}
// Sesiones por semana (de lunes a domingo) entre dos días
export function porSemanas(sesiones = [], desde, hasta) {
  const out = [];
  for (let l = lunesDe(desde); l <= hasta; l = sumarDias(l, 7)) { const f = sumarDias(l, 6); out.push({ lunes: l, n: sesiones.filter((s) => s.fecha >= l && s.fecha <= f).length }); }
  return out;
}

// ---------------------------------------------------------------- la gráfica: cada toma, una barra de la baja a la alta
export const VISTAS = [['12s', '12 semanas', 84], ['1a', '1 año', 365]];
export const diasDeVista = (v) => (VISTAS.find((x) => x[0] === v) || VISTAS[0])[2];
const minutos = (t) => { const [h, m] = (horaTxt(t) || '12:00').split(':').map(Number); return h * 60 + m; };
export function grafica(tomas = [], { desde, hasta }) {
  const total = diasEntre(desde, hasta) + 1;
  const xs = tomas.filter((t) => t.fecha >= desde && t.fecha <= hasta).map((t) => ({ ...t, x: (diasEntre(desde, t.fecha) + minutos(t) / 1440) / total })).sort((a, b) => a.x - b.x);
  if (!xs.length) return { puntos: [], min: 40, max: 160, marcas: [40, 80, 120, 160] };
  // (el eje, de 20 en 20 y por fuera de lo que ha apuntado: sale de sus cifras, no señala ninguna)
  let min = Math.floor((Math.min(...xs.map((t) => t.diastolica)) - 5) / 20) * 20, max = Math.ceil((Math.max(...xs.map((t) => t.sistolica)) + 5) / 20) * 20;
  if (min < 0) min = 0;
  const paso = max - min > 120 ? 40 : 20;
  if ((max - min) % paso) max += paso - ((max - min) % paso);
  const marcas = [];
  for (let v = min; v <= max; v += paso) marcas.push(v);
  return { puntos: xs, min, max, marcas };
}
export const sitioDeSemana = (lunes, { desde, hasta }) => { const total = diasEntre(desde, hasta) + 1; return [Math.max(0, diasEntre(desde, lunes)) / total, Math.min(total, diasEntre(desde, lunes) + 7) / total]; };

// ---------------------------------------------------------------- la hoja para su médico
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaMedico = (iso) => { const d = desdeISO(iso); return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
export const fechaTabla = (iso) => { const [a, m, d] = String(iso).slice(0, 10).split('-'); return `${d}/${m}/${a}`; };
export const TOPE_TOMAS = 40, TOPE_ANALITICAS = 4, SEMANAS_HOJA = 12;
export const PIE_HOJA = 'Lo he apuntado yo en la app de FBE. La app no lo ha interpretado ni comprobado.';
// pruebas: [{ nombre, valor, fecha }] (las de «Tus pruebas», si las tiene). Devuelve los bloques; textoHoja los pasa a texto y
// ui/hoja-medico.js los dibuja en un PDF
export function hojaMedico({ hoy, nombre = '', tomas = [], analiticas = [], sesiones = null, pruebas = [] } = {}) {
  const ts = ordenar(tomas), as = ordenar(analiticas).slice(0, TOPE_ANALITICAS);
  if (!ts.length && !as.length) return null;
  const bloques = [];
  const conHora = ts.some((t) => t.hora), conPulso = ts.some((t) => t.pulso != null), conNota = ts.some((t) => t.nota);
  if (ts.length) {
    const ver = ts.slice(0, TOPE_TOMAS);
    bloques.push({ k: 'tension', titulo: 'Tensión (mmHg)', cab: ['Día', conHora && 'Hora', 'Alta/baja', conPulso && 'Pulso', sesiones && 'Entreno ese día', conNota && 'Nota'].filter(Boolean),
      filas: ver.map((t) => [fechaTabla(t.fecha), conHora && (horaTxt(t) || '—'), tensionTxt(t), conPulso && (t.pulso != null ? String(t.pulso) : '—'), sesiones && (entrenoDeEseDia(t.fecha, sesiones).join(', ') || '—'), conNota && (t.nota || '')].filter((x) => x !== false && x != null)),
      texto: ver.map((t) => [`${fechaTabla(t.fecha)}${horaTxt(t) ? `, ${horaTxt(t)}` : ''}: ${tensionTxt(t)}`, t.pulso != null ? `pulso ${t.pulso}` : null, sesiones && entrenoDeEseDia(t.fecha, sesiones).length ? `ese día entrené: ${entrenoDeEseDia(t.fecha, sesiones).join(', ')}` : null, t.nota].filter(Boolean).join('; ')),
      pie: ts.length > ver.length ? `Son las ${TOPE_TOMAS} últimas; tengo ${ts.length - ver.length} más apuntadas.` : null });
  }
  for (const a of as) {
    const antes = sesiones ? entrenoAntes(a.fecha, sesiones) : null;
    const conRango = a.valores.some((x) => x.r);
    bloques.push({ k: 'analitica', titulo: `Analítica del ${fechaMedico(a.fecha)}`, cab: ['Valor', 'Resultado', conRango && 'Rango del laboratorio'].filter(Boolean),
      filas: a.valores.map((x) => [x.n, valorTxt(x), conRango && (x.r || '—')].filter((y) => y !== false)),
      texto: a.valores.map((x) => `${x.n}: ${valorTxt(x)}${x.r ? ` (rango del laboratorio: ${x.r})` : ''}`), pie: [antes, a.nota ? `Nota: ${a.nota}` : null].filter(Boolean).join(' ') || null });
  }
  if (sesiones?.length) {
    const desde = sumarDias(lunesDe(hoy), -7 * (SEMANAS_HOJA - 1));
    const semanas = porSemanas(sesiones, desde, hoy), total = semanas.reduce((s, x) => s + x.n, 0);
    if (total) bloques.push({ k: 'entreno', titulo: 'Entreno', semanas, texto: [], lineas: [`${total} ${total === 1 ? 'sesión hecha' : 'sesiones hechas'} en las últimas ${SEMANAS_HOJA} semanas. Por semana, de la más antigua a esta: ${semanas.map((x) => x.n).join(', ')}.`] });
  }
  if (pruebas.length) bloques.push({ k: 'pruebas', titulo: 'Pruebas físicas', cab: ['Prueba', 'Resultado', 'Día'], filas: pruebas.map((x) => [x.nombre, x.valor, fechaTabla(x.fecha)]), texto: pruebas.map((x) => `${x.nombre}: ${x.valor} (${fechaTabla(x.fecha)})`), pie: null });
  return { titulo: 'Mi tensión, mis analíticas y mi entreno', fecha: `Hoja del ${fechaMedico(hoy)}`, nombre: limpio(nombre, 80), bloques, pie: PIE_HOJA };
}
export function textoHoja(h) {
  if (!h) return '';
  const L = [h.titulo, h.nombre ? `Nombre: ${h.nombre}` : null, h.fecha, ''].filter((x) => x || x === '');
  for (const b of h.bloques) L.push(b.titulo, ...b.texto.map((x) => `- ${x}`), ...(b.lineas || []), ...(b.pie ? [b.pie] : []), '');
  L.push(h.pie);
  return L.filter((x, k) => !(x === '' && L[k - 1] === '')).join('\n');
}
