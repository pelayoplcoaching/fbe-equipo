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
      if (x in CENTENAS && ultimo === null) { n += CENTENAS[x]; ultimo = 'c'; i++; continue; }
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
  let s = ` ${numerosEnCifras(texto)} `;
  let reps = null, kg = null, rpe = null;
  const quita = (m) => { s = s.replace(m, ' '); };
  // 1 · el esfuerzo (y se quita, para que su cifra no se tome por kilos o repeticiones)
  let m = s.match(/\b(?:rpe|r p e|erre pe e|esfuerzo|un esfuerzo de|a esfuerzo)\s*(?:de\s+)?(\d+(?:\.5)?)\b/);
  if (m) { rpe = Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\brir\s*(?:de\s+)?(\d)\b/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\b(?:me\s+)?(?:sobraba|sobraban|sobraron|sobro|sobra|sobran|quedaba|quedaban|quedaron|quedo)n?\s+(?:como\s+)?(\d)\b(?:\s+(?:mas|repeticiones?|reps))?/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && (m = s.match(/\b(\d)\s+en\s+(?:la\s+)?recamara\b/))) { rpe = 10 - Number(m[1]); quita(m[0]); }
  if (rpe == null && FALLO.test(s)) { rpe = 10; s = s.replace(FALLO, ' '); }
  // 2 · lo que lleva su unidad
  if ((m = s.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${KILOS}\\b`)))) { kg = Number(m[1]); quita(m[0]); }
  if (porTiempo) {
    if ((m = s.match(/(\d+)\s*(?:minutos|minuto|min)\b(?:\s+y\s+(\d+)\s*(?:segundos|seg|s)\b)?/))) { reps = Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0); quita(m[0]); }
    if (reps == null && (m = s.match(/(\d+)\s*(?:segundos|segundo|seg|s)\b/))) { reps = Number(m[1]); quita(m[0]); }
  }
  if (reps == null && (m = s.match(new RegExp(`(\\d+)\\s*${REPS}\\b`)))) { reps = Number(m[1]); quita(m[0]); }
  // 3 · «ocho con cien» (repeticiones con kilos) y «cien por ocho» (kilos por repeticiones)
  if (reps == null && kg == null && (m = s.match(/(\d+)\s+con\s+(\d+(?:\.\d+)?)\b/))) { reps = Number(m[1]); kg = Number(m[2]); quita(m[0]); }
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
