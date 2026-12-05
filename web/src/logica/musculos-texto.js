// (5/12/2026, belleza por capítulos, capítulo 4) Los músculos escritos en una ficha («Pectoral mayor, tríceps») con su
// grupo de la app (el de su color en la biblioteca y en el mapa muscular), la zona de una molestia con el grupo que la
// dibuja en el mapa, y el nivel de su experiencia. Solo para pintar: no cambia ningún cálculo. Lógica pura.

// De más concreto a más general: «bíceps femoral» es isquiotibial antes que bíceps
const CLAVES = [
  [/femoral|isquio/, 'isquiotibiales'],
  [/pectoral|pecho/, 'pectoral'],
  [/deltoid|hombro/, 'deltoides'],
  [/cu[a\u00e1]driceps/, 'cuadriceps'],
  [/gl[u\u00fa]te/, 'gluteo'],
  [/b[i\u00ed]ceps/, 'biceps'],
  [/tr[i\u00ed]ceps/, 'triceps'],
  [/dorsal|espalda|trapecio|romboide|redondo/, 'espalda'],
  [/abdom|oblicuo|core|recto del abdomen/, 'abdominales'],
  [/gemel|s[o\u00f3]leo|pantorrilla/, 'gemelo'],
  [/antebrazo|agarre/, 'antebrazo'],
  [/aductor/, 'aductores'],
  [/lumbar|erector/, 'lumbares'],
];
// Un músculo escrito → su grupo (o null)
export function grupoDeMusculo(texto) {
  const t = String(texto || '').toLowerCase();
  return CLAVES.find(([re]) => re.test(t))?.[1] || null;
}
// «Pectoral mayor, tríceps» → [{ texto: 'Pectoral mayor', grupo: 'pectoral' }, { texto: 'tríceps', grupo: 'triceps' }]
export function musculosDeTexto(texto) {
  return String(texto || '').split(/,| y /).map((s) => s.trim()).filter(Boolean).map((s) => ({ texto: s, grupo: grupoDeMusculo(s) }));
}
// Las series que pinta el mapa muscular: los principales a tope y los secundarios a medias
export function seriesDeFicha(principales, secundarios) {
  const out = {};
  for (const m of musculosDeTexto(secundarios)) if (m.grupo) out[m.grupo] = 6;
  for (const m of musculosDeTexto(principales)) if (m.grupo) out[m.grupo] = 15;
  return out;
}
// La zona de una molestia (ZONAS_LESION) → el grupo del mapa que la dibuja
export const ZONA_GRUPO = {
  cuello: 'espalda', hombro: 'deltoides', codo: 'triceps', muneca_mano: 'antebrazo', espalda_alta: 'espalda',
  zona_lumbar: 'lumbares', cadera: 'gluteo', rodilla: 'cuadriceps', tobillo_pie: 'gemelo',
};
// Su experiencia del cuestionario → el nivel de las fichas (principiante, intermedio o avanzado)
export function nivelDeExperiencia(experiencia) {
  return { ninguna: 'principiante', menos_1: 'principiante', '1_3': 'intermedio', '3_5': 'intermedio', mas_5: 'avanzado' }[experiencia] || null;
}
// Su objetivo (objetivosDe) → si una fila de la tabla de la ficha («Fuerza», «Hipertrofia»…) es la suya
export function filaEsSuya(objetivoFila, objetivos = []) {
  const t = String(objetivoFila || '').toLowerCase();
  const os = Array.isArray(objetivos) ? objetivos : [];
  if (os.includes('fuerza') && /fuerza/.test(t)) return true;
  if (os.includes('musculo') && /hipertrofia|m[u\u00fa]sculo/.test(t)) return true;
  return false;
}
// Un error de la ficha («**Codos en cruz**: carga el hombro…») partido en el error y lo que explica
export function partirError(texto) {
  const s = String(texto || '');
  const i = s.indexOf(': ');
  if (i < 0 || i > 80) return { error: s, explica: '' };
  return { error: s.slice(0, i), explica: s.slice(i + 2) };
}
