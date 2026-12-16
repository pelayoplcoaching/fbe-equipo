// (IA del iPhone, tercera tanda, 14/12/2026) «Cuéntale a tu coach cómo ha ido»: la nota que el atleta dicta al terminar la
// sesión, en limpio. El modelo del iPhone quita muletillas y repeticiones y pone la puntuación; aquí se comprueba que no
// añade nada (ni palabras ni cifras nuevas), que no quita lo que cuenta y que no se pierde ningún «no». Si algo falla, se
// queda la del atleta. Él la ve antes de guardarla.
import { llano, palabrasDe, raiz, soloLoDicho } from './ia-texto.js';

export const INSTRUCCIONES_NOTA = [
  'Te paso una nota que un atleta ha dictado al terminar su entrenamiento, para su entrenador. Déjala en limpio: quita',
  'muletillas (eh, bueno, pues, o sea, vale), palabras repetidas y frases a medias, y pon bien los puntos, las comas y las',
  'mayúsculas. Usa sus mismas palabras y escribe en primera persona, como él. No añadas nada que no diga, no cambies',
  'cifras, ejercicios ni sensaciones, no quites nada de lo que cuenta, no contestes y no des consejos. Devuelve solo la nota.',
].join(' ');

// ¿Merece la pena? Una nota con algo dentro (unas cuantas palabras)
export const merecePulir = (t) => String(t || '').trim().length >= 40 && palabrasDe(t).length >= 6;

// Los «no» y compañía, sin contar los repetidos seguidos («no, no»)
const NEG = /\b(no|nunca|ni|sin|tampoco|nada)\b/g;
const negaciones = (t) => (llano(t).replace(/\b(no|nunca|ni|nada)([\s,.]+\1\b)+/g, '$1').match(NEG) || []).length;

// La nota limpia, o null si no se puede usar (o si sale igual)
export function notaEnLimpio(salida, entrada) {
  const s = String(salida || '').trim().replace(/^["\u00ab\u201c]+|["\u00bb\u201d]+$/g, '').replace(/^nota\s*:\s*/i, '').trim();
  const e = String(entrada || '').trim();
  if (!s || !e) return null;
  if (!soloLoDicho(s, e, { umbral: 0.9, largo: 1.1 })) return null;
  // Lo que cuenta sigue ahí: al menos tres de cada cuatro palabras con contenido
  const suyas = [...new Set(palabrasDe(e).filter((w) => w.length >= 4).map(raiz))];
  const quedan = new Set(palabrasDe(s).map(raiz));
  if (suyas.length && suyas.filter((r) => quedan.has(r)).length / suyas.length < 0.75) return null;
  if (negaciones(s) < negaciones(e)) return null;
  if (llano(s).replace(/[^a-z0-9]/g, '') === llano(e).replace(/[^a-z0-9]/g, '')) return null;
  return s.slice(0, 2000);
}
