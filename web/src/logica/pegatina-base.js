// (pegatinas del chat, 154) Lo mínimo de una pegatina, sin el catálogo (para la API y la bandeja de salida, que van al
// arrancar): qué clave tiene la forma que acepta la base y cómo queda lo escrito en una pegatina de texto. El resto, en
// logica/pegatinas.js.
export const MAX_TEXTO_PEGATINA = 40;
export const MAX_LINEAS_PEGATINA = 3;

// Igual que la restricción de la 154 (comentarios_pegatina_valida)
export const RE_PEGATINA = /^(p[0-9]{3}|c-[a-z_]{2,24}|t[1-4])$/;
// Lo escrito para una pegatina de texto: sin espacios de más, 1 a 40 letras y 3 líneas como mucho. { texto } o { error }
export function textoParaPegatina(t) {
  const lineas = String(t ?? '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const texto = lineas.join('\n');
  if (!texto) return { error: 'Escribe lo que pone la pegatina' };
  if (lineas.length > MAX_LINEAS_PEGATINA) return { error: `Como mucho ${MAX_LINEAS_PEGATINA} líneas` };
  if ([...texto].length > MAX_TEXTO_PEGATINA) return { error: `Como mucho ${MAX_TEXTO_PEGATINA} letras` };
  return { texto };
}
