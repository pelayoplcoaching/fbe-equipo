// (A2 #11, 19/12/2026) El resumen de un hilo largo del muro, hecho en el iPhone con Apple Intelligence (datos/ia-iphone.js,
// `responder`). Aqui lo puro: cuando se ofrece, el texto que se le pasa al modelo (solo lo que ya ve quien lo pide) y como se
// lee lo que contesta. El resumen no se guarda en ningun sitio y no sale del movil.

// Desde cuantos comentarios con texto se ofrece
export const MIN_COMENTARIOS_RESUMEN = 8;
// Lo que se le pasa, como mucho (si el hilo es mas largo, se queda con lo ultimo y lo dice)
const MAX_TEXTO = 3500;

export const INSTRUCCIONES_HILO = [
  'Resumes una conversación del muro de un equipo de entrenamiento para alguien que no la ha leído.',
  'Contesta solo con estas líneas y nada más:',
  'idea: una frase corta con una idea de la conversación (entre una y cuatro líneas «idea:»)',
  'respuesta: si alguien preguntó algo y el coach u otra persona lo contestó, la respuesta en pocas palabras (como mucho una línea «respuesta:»)',
  'Usa solo lo que está escrito: no des consejos ni diagnósticos y no añadas cifras que no estén en el texto. Escribe en español.',
].join('\n');

const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const corta = (t, n) => { const s = limpio(t); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}\u2026` : s; };

// Los comentarios que cuentan: con texto, a la vista (ni ocultos ni pendientes de revision) y en orden
export function comentariosConTexto(comentarios = []) {
  return comentarios.filter((c) => c && !c.oculto && !c.retenido && !c.eliminado_en && limpio(c.texto).length > 0)
    .sort((a, b) => String(a.creado_en || '').localeCompare(String(b.creado_en || '')));
}
export const ofrecerResumen = (comentarios = []) => comentariosConTexto(comentarios).length >= MIN_COMENTARIOS_RESUMEN;

// «Publicación de Ana: …» y una linea por comentario («Coach: …», «Luis: …»). Si no cabe, lo ultimo
export function textoHilo(post, comentarios = []) {
  const nombre = (a) => (a?.coach ? 'Coach' : limpio(a?.nombre) || 'Alguien');
  const cab = `Publicación de ${nombre(post?.autor)}: ${corta(post?.texto, 600)}`;
  const lineas = comentariosConTexto(comentarios).map((c) => `${nombre(c.autor)}: ${corta(c.texto, 400)}`);
  let cuerpo = lineas;
  let total = cab.length + lineas.reduce((s, l) => s + l.length + 1, 0);
  let fuera = 0;
  while (total > MAX_TEXTO && cuerpo.length > 1) { total -= cuerpo[0].length + 1; cuerpo = cuerpo.slice(1); fuera++; }
  return [cab, ...(fuera ? [`(antes hubo ${fuera} comentarios más)`] : []), ...cuerpo].join('\n');
}

// { ideas: [frase], respuesta: frase | null } o null si no hay nada que valga. Una frase con cifras que no estan en el hilo,
// fuera (el modelo no se las puede inventar)
export function leerResumenHilo(respuesta, texto) {
  const cifras = new Set((String(texto || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.')));
  const vale = (f) => (String(f).match(/\d+(?:[.,]\d+)?/g) || []).every((x) => cifras.has(x.replace(',', '.')));
  const ideas = [];
  let resp = null;
  for (const linea of String(respuesta || '').split(/\n+/)) {
    const l = linea.trim().replace(/^[-\u2022*\u00b7]\s*/, '');
    let m = l.match(/^idea\s*:\s*(.+)$/i);
    if (m) { const f = corta(m[1], 200); if (f && vale(f) && ideas.length < 4 && !ideas.includes(f)) ideas.push(f); continue; }
    m = l.match(/^respuesta\s*:\s*(.+)$/i);
    if (m && !resp) { const f = corta(m[1], 200); if (f && vale(f) && !/^(ninguna|no hay|nada)\b/i.test(f)) resp = f; }
  }
  return ideas.length ? { ideas, respuesta: resp } : null;
}
