// (IA del iPhone, 13/12/2026) «Dictar la serie»: de lo dicho («ocho con cien, me sobraba una») a lo que se apunta en la fila
// ({ reps, kg, rpe }; con los ejercicios por tiempo, reps son los segundos). Dos lectores:
//   · leerSerie: uno propio, sin IA, que sirve en cualquier móvil (y en la web).
//   · El modelo de Apple Intelligence del propio iPhone (INSTRUCCIONES_SERIE + leerRespuestaSerie), para frases más sueltas
//     o corregidas sobre la marcha («ocho… no, siete con cien»).
// Ninguna cifra sale de la nada (juntarSerie): lo que diga el modelo solo vale si esa cifra se ha dicho, y el esfuerzo si se
// ha dicho o sale de lo dicho («me sobraban dos» → 8). Nada se guarda solo: se rellena la fila y el atleta la marca.

const quitarTildes = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const UNIDADES = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CENTENAS = {
  cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400,
  cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700,
  setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};
const esPalabraNumero = (w) => w in UNIDADES || w in DECENAS || w in CENTENAS;

// «ochenta y dos y medio» → «82.5»; «cien» → «100»; «ochenta coma cinco» → «80.5»; «82,5» → «82.5». El resto, igual.
export function numerosEnCifras(texto) {
  let t = quitarTildes(texto).toLowerCase()
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\u00bd/g, '.5')
    .replace(/[\u00bf?\u00a1!;:"\u00ab\u00bb()]/g, ' ')
    .replace(/,/g, ' , ')
    .replace(/\s+/g, ' ')
    .trim();
  const w = t.split(' ');
  const out = [];
  let i = 0;
  while (i < w.length) {
    if (!esPalabraNumero(w[i])) {
      // «82 y medio», «100 y media»
      if (/^\d+(\.\d+)?$/.test(w[i]) && w[i + 1] === 'y' && /^medi[oa]$/.test(w[i + 2] || '')) { out.push(String(Number(w[i]) + 0.5)); i += 3; continue; }
      out.push(w[i]); i++; continue;
    }
    // c: centena («ciento»), d: decena («ochenta»), y: «ochenta y…», u: unidad o de 10 a 29 (cierra el número)
    let n = 0;
    let ultimo = null;
    while (i < w.length) {
      const x = w[i];
      if (x in CENTENAS && ultimo === null) { n += CENTENAS[x]; i++; if (x === 'cien') break; ultimo = 'c'; continue; }   // («cien» cierra el número: 108 es «ciento ocho», y «cien ocho con cien» son dos series)
      if (x in DECENAS && (ultimo === null || ultimo === 'c')) { n += DECENAS[x]; ultimo = 'd'; i++; continue; }
      if (x === 'y' && ultimo === 'd' && (w[i + 1] in UNIDADES) && UNIDADES[w[i + 1]] >= 1 && UNIDADES[w[i + 1]] <= 9) { ultimo = 'y'; i++; continue; }
      if (x in UNIDADES && (ultimo === null || ultimo === 'c' || (ultimo === 'y' && UNIDADES[x] <= 9))) { n += UNIDADES[x]; ultimo = 'u'; i++; continue; }
      break;
    }
    // «y medio», «coma cinco», «punto cinco»
    if (w[i] === 'y' && /^medi[oa]$/.test(w[i + 1] || '')) { n += 0.5; i += 2; } else if ((w[i] === 'coma' || w[i] === 'punto') && (w[i + 1] in UNIDADES || /^\d$/.test(w[i + 1] || ''))) {
      const d = w[i + 1] in UNIDADES ? UNIDADES[w[i + 1]] : Number(w[i + 1]);
      if (d < 10) { n = Number(`${n}.${d}`); i += 2; }
    }
    out.push(String(n));
  }
  return out.join(' ').replace(/ , /g, ', ').replace(/\s+/g, ' ').trim();
}

// Las cifras que se han dicho (para que el modelo no se invente ninguna)
export const cifrasDichas = (texto) => (numerosEnCifras(texto).match(/\d+(?:\.\d+)?/g) || []).map(Number);

const KILOS = '(?:kilos|kilo|kg|kgs|kilogramos|libras|libra|lb|lbs)';
const REPS = '(?:repeticiones|repeticion|reps|rep|veces)';
const FALLO = /\bal fallo\b|no (?:me )?salia (?:ni )?otra|no (?:me )?salio (?:ni )?otra|no podia (?:hacer )?(?:ni )?(?:una )?mas|ni una mas|no me quedaba (?:ninguna|nada)|no me sobraba (?:ninguna|nada)/;

const redondeoMedio = (x) => Math.round(x * 2) / 2;
export function validar({ reps = null, kg = null, rpe = null } = {}, { porTiempo = false, libras = false } = {}) {
  const r = {};
  if (Number.isFinite(reps) && reps > 0 && reps <= (porTiempo ? 900 : 100) && Number.isInteger(reps)) r.reps = reps;
  if (Number.isFinite(kg) && kg >= 0 && kg <= (libras ? 1100 : 500)) r.kg = Math.round(kg * 100) / 100;
  if (Number.isFinite(rpe) && rpe >= 5 && rpe <= 10 && redondeoMedio(rpe) === rpe) r.rpe = rpe;
  return r;
}

// El lector propio. { reps?, kg?, rpe? } (vacío si no entiende nada)
export function leerSerie(texto, { porTiempo = false, libras = false } = {}) {
  // (21/12/2026, banco de frases) «un single» es una repetición; «22 con 5», 22,5; «con mancuernas de 30», con 30
  let s = ` ${numerosEnCifras(texto)} `.replace(/\b(?:1 )?single\b/g, '1').replace(/\b(con \d+) con (5|25|75)\b/g, '$1.$2').replace(/\bcon (?:mancuernas|mancuerna|discos|disco|barra) de (\d)/g, 'con $1');
  let reps = null, kg = null, rpe = null;
  const quita = (m) => { s = s.replace(m, ' '); };
  // 1 · el esfuerzo (y se quita, para que su cifra no se tome por kilos o repeticiones)
  let m = s.match(/\b(?:rpe|r p e|erre pe e|esfuerzo|un esfuerzo de|a esfuerzo)\s*(?:de\s+)?(\d+(?:\.5)?)\b/);
  if (m) { rpe = Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\brir\s*(?:de\s+)?(\d)\b/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\b(?:me\s+)?(?:sobraba|sobraban|sobraron|sobro|sobra|sobran|quedaba|quedaban|quedaron|quedo)n?\s+(?:como\s+)?(\d)\b(?:\s+(?:mas|repeticiones?|reps))?/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\b(\d)\s+en\s+(?:la\s+)?recamara\b/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && FALLO.test(s)) { rpe = 10; s = s.replace(FALLO, ' '); }
  // (un rango, «ocho a diez repeticiones», no es lo que ha hecho)
  s = s.replace(new RegExp(`\\b(?:de |entre )?\\d+ (?:a|y) \\d+ ${REPS}\\b`), ' ');
  // 2 · lo que lleva su unidad
  if ((m = s.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${KILOS}\\b`)))) { kg = Number(m[1]); quita(m[0]); }
  // «sin peso», «con el peso corporal»: 0 kilos
  if (kg == null && (m = s.match(/\bsin (?:peso|lastre|carga|kilos)\b|\b(?:con (?:el |mi )?)?peso corporal\b/))) { kg = 0; quita(m[0]); }
  if (porTiempo) {
    if ((m = s.match(/(\d+)\s*(?:minutos|minuto|min)\b(?:\s+y\s+(\d+)\s*(?:segundos|seg|s)\b)?/))) { reps = Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0); quita(m[0]); }
    if (reps == null && (m = s.match(/(\d+)\s*(?:segundos|segundo|seg|s)\b/))) { reps = Number(m[1]); quita(m[0]); }
  }
  if (reps == null && (m = s.match(new RegExp(`(\\d+)\\s*${REPS}\\b`)))) { reps = Number(m[1]); quita(m[0]); }
  // 3 · «ocho con cien» (repeticiones con kilos) y «cien por ocho» (kilos por repeticiones)
  if (reps == null && kg == null && (m = s.match(/(\d+)\s+con\s+(\d+(?:\.\d+)?)\b/))) { reps = Number(m[1]); kg = Number(m[2]); quita(m[0]); }
  // («ocho a cien»; «de 8 a 10» es un rango, no una serie)
  if (reps == null && kg == null && !/\b(?:de|entre)\s+\d+\s+a\s/.test(s) && (m = s.match(/(\d+)\s+a\s+(\d+(?:\.\d+)?)\b/)) && Number(m[2]) >= 15 && Number(m[2]) > Number(m[1])) { reps = Number(m[1]); kg = Number(m[2]); quita(m[0]); }
  if (reps == null && kg == null && (m = s.match(/(\d+(?:\.\d+)?)\s*(?:por|x|\u00d7)\s*(\d+)\b/))) { kg = Number(m[1]); reps = Number(m[2]); quita(m[0]); }
  // 4 · una sola cifra suelta que falte: con los kilos ya dichos, las repeticiones (o los segundos), y al revés
  const sueltas = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (sueltas.length === 1) {
    const x = sueltas[0];
    if (reps == null && (kg != null || porTiempo) && Number.isInteger(x) && x <= (porTiempo ? 900 : 50)) reps = x;
    else if (kg == null && reps != null && !porTiempo) kg = x;
  }
  return validar({ reps, kg, rpe }, { porTiempo, libras });
}

// (21/12/2026) Varias series seguidas: «8 con 100, 8 con 100 y 7 con 100», «8, 8 y 7 con 100», «3 series de 10 con 40» o
// «100 por 8, 100 por 7». [{ reps, kg?, rpe? }] (dos o más) o [] si es una sola (o no se entiende, o se corrige al hablar:
// «8, no, 7 con 100» es una sola serie, que lee leerSerie). El esfuerzo, el que se diga en cada una; dicho al final de una
// lista de repeticiones («8, 8 y 7 con 100, esfuerzo 9»), solo en la última, que es la que lo lleva. Como mucho, 12.
const CORRIGE = /\b(no|perdon|digo|espera|mejor dicho|quiero decir)\b/;
export const MAX_SERIES_DICTADAS = 12;
export function leerSeries(texto, { porTiempo = false, libras = false } = {}) {
  const t = numerosEnCifras(texto).replace(FALLO, ' rpe 10 ').replace(/\b(?:luego|despues|a continuacion|la (?:primera|segunda|tercera|cuarta|quinta|ultima)|y otra(?: serie)?(?: de)?|otra(?: serie)?(?: de)?)\b/g, ' , ').replace(/\s+/g, ' ').trim();
  if (CORRIGE.test(t.replace(/\bno me (?:quedaba|sobraba|salia|salio)\b/g, ' '))) return [];
  const opciones = { porTiempo, libras };
  const vale = (l) => (l.length >= 2 && l.length <= MAX_SERIES_DICTADAS && l.every((x) => x.reps != null) ? l : []);
  // «100 por 5, 3 series» (o «en las 3 series»): lo mismo dicho al revés
  const rev = t.match(/^(.*\d.*?)[\s,]+(?:en )?(?:las |mis )?(\d{1,2}) series(?: iguales)?[\s,.]*$/);
  if (rev && !/\bseries\b/.test(rev[1]) && Number(rev[2]) >= 2) return leerSeries(`${rev[2]} series de ${rev[1]}`, opciones);
  // «3 series de 10 con 40» (todas iguales)
  const m = t.match(/\b(\d{1,2}) series (?:de )?(.+)$/);
  if (m && Number(m[1]) >= 2 && Number(m[1]) <= MAX_SERIES_DICTADAS && !/\bseries\b/.test(m[2])) {
    // «4 series de 8 con 60, 60, 62,5 y 65»: los kilos de cada una (tienen que ser tantos como series)
    const l = m[2].match(/^(\d{1,2})\s*(?:repeticiones|reps)?\s+con\s+(\d[\d.]*(?:\s*(?:,|y)\s*\d[\d.]*)+)\s*(?:kilos|kilo|kg|kgs|libras|lb|lbs)?$/);
    if (l) { const kgs = l[2].split(/\s*(?:,|y)\s*/).map(Number); return kgs.length === Number(m[1]) ? vale(kgs.map((kg) => validar({ reps: Number(l[1]), kg }, opciones))) : []; }
    const una = leerSerie(m[2].replace(/^de\s+/, ''), opciones);
    const reps = una.reps ?? (porTiempo ? null : Number(m[2].match(/^(\d{1,2})\b/)?.[1]) || null);
    if (reps != null && !/^\d+\s*(,|y)\s*\d/.test(m[2])) return vale(Array.from({ length: Number(m[1]) }, () => ({ ...una, reps })));
  }
  // Cada «8 con 100» o «100 por 8» (también sin comas, como lo escribe el dictado): su trozo llega hasta el siguiente
  const PAREJA = /(\d+)\s*(?:repeticiones|repeticion|reps|rep)?\s+(?:con|a)\s+(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:kilos|kilo|kg|kgs|libras|lb|lbs)?\s*(?:por|x|\u00d7)\s*(\d+)/g;
  const parejas = porTiempo ? [] : [...t.matchAll(PAREJA)];
  const sueltas = (s) => s.replace(/\b(?:repeticiones|repeticion|reps|rep|segundos|segundo|seg|s)\b/g, ' ').split(/\s*(?:,|\by\b)\s*/).map((x) => x.trim()).filter(Boolean);
  const enteras = (s) => { const p = sueltas(s); return p.length && p.every((x) => /^\d{1,3}$/.test(x)) ? p.map(Number) : null; };
  if (parejas.length >= 1) {
    const out = [];
    const antes = enteras(t.slice(0, parejas[0].index)) || [];
    parejas.forEach((p, i) => {
      const fin = i + 1 < parejas.length ? parejas[i + 1].index : t.length;
      const una = leerSerie(t.slice(p.index, fin).replace(p[0], ' '), opciones);   // (de lo que sigue, solo el esfuerzo)
      const pareja = p[1] != null ? { reps: Number(p[1]), kg: Number(p[2]) } : { reps: Number(p[4]), kg: Number(p[3]) };
      // «8, 8 y 7 con 100»: las de antes llevan los mismos kilos
      if (i === 0) for (const r of antes) out.push(validar({ reps: r, kg: pareja.kg }, opciones));
      const s = validar({ ...pareja, rpe: una.rpe ?? null }, opciones);
      // «8 con 100, 8 y 7»: las de después, también
      const cola = t.slice(p.index + p[0].length, fin).replace(/^\s*(?:kilos|kilo|kg|kgs|libras|lb|lbs)\b/, '').replace(/^\s*,?\s*/, '');
      out.push(s);
      if (una.rpe == null) for (const r of enteras(cola) || []) out.push(validar({ reps: r, kg: pareja.kg }, opciones));
    });
    return vale(out);
  }
  // Sin kilos («10, 10 y 8») o por tiempo («30, 30 y 25 segundos»)
  const solas = enteras(t);
  return solas && solas.length >= 2 ? vale(solas.map((r) => validar({ reps: r }, opciones))) : [];
}

// Lo que se le dice al modelo del iPhone (va desde aquí para poder afinarlo sin otra versión de la tienda)
export function instruccionesSerie({ porTiempo = false, libras = false } = {}) {
  const r = porTiempo ? 'segundos' : 'repeticiones';
  const k = libras ? 'libras' : 'kilos';
  return [
    'Eres un ayudante que apunta series de gimnasio en una app.',
    'El usuario ha dicho en voz alta cómo le ha ido una serie. Contesta solo con estas tres líneas, sin nada más:',
    `${r}: N`,
    `${k}: N`,
    'esfuerzo: N',
    `Pon ? si no lo dice. ${porTiempo ? 'Los segundos que ha aguantado' : 'Las repeticiones'} y los ${k}, solo si los dice.`,
    'El esfuerzo va de 6 a 10 (10: no le salía otra; 9: le sobraba una; 8: le sobraban dos; 7: tres); ponlo solo si dice el esfuerzo, el RPE o cuántas le sobraban.',
    'Si se corrige mientras habla, vale lo último que dice. No inventes cifras.',
  ].join('\n');
}

// «repeticiones: 8 / kilos: 100 / esfuerzo: 9» → { reps, kg, rpe } (lo que no tenga esa forma, fuera)
export function leerRespuestaSerie(t, { porTiempo = false, libras = false } = {}) {
  const r = {};
  for (const linea of String(t || '').split(/\n+/)) {
    const m = quitarTildes(linea).toLowerCase().match(/^\W*(repeticiones|segundos|kilos|libras|esfuerzo)\W*[:=]\s*(\d+(?:[.,]\d+)?)/);
    if (!m) continue;
    const v = Number(m[2].replace(',', '.'));
    if (m[1] === 'repeticiones' || m[1] === 'segundos') r.reps = v;
    else if (m[1] === 'kilos' || m[1] === 'libras') r.kg = v;
    else r.rpe = v;
  }
  return validar(r, { porTiempo, libras });
}

// Lo del modelo, solo con cifras dichas; lo que falte o no valga, del lector propio
export function juntarSerie(texto, delModelo, propio) {
  const dichas = cifrasDichas(texto);
  const dicha = (x) => dichas.some((d) => Math.abs(d - x) < 1e-9);
  const out = { ...(propio || {}) };
  const m = delModelo || {};
  if (m.reps != null && dicha(m.reps)) out.reps = m.reps;
  if (m.kg != null && dicha(m.kg)) out.kg = m.kg;
  if (m.rpe != null && (dicha(m.rpe) || dichas.some((d) => Number.isInteger(d) && d <= 4 && 10 - d === m.rpe) || (m.rpe === 10 && FALLO.test(` ${numerosEnCifras(texto)} `)))) out.rpe = m.rpe;
  return out;
}

export const algoEntendido = (r) => !!r && (r.reps != null || r.kg != null || r.rpe != null);
