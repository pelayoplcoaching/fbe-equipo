// (audios, 21/12/2026) El resumen en texto de las notas de voz (doc del proyecto «claude/propuesta-audios.md», A1 y A3): lo
// hace el propio iPhone (el reconocimiento de voz de Apple y Apple Intelligence; datos/ia-iphone.js). Aquí, lo que no
// depende de él: cuándo hace falta resumir, qué se le pide al modelo y cómo se limpia lo que devuelve.

// Una nota corta (hasta 30 palabras): su texto ya es el resumen
export const PALABRAS_SIN_RESUMEN = 30;
export const contarPalabras = (t) => (String(t || '').trim().match(/\S+/g) || []).length;
export const pideResumen = (t) => contarPalabras(t) > PALABRAS_SIN_RESUMEN;

export const INSTRUCCIONES_RESUMEN = 'Resumes notas de voz de un chat entre un entrenador de fuerza y su atleta. Escribe en español, en una o dos frases cortas, '
  + 'lo que dice la nota: primero lo importante (dolor o molestias, cómo ha ido el entreno, dudas, cambios de horario o de planes). '
  + 'Solo lo que se dice: no inventes nada, no des consejos, no saludes y no uses comillas.';
export const INSTRUCCIONES_VARIAS = 'Resumes notas de voz de un chat entre un entrenador de fuerza y su atleta. Te llegan varias, en orden. Escribe en español, '
  + 'en tres frases cortas como mucho, lo que dicen entre todas: primero lo importante (dolor o molestias, cómo ha ido el entreno, dudas, '
  + 'cambios de horario o de planes). Solo lo que se dice: no inventes nada, no des consejos, no saludes y no uses comillas.';

export const MAX_RESUMEN = 400;
// Lo que devuelve el modelo, sin «Resumen:», sin comillas alrededor y sin espacios de más (vacío: '')
export function limpiarResumen(r) {
  let t = String(r || '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(resumen|en resumen|la nota dice)\s*[:.-]\s*/i, '');
  t = t.replace(/^["\u00ab\u201c'](.*)["\u00bb\u201d']$/, '$1').trim();   // (comillas « » y “ ”, escritas con \u: el empaquetado va en ASCII)
  if (t.length > MAX_RESUMEN) t = `${t.slice(0, MAX_RESUMEN - 1).replace(/\s+\S*$/, '')}…`;
  return t;
}

// El texto para resumir varias juntas: «Nota 1 (0:45): …», en orden, hasta MAX_VARIAS letras (lo de más, fuera)
export const MAX_VARIAS = 6000;
const mmss = (s) => `${Math.floor((Number(s) || 0) / 60)}:${String(Math.round(Number(s) || 0) % 60).padStart(2, '0')}`;
export function textoVarias(notas) {
  let out = '';
  notas.forEach((n, i) => {
    const t = String(n?.texto || '').replace(/\s+/g, ' ').trim();
    if (!t) return;
    const linea = `Nota ${i + 1}${n.seg ? ` (${mmss(n.seg)})` : ''}: ${t}\n\n`;
    if (out.length + linea.length <= MAX_VARIAS) out += linea;
  });
  return out.trim();
}

// ¿Es una nota de voz del chat? (con su archivo de audio, sin eliminar)
export const esNotaVoz = (c) => !!c && !c.eliminado_en && !!c.archivo && (c.archivo.tipo === 'audio' || /^audio\//.test(c.archivo.mime || ''));
// Las notas de voz de la otra parte que aún no has escuchado, de la más antigua a la más reciente
export const vocesSinEscuchar = (mensajes, yo) => (mensajes || []).filter((c) => c.autor !== yo && esNotaVoz(c) && !c.escuchado_en && !c.pendiente)
  .sort((a, b) => Date.parse(a.creado_en) - Date.parse(b.creado_en));
