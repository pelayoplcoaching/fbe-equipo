// (25/12/2026, encargo de Pelayo) «¿Qué máquina es esta?»: de lo que pone en su rótulo (lo que lee el iPhone de una foto, o lo que
// escribe quien la tiene delante) a los modelos del directorio que pueden ser. Solo compara palabras: no adivina por el aspecto. Si el
// rótulo no lleva la serie, salen los de todas y se elige por la foto.
import { normal } from './busqueda.js';

// (un cero o un uno en medio de una palabra es una «o» o una «l» mal leída: «TECHN0GYM»)
const llano = (t) => normal(t).replace(/(?<=[a-z]{2})0(?=[a-z])/g, 'o').replace(/(?<=[a-z]{2})1(?=[a-z])/g, 'l').replace(/[^a-z0-9]+/g, ' ').trim();
const palabras = (t) => llano(t).split(' ').filter(Boolean);
// Cómo escribe cada marca su nombre en la máquina
const MARCA = [['technogym', /\btechno ?gym\b/], ['hammer', /\bhammer( strength)?\b/], ['lifefitness', /\blife ?fitness\b/], ['matrix', /\bmatrix\b/], ['panatta', /\bpanatta\b/], ['precor', /\bprecor\b/],
  ['nautilus', /\bnautilus\b/], ['gym80', /\bgym ?80\b/], ['bodytone', /\bbody ?tone\b/], ['bh', /\bbh( fitness)?\b/]];
export const marcaDeTexto = (t) => { const n = ` ${llano(t)} `; return MARCA.find(([, re]) => re.test(n))?.[0] || null; };
// Lo que los rótulos abrevian o escriben de otra forma
const IGUALES = [['abduction', 'abductor'], ['adduction', 'adductor'], ['pulldown', 'pull', 'pulldowns'], ['biceps', 'bicep'], ['triceps', 'tricep'], ['pec', 'pectoral', 'pec'], ['delt', 'deltoid', 'delts', 'deltoids'], ['extension', 'ext', 'extensions'], ['abdominal', 'abdominals', 'ab'], ['press', 'presses'], ['calf', 'calves'], ['glute', 'gluteus', 'glutes'], ['ham', 'hamstring']];
const RAIZ = new Map(IGUALES.flatMap((xs) => xs.map((x) => [x, xs[0]])));
const raiz = (w) => RAIZ.get(w) || w;
const OPUESTAS = new Set(['abductor', 'adductor']);   // una letra las separa y son justo lo contrario
// Una letra de más, de menos o cambiada en las palabras largas: el lector se equivoca con el brillo del metal
function casi(a, b) {
  if (a === b) return true;
  if (OPUESTAS.has(a) && OPUESTAS.has(b)) return false;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
const VACIAS = new Set(['and', 'the', 'with', 'for', 'machine', 'series', 'de', 'la', 'y']);

// x: el directorio abierto (logica/maquinas.js); lineas: lo leído, renglón a renglón (o un texto). porCuantos: cuántos enseñar
// → { marca, leido, modelos: [los del directorio, del que más casa al que menos], seguro } (seguro: casa el código, o solo sale uno)
export function buscarPorRotulo(x, lineas, { max = 12 } = {}) {
  const ls = (Array.isArray(lineas) ? lineas : [lineas]).map((l) => String(l || '').trim()).filter(Boolean), leido = ls.join(' ');
  const marca = marcaDeTexto(leido), junto = llano(leido).replace(/ /g, ''), ws = [...new Set(palabras(leido).filter((w) => !VACIAS.has(w)).map(raiz))];
  if (!ws.length) return { marca, leido, modelos: [], seguro: false };
  const de = marca ? x.maquinas.filter((y) => y.marca === marca) : x.maquinas;
  // El código, si está a la vista («MG-PL70», «SRX57»): no hay más que mirar
  const cod = de.filter((y) => y.codigo && llano(y.codigo).replace(/ /g, '').length >= 4 && /\d/.test(y.codigo) && junto.includes(llano(y.codigo).replace(/ /g, '')));
  if (cod.length) return { marca, leido, modelos: cod.slice(0, max), seguro: cod.length === 1 };
  const puntos = de.map((y) => {
    const n = [...new Set(palabras(y.nombre).filter((w) => !VACIAS.has(w)).map(raiz))], s = palabras(y.serie || '').filter((w) => w.length > 3 || /\d/.test(w));
    const hay = n.filter((w) => ws.some((z) => casi(z, w))), serie = s.filter((w) => ws.some((z) => casi(z, w)));
    if (!hay.length) return null;
    const parte = hay.length / n.length;
    // De un nombre de dos palabras o más, tienen que estar casi todas: «row» suelto no dice cuál es
    if (parte < (n.length > 2 ? 0.6 : 1)) return null;
    return { y, p: parte * 10 + hay.length * 3 + (s.length ? (serie.length / s.length) * 4 : 0) - (n.length - hay.length) * 2 };
  }).filter(Boolean).sort((a, b) => b.p - a.p || (b.y.foto ? 1 : 0) - (a.y.foto ? 1 : 0));
  if (!puntos.length) return { marca, leido, modelos: [], seguro: false };
  // Los que se quedan lejos del primero sobran: con «leg press» leído entero, un «press» no pinta nada
  const mejor = puntos[0].p, modelos = puntos.filter((z) => z.p >= mejor - 5).slice(0, max).map((z) => z.y);
  return { marca, leido, modelos, seguro: modelos.length === 1 };
}
