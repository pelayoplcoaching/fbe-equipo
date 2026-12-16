// (Tanda de diciembre, 14/12/2026) Lo que lee en voz alta la app de iPhone (ui/escuchar.js, Lectura.swift): una guía, un
// apunte o un protocolo, en partes (cada parte se puede saltar desde la pantalla de bloqueo). Solo el texto tal cual: sin
// las marcas de negrita, sin enlaces ni direcciones, sin tablas ni vídeos (no se pueden escuchar) y sin añadir nada.

// Sin las marcas de la guía (**negrita**), los enlaces de Markdown ([texto](url): queda el texto) ni direcciones sueltas
export function textoLimpio(x) {
  return String(x || '')
    .replace(/\[([^\]]{1,200})\]\((?:https?:\/\/|\/)[^)\s]{1,500}\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\*\*/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}
const conPunto = (t) => (t && !/[.!?:\u2026\u00bb"]$/.test(t) ? `${t}.` : t);

// Los bloques de una guía (logica/guias.js, bloquesDe) en texto: párrafos, subtítulos, citas, listas y cajas
export function textoDeBloques(bloques = []) {
  const out = [];
  for (const b of Array.isArray(bloques) ? bloques : []) {
    if (!b || typeof b !== 'object') continue;
    if (b.t === 'p' || b.t === 'cita') { const t = textoLimpio(b.x); if (t) out.push(t); }
    else if (b.t === 'h') { const t = textoLimpio(b.x); if (t) out.push(conPunto(t)); }
    else if (b.t === 'ul' || b.t === 'ol') { for (const x of b.xs || []) { const t = textoLimpio(x); if (t) out.push(conPunto(t)); } }
    else if (b.t === 'caja') { const t = textoLimpio(b.titulo); if (t) out.push(conPunto(t)); const d = textoDeBloques(b.bloques); if (d) out.push(d); }
    // (las tablas y los vídeos no se leen)
  }
  return out.join('\n');
}

// Una guía ya preparada para leer (guiaParaLeer): la entrada, cada sección y las ideas clave
export function partesDeGuia(g) {
  if (!g) return [];
  const partes = [];
  const entrada = [textoLimpio(g.entrada), textoLimpio(g.cita)].filter(Boolean).join('\n');
  if (entrada) partes.push({ titulo: '', texto: entrada });
  for (const s of g.secciones || []) {
    const texto = [textoLimpio(s.subtitulo), textoDeBloques(s.bloques)].filter(Boolean).join('\n');
    if (texto || s.titulo) partes.push({ titulo: textoLimpio(s.titulo), texto });
  }
  const ideas = (g.ideas || []).map((i) => [conPunto(textoLimpio(i.titulo)), textoLimpio(i.x)].filter(Boolean).join(' ')).filter(Boolean);
  if (ideas.length) partes.push({ titulo: 'Para llevarte a casa', texto: ideas.join('\n') });
  return partes.filter((p) => p.texto || p.titulo);
}

// Un protocolo (lo mismo que leía con la voz del navegador: el título, la frase, cómo hacerlo, por qué y cuándo consultar)
export function partesDeProtocolo(p) {
  if (!p) return [];
  return [
    { titulo: textoLimpio(p.titulo), texto: textoLimpio(p.frase) },
    { titulo: 'Cómo hacerlo', texto: (p.pasos || []).map((x) => conPunto(textoLimpio(x))).filter(Boolean).join('\n') },
    { titulo: 'Por qué funciona', texto: textoLimpio(p.porque) },
    { titulo: 'Consulta antes si', texto: textoLimpio(p.consulta) },
  ].filter((x) => x.texto);
}

// Un apunte: su título y su texto, en una parte
export function partesDeApunte(a) {
  const texto = textoLimpio(a?.texto);
  return texto || a?.titulo ? [{ titulo: textoLimpio(a?.titulo), texto }] : [];
}
